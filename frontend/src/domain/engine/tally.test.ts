import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { TALLY_SET_MAX, TALLY_TARGET_MAX } from '../config/limits';
import { finalize } from '../history/attempt';
import { completeSet, retreat } from '../kozak/battle';
import { computeTallyResult, tallyReps } from '../results/results';
import { deepFreeze, playTally, pullUps, pushUps, squats, tallyConfig, testDeps } from '../testing/fixtures';
import { createSession, nextStageIndex, sessionReps, type TallySession } from './session';
import { addTallySet, nextTallyExercise, tallyCounts, tallyOver, tallySetDefault, tallyTurn } from './tally';

function start(config = tallyConfig()): TallySession {
  return deepFreeze(createSession(config, testDeps()));
}

describe('a fight of «набір кількості»', () => {
  // §6.6: no sets ahead, so a set comes until every count is reached.
  it('starts without sets', () => {
    const session = start();

    expect(session).toMatchObject({ mode: 'tally', stages: [], retreated: false });
    expect(nextStageIndex(session)).toBe(0);
    expect(sessionReps(session)).toEqual({ done: 0, total: 70 });
  });

  // §6.6: the sets go round the exercises still short of their counts, the first among equals.
  it('takes the exercises in turn', () => {
    let session = start();
    const turns: (string | undefined)[] = [];

    for (let set = 0; set < 7 && nextStageIndex(session) !== null; set += 1) {
      turns.push(nextTallyExercise(session)?.id);
      session = completeSet(session, 10);
    }

    // Push-ups reach 30 after three sets, and squats take the rest.
    expect(turns).toEqual(['push-ups', 'squats', 'push-ups', 'squats', 'push-ups', 'squats', 'squats']);
    expect(nextStageIndex(session)).toBeNull();
    expect(tallyOver(session)).toBe(true);
    expect(tallyCounts(session).map(({ done, sets, reached }) => [done, sets, reached])).toEqual([
      [30, 3, true],
      [40, 4, true],
    ]);
  });

  // §6.6: the player may take any exercise still short of its count, but not one that has reached it.
  it('lets the player take another exercise', () => {
    const session = completeSet(start(), 25, 'squats');

    expect(session.stages).toEqual([{ exercise: squats, reps: 25 }]);
    expect(nextTallyExercise(session)).toEqual(pushUps);
    expect(tallyTurn(session, 'squats')).toEqual(squats);

    const reached = completeSet(session, 15, 'squats');

    expect(tallyTurn(reached, 'squats')).toEqual(pushUps);
    // A set of an exercise that has reached its count goes to the one whose turn it is.
    expect(completeSet(reached, 5, 'squats').stages.at(-1)).toEqual({ exercise: pushUps, reps: 5 });
    expect(tallyTurn(reached, 'pull-ups')).toEqual(pushUps);
  });

  // §6.6: a set offers as many as the last set of its exercise, ten at first, no more than is left.
  it('offers the last set of the exercise', () => {
    const session = start(tallyConfig({ exercises: [{ ...pushUps, target: 30 }, { ...squats, target: 5 }] }));

    expect(tallySetDefault(session, 'push-ups')).toBe(10);
    expect(tallySetDefault(session, 'squats')).toBe(5);

    const after = completeSet(session, 12, 'push-ups');

    expect(tallySetDefault(after, 'push-ups')).toBe(12);
    expect(tallySetDefault(completeSet(after, 12, 'push-ups'), 'push-ups')).toBe(6);
    // Without the player saying how many, the set takes what it offers.
    expect(completeSet(after).stages.at(-1)).toEqual({ exercise: squats, reps: 5 });
    // An exercise the fight does not have offers what a first set does.
    expect(tallySetDefault(after, 'pull-ups')).toBe(10);
  });

  // A set takes one repetition at least and no more than a set may plan.
  it('keeps a set within its limits', () => {
    expect(completeSet(start(), 0).stages).toEqual([{ exercise: pushUps, reps: 1 }]);
    expect(completeSet(start(), TALLY_SET_MAX + 50).stages).toEqual([{ exercise: pushUps, reps: TALLY_SET_MAX }]);
    expect(completeSet(start(), Number.NaN).stages).toEqual([{ exercise: pushUps, reps: 1 }]);
    expect(completeSet(start(), 7.6).stages).toEqual([{ exercise: pushUps, reps: 8 }]);
  });

  it('records nothing for an exercise it does not have or a fight that is over', () => {
    const session = start();
    const won = playTally(session, 50);

    expect(addTallySet(session, pullUps.id, 10)).toBe(session);
    expect(addTallySet(won, pushUps.id, 10)).toBe(won);
    expect(addTallySet(retreat(session), pushUps.id, 10).stages).toEqual([]);
  });

  // §6.6: every count reached wins the fight, the last set past it too; a retreat loses it, however much is done.
  it('is won once every count is reached and lost by a retreat', () => {
    const won = finalize(playTally(start(), 25), new Date('2026-10-30T10:20:00.000Z'));

    expect(won.result).toEqual({
      exercises: [
        { exercise: pushUps, target: 30, sets: [25, 25] },
        { exercise: squats, target: 40, sets: [25, 25] },
      ],
      outcome: 'win',
    });
    expect(tallyReps(won.result.exercises)).toEqual({ done: 100, target: 70 });

    const left = retreat(playTally(start(), 10, 3));

    expect(nextStageIndex(left)).toBeNull();
    expect(finalize(left, new Date('2026-10-30T10:20:00.000Z')).result.outcome).toBe('loss');
    expect(completeSet(left, 10)).toEqual(left);
  });

  // Whatever the sets, the result counts them as the session did.
  it('counts every set once', () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({ reps: fc.integer({ min: 1, max: TALLY_SET_MAX }), squats: fc.boolean() }), { maxLength: 30 }),
        fc.integer({ min: 1, max: TALLY_TARGET_MAX }),
        (sets, target) => {
          let session = start(tallyConfig({ exercises: [{ ...pushUps, target }, { ...squats, target }] }));

          for (const set of sets) {
            session = completeSet(session, set.reps, set.squats ? 'squats' : 'push-ups');
          }
          const result = computeTallyResult(session.config, session.stages, false);

          expect(tallyReps(result.exercises).done).toBe(sessionReps(session).done);
          expect(result.outcome).toBe(tallyOver(session) ? 'win' : 'loss');
        },
      ),
    );
  });
});
