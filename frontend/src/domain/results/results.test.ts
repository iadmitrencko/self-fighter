import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { createSession } from '../engine/session';
import { completeSet, retreat } from '../kozak/battle';
import { evenFightConfig, fightConfig, fightConfigArbitrary, playFight, pullUps, pushUps, repsFor, squats, testDeps } from '../testing/fixtures';
import { computeCampaignResult, computeFightResult, fightReps, fightRounds, retreated, roundScore, scoreSoFar } from './results';

describe('computeFightResult', () => {
  // §6.4: every set as planned wins every round, and so the fight.
  it('wins when every set has the repetitions planned', () => {
    const session = playFight(createSession(fightConfig(), testDeps()));

    expect(computeFightResult(session.config, session.stages)).toEqual({
      exercises: [
        {
          exercise: pushUps,
          sets: [
            { target: 10, reps: 10 },
            { target: 12, reps: 12 },
            { target: 10, reps: 10 },
          ],
        },
        {
          exercise: squats,
          sets: [
            { target: 15, reps: 15 },
            { target: 15, reps: 15 },
            { target: 20, reps: 20 },
          ],
        },
      ],
      outcome: 'win',
    });
  });

  // §6.4: a set is won with the repetitions planned or more, and its exercise counts apart in the round.
  it('wins, draws and loses round by round', () => {
    // Push-ups 10, 12, 10 and squats 15, 15, 20: both sets won take the first and the third round,
    // one set won and one short draw the second.
    const reps = [11, 30, 12, 14, 10, 20];
    const session = playFight(createSession(fightConfig(), testDeps()), (stage) => reps[stage.round * 2 + (stage.exercise.id === 'squats' ? 1 : 0)] ?? 0);
    const result = computeFightResult(session.config, session.stages);

    expect(fightRounds(result.exercises)).toEqual(['win', 'draw', 'win']);
    expect(roundScore(result.exercises)).toEqual({ won: 2, drawn: 1, lost: 0 });
    expect(result.outcome).toBe('win');
    expect(fightReps(result.exercises)).toEqual({ done: 97, planned: 82 });
  });

  // §6.4: push-ups planned 5 and squats 10, done 6 and 9: one exercise wins, the other loses, so the
  // round is a draw, and a fight of that round alone as well.
  it('draws a round of as many sets won as lost', () => {
    const config = fightConfig({ exercises: [{ ...pushUps, sets: [5] }, { ...squats, sets: [10] }] });
    const session = playFight(createSession(config, testDeps()), ({ exercise }) => (exercise.id === 'push-ups' ? 6 : 9));
    const result = computeFightResult(session.config, session.stages);

    expect(fightRounds(result.exercises)).toEqual(['draw']);
    expect(roundScore(result.exercises)).toEqual({ won: 0, drawn: 1, lost: 0 });
    expect(result.outcome).toBe('draw');
  });

  // §6.4: the more sets of a round, the more of them decide it.
  it('gives a round to the side with more sets', () => {
    const config = fightConfig({
      exercises: [
        { ...pushUps, sets: [10, 10] },
        { ...squats, sets: [10, 10] },
        { ...pullUps, sets: [5, 5] },
      ],
    });
    // The first round wins two sets of three, the second only one.
    const session = playFight(createSession(config, testDeps()), ({ round, exercise, target }) =>
      exercise.id === 'pull-ups' || (round === 1 && exercise.id === 'squats') ? target - 1 : target,
    );
    const result = computeFightResult(session.config, session.stages);

    expect(fightRounds(result.exercises)).toEqual(['win', 'loss']);
    expect(result.outcome).toBe('draw');
  });

  // §6.4: as many rounds won as lost is a draw, more of them lost is a loss; a drawn round counts for neither.
  it('draws as many rounds as it loses', () => {
    const even = playFight(createSession(evenFightConfig(), testDeps()), repsFor('draw', 2));
    const draw = computeFightResult(even.config, even.stages);
    const short = playFight(createSession(fightConfig(), testDeps()), ({ target, round }) => (round === 0 ? target : target - 1));
    // Push-ups short in every round: every round a draw, and the fight too.
    const level = playFight(createSession(fightConfig(), testDeps()), ({ target, exercise }) => (exercise.id === 'push-ups' ? target - 1 : target));

    expect(fightRounds(draw.exercises)).toEqual(['win', 'loss']);
    expect(draw.outcome).toBe('draw');
    expect(computeFightResult(short.config, short.stages).outcome).toBe('loss');
    expect(roundScore(computeFightResult(level.config, level.stages).exercises)).toEqual({ won: 0, drawn: 3, lost: 0 });
    expect(computeFightResult(level.config, level.stages).outcome).toBe('draw');
  });

  // §6.4: no repetition at all still ends the set: it only loses its round.
  it('counts a set of no repetitions as a set short', () => {
    const session = playFight(createSession(fightConfig({ exercises: [{ ...pushUps, sets: [10] }] }), testDeps()), () => 0);
    const result = computeFightResult(session.config, session.stages);

    expect(result).toEqual({ exercises: [{ exercise: pushUps, sets: [{ target: 10, reps: 0 }] }], outcome: 'loss' });
    expect(retreated(result.exercises)).toBe(false);
  });

  // §12.4: a retreat loses the fight, even with more rounds won before it.
  it('loses a fight left in the middle', () => {
    const config = fightConfig({ exercises: [{ ...pushUps, sets: [10, 10, 10] }] });
    const session = playFight(createSession(config, testDeps()), undefined, 2);
    const result = computeFightResult(session.config, session.stages);

    expect(result.exercises[0]?.sets).toEqual([
      { target: 10, reps: 10 },
      { target: 10, reps: 10 },
      { target: 10, reps: null },
    ]);
    expect(roundScore(result.exercises)).toEqual({ won: 2, drawn: 0, lost: 1 });
    expect(retreated(result.exercises)).toBe(true);
    expect(result.outcome).toBe('loss');
  });

  it('counts a retreat before the first set as nothing done', () => {
    const session = retreat(createSession(fightConfig(), testDeps()));
    const result = computeFightResult(session.config, session.stages);

    expect(result.outcome).toBe('loss');
    expect(result.exercises.flatMap(({ sets }) => sets).every(({ reps }) => reps === null)).toBe(true);
    expect(fightReps(result.exercises)).toEqual({ done: 0, planned: 82 });
  });

  it('keeps every exercise and every round of any fight', () => {
    fc.assert(
      fc.property(fightConfigArbitrary, fc.boolean(), (config, win) => {
        const session = createSession(config, testDeps());
        const played = playFight(session, undefined, win ? null : session.stages.length - 1);
        const result = computeFightResult(played.config, played.stages);

        expect(result.exercises.map(({ exercise }) => exercise.id)).toEqual(config.exercises.map(({ id }) => id));
        expect(result.exercises.map(({ sets }) => sets.map(({ target }) => target))).toEqual(config.exercises.map(({ sets }) => sets));
        expect(result.outcome).toBe(win ? 'win' : 'loss');
      }),
    );
  });

  // §6.4: the outcome always follows the rounds: more won, as many or more lost.
  it('decides any fight played to the end by its rounds', () => {
    fc.assert(
      fc.property(fightConfigArbitrary, fc.integer({ min: 0, max: 2 ** 31 - 1 }), (config, seed) => {
        const session = createSession(config, testDeps());
        const played = playFight(session, ({ target, round }) => ((seed >> round) & 1 ? target + 1 : target - 1));
        const result = computeFightResult(played.config, played.stages);
        const { won, drawn, lost } = roundScore(result.exercises);

        expect(won + drawn + lost).toBe(config.exercises[0]?.sets.length);
        expect(result.outcome).toBe(won > lost ? 'win' : won < lost ? 'loss' : 'draw');
      }),
    );
  });
});

// §6.4: the screen of a fight counts the rounds that are over, as they go.
describe('scoreSoFar', () => {
  it('counts the rounds whose every set is done', () => {
    // Push-ups 10, 12, 10 and squats 15, 15, 20.
    let fight = createSession(fightConfig(), testDeps());

    expect(scoreSoFar(fight.stages)).toEqual({ won: 0, drawn: 0, lost: 0 });

    fight = completeSet(completeSet(fight));

    expect(scoreSoFar(fight.stages)).toEqual({ won: 1, drawn: 0, lost: 0 });

    // Push-ups 11 of 12 leave the second round open until its squats are done.
    fight = completeSet(fight, 11);

    expect(scoreSoFar(fight.stages)).toEqual({ won: 1, drawn: 0, lost: 0 });
    expect(scoreSoFar(completeSet(fight).stages)).toEqual({ won: 1, drawn: 1, lost: 0 });
    expect(scoreSoFar(completeSet(fight, 14).stages)).toEqual({ won: 1, drawn: 0, lost: 1 });
  });
});

describe('computeCampaignResult', () => {
  it('wins when every set is done', () => {
    expect(
      computeCampaignResult([
        { target: 1, done: true },
        { target: 2, done: true },
      ]),
    ).toEqual({
      sets: [
        { target: 1, done: true },
        { target: 2, done: true },
      ],
      outcome: 'win',
    });
  });

  it('loses a set that waits as well as a set not done', () => {
    expect(
      computeCampaignResult([
        { target: 1, done: true },
        { target: 2, done: false },
        { target: 3, done: null },
      ]),
    ).toEqual({
      sets: [
        { target: 1, done: true },
        { target: 2, done: false },
        { target: 3, done: false },
      ],
      outcome: 'loss',
    });
  });
});
