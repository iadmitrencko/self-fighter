import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Ajv from 'ajv';
import { describe, expect, it } from 'vitest';
import { EXERCISE_NAME_MAX } from '../config/limits';
import { createSession, markSet, type FightSession, type StagedSession } from '../engine/session';
import { addTallySet } from '../engine/tally';
import { finalize, type FightAttempt } from '../history/attempt';
import {
  campaignAttempt,
  duelBattle,
  fightAttempt,
  fightConfig,
  fightGame,
  playFight,
  pullUps,
  pushUps,
  squats,
  tallyConfig,
  testDeps,
} from '../testing/fixtures';
import {
  advanceGoal,
  battleExercises,
  clampGoalTarget,
  GOAL_EXERCISES_MAX,
  GOAL_TARGET_DEFAULT,
  GOAL_TARGET_MAX,
  GOAL_TARGET_MIN,
  goalExercises,
  goalLeft,
  goalsInProgressFirst,
  goalsReachedBy,
  goalStatus,
  newGoal,
  oldestGoalFirst,
  trackGoal,
  validateGoalDraft,
  type Goal,
  type TrackedGoal,
} from './goals';

// §24.13: the server checks every goal against backend/schema/goal.schema.json. Vitest runs in
// frontend/, and Docker Compose mounts the file next to it.
const SCHEMA = JSON.parse(readFileSync(resolve('../backend/schema/goal.schema.json'), 'utf8')) as {
  readonly properties: {
    readonly exercises: { readonly maxItems: number };
    readonly target: { readonly minimum: number; readonly maximum: number };
  };
  readonly definitions: { readonly exerciseName: { readonly maxLength: number } };
};
const validate = new Ajv({ allErrors: true }).compile(SCHEMA);

const SET_AT = '2026-12-10T10:00:00.000Z';

function goal(exercises: Goal['exercises'] = [pushUps], target = 100): Goal {
  return { id: 'goal-1', exercises, target, createdAt: SET_AT };
}

// The fight of the fixtures: push-ups 10, 12 and 10 and squats 15, 15 and 20, every set as planned,
// or left before the last set of squats.
function fightAt(finishedAt: string, outcome: 'win' | 'loss' = 'win'): FightAttempt {
  return { ...fightAttempt(outcome), id: `fight-${finishedAt}`, finishedAt };
}

describe('goals', () => {
  it('keep the limits of the server', () => {
    expect([GOAL_TARGET_MIN, GOAL_TARGET_MAX]).toEqual([SCHEMA.properties.target.minimum, SCHEMA.properties.target.maximum]);
    expect(GOAL_EXERCISES_MAX).toBe(SCHEMA.properties.exercises.maxItems);
    expect(EXERCISE_NAME_MAX).toBe(SCHEMA.definitions.exerciseName.maxLength);
    expect(GOAL_TARGET_DEFAULT).toBeGreaterThanOrEqual(GOAL_TARGET_MIN);
    expect(GOAL_TARGET_DEFAULT).toBeLessThanOrEqual(GOAL_TARGET_MAX);
  });

  // The fights that finish from the second the goal is set count, as the server keeps the end of a fight.
  it('are set from the second they are set in, in the format of the server', () => {
    const set = newGoal('goal-1', [pushUps, squats], 1000, new Date('2026-12-10T13:11:17.456Z'));
    const { id, ...body } = set;

    expect(id).toBe('goal-1');
    expect(body).toEqual({ exercises: [pushUps, squats], target: 1000, createdAt: '2026-12-10T13:11:17.000Z' });
    expect(validate(body), JSON.stringify(validate.errors)).toBe(true);
  });

  // §4.3: an empty field is no number, and one beyond the limits stops at the nearest of them.
  it('take a target within the limits', () => {
    expect(validateGoalDraft({ exercises: [pushUps], target: ' 1500 ' })).toEqual({ ok: true, exercises: [pushUps], target: 1500 });
    expect(validateGoalDraft({ exercises: [pushUps], target: '0' })).toMatchObject({ target: GOAL_TARGET_MIN });
    expect(validateGoalDraft({ exercises: [pushUps], target: '9999999' })).toMatchObject({ target: GOAL_TARGET_MAX });
    expect(validateGoalDraft({ exercises: [pushUps], target: '' })).toEqual({ ok: false, errors: ['goal-target-required'] });
    expect(clampGoalTarget(Number.NaN)).toBe(GOAL_TARGET_MIN);
    expect(clampGoalTarget(12.6)).toBe(13);
  });

  it('need an exercise, each once, and no more than the server takes', () => {
    const many = Array.from({ length: GOAL_EXERCISES_MAX + 1 }, (_, index) => ({ id: `exercise-${index}`, name: `Вправа ${index}` }));

    expect(validateGoalDraft({ exercises: [], target: '' })).toEqual({
      ok: false,
      errors: ['goal-exercise-required', 'goal-target-required'],
    });
    expect(validateGoalDraft({ exercises: many, target: '100' })).toEqual({ ok: false, errors: ['goal-exercises-too-many'] });
    expect(validateGoalDraft({ exercises: [pushUps, squats, pushUps], target: '100' })).toMatchObject({ exercises: [pushUps, squats] });
  });

  // §24.13: the fights since the goal was set bring the repetitions of its exercises.
  it('count the repetitions of their exercises in the fights since they were set', () => {
    const tracked = trackGoal(goal([pushUps], 100), [
      fightAt('2026-12-10T09:59:59.999Z'),
      fightAt(SET_AT),
      // A retreat before the last set of squats keeps every push-up done.
      fightAt('2026-12-11T18:00:00.000Z', 'loss'),
    ]);

    expect(tracked).toEqual({ ...goal([pushUps], 100), reps: 64, achievedAt: null });
    expect(goalLeft(tracked)).toBe(36);
  });

  // Two fights that finished at the same moment go by their ids, as on the server.
  it('take the fights in the order they finished', () => {
    const tracked = trackGoal(goal([pushUps, squats], 100), [
      { ...fightAt('2026-12-11T08:00:00.000Z'), id: 'fight-b' },
      // A retreat before the last set of squats: push-ups 32 and squats 30.
      { ...fightAt('2026-12-11T08:00:00.000Z', 'loss'), id: 'fight-a' },
    ]);

    // 62 and 82 pass the target, and the goal stops at it.
    expect(tracked).toMatchObject({ reps: 100, achievedAt: '2026-12-11T08:00:00.000Z' });
  });

  it('add up all their exercises, and the fight that reaches the target achieves them for good', () => {
    const tracked = trackGoal(goal([pushUps, squats], 150), [
      fightAt('2026-12-12T08:00:00.000Z'),
      fightAt('2026-12-11T08:00:00.000Z'),
      fightAt('2026-12-13T08:00:00.000Z'),
    ]);

    // 82 a fight: the second one in the order they finished reaches 150, and the third counts no more.
    expect(tracked).toMatchObject({ reps: 150, achievedAt: '2026-12-12T08:00:00.000Z' });
    expect(goalLeft(tracked)).toBe(0);
  });

  // §24.13: the journey and the duel bring the planned repetitions of every set done, as they bring
  // them to the statistics; a battle that never took energy brings nothing.
  it('count the sets done in the journey and the duel', () => {
    // Push-ups 1 and 1 done, and the last 1 left.
    const level = {
      ...campaignAttempt('forest-ravens/1/1', 'loss', undefined, { exercise: pushUps, retreatAt: 2 }),
      finishedAt: '2026-12-10T11:00:00.000Z',
    };
    // Push-ups 15, 20 and 25.
    const duel = duelBattle(1, '2026-12-10T12:00:00.000Z', '2026-12-10T14:00:00.000Z');
    const unstarted = { ...fightAt('2026-12-10T13:00:00.000Z'), game: null };

    expect(trackGoal(goal([pushUps, squats, pullUps]), [level, duel, unstarted])).toMatchObject({ reps: 62, achievedAt: null });
    expect(trackGoal(goal([pushUps], 50), [duel, level])).toMatchObject({ reps: 50, achievedAt: '2026-12-10T12:00:00.000Z' });
    expect(trackGoal(goal([squats]), [level, duel]).reps).toBe(0);
  });

  // The battles that wait in the browser add to what the server counted.
  it('go on from what the server counted', () => {
    const counted = { ...goal([squats], 100), reps: 60, achievedAt: null };

    expect(advanceGoal(counted, [fightAt('2026-12-10T12:00:00.000Z')])).toMatchObject({
      reps: 100,
      achievedAt: '2026-12-10T12:00:00.000Z',
    });
    expect(advanceGoal({ ...counted, reps: 100, achievedAt: SET_AT }, [fightAt('2026-12-10T12:00:00.000Z')])).toMatchObject({
      reps: 100,
      achievedAt: SET_AT,
    });
  });

  // §6.4: a set brings the repetitions done, more than planned too, and one without any brings nothing.
  it('take the repetitions done, not those planned', () => {
    const session = createSession(fightConfig({ exercises: [{ ...pushUps, sets: [10, 10] }] }), testDeps());
    const played = playFight(session, ({ round }) => (round === 0 ? 25 : 0));
    const fight = { ...finalize(played, new Date('2026-12-10T12:00:00.000Z')), game: fightGame() };

    expect(trackGoal(goal([pushUps]), [fight]).reps).toBe(25);
  });

  // §24.13: the toast of a battle in progress: the set that takes a goal to its target reaches it, once.
  it('are reached by the set that takes them to their target', () => {
    const tracked = (id: string, exercises: Goal['exercises'], target: number, reps: number): TrackedGoal => ({
      ...goal(exercises, target),
      id,
      reps,
      achievedAt: reps >= target ? SET_AT : null,
    });
    const goals = [
      // Push-ups 10, then 12 in the second round.
      tracked('push-ups', [pushUps], 100, 85),
      // Push-ups 10 and squats 15 of the first round.
      tracked('both', [pushUps, squats], 20, 0),
      tracked('far', [squats], 1000, 0),
      tracked('reached', [pushUps], 50, 50),
    ];
    const reached: string[][] = [];
    let session: FightSession = createSession(fightConfig(), testDeps());

    for (let set = 0; set < session.stages.length; set += 1) {
      const next = markSet(session, true);

      reached.push(goalsReachedBy(goals, session, next).map(({ id }) => id));
      session = next;
    }

    expect(reached).toEqual([[], ['both'], ['push-ups'], [], [], []]);
    // A set of none brings nothing, and one past the plan counts all its repetitions.
    const start = createSession(fightConfig(), testDeps());

    expect(goalsReachedBy(goals, start, markSet(start, true, 0))).toEqual([]);
    expect(goalsReachedBy(goals, start, markSet(start, true, 20)).map(({ id }) => id)).toEqual(['push-ups', 'both']);
  });

  // A set of the journey brings its planned repetitions once done: a level names its exercise once,
  // a battle of the duel in every set.
  it('are reached in the journey and the duel too', () => {
    const goals: TrackedGoal[] = [
      { ...goal([pushUps], 100), id: 'push-ups', reps: 75, achievedAt: null },
      { ...goal([squats], 25), id: 'squats', reps: 0, achievedAt: null },
    ];
    const reachedIn = (first: StagedSession): string[][] => {
      const reached: string[][] = [];
      let session = first;

      for (let set = 0; set < first.stages.length; set += 1) {
        const next = markSet(session, true);

        reached.push(goalsReachedBy(goals, session, next).map(({ id }) => id));
        session = next;
      }

      return reached;
    };
    const level = createSession({ mode: 'campaign', level: 'forest-ravens/1/1', exercise: pushUps, sets: [10, 15, 10] }, testDeps());
    const duel = createSession(
      {
        mode: 'duel',
        round: 'final-battle/1/1',
        from: 0,
        sets: [
          { exercise: pushUps, reps: 15 },
          { exercise: squats, reps: 25 },
          { exercise: pushUps, reps: 10 },
        ],
      },
      testDeps(),
    );

    expect(reachedIn(level)).toEqual([[], ['push-ups'], []]);
    expect(reachedIn(duel)).toEqual([[], ['squats'], ['push-ups']]);
    // A set left undone brings nothing.
    expect(goalsReachedBy(goals, duel, markSet(markSet(duel, true), false))).toEqual([]);
  });

  // §6.6: a set of «набір кількості» brings all its repetitions, past the count too.
  it('are reached by the sets of «набір кількості» too', () => {
    const goals: TrackedGoal[] = [
      { ...goal([pushUps], 100), id: 'push-ups', reps: 80, achievedAt: null },
      { ...goal([squats], 1000), id: 'squats', reps: 0, achievedAt: null },
    ];
    const start = createSession(tallyConfig(), testDeps());
    const first = addTallySet(start, pushUps.id, 15);
    const second = addTallySet(first, pushUps.id, 25);

    expect(goalsReachedBy(goals, start, first)).toEqual([]);
    expect(goalsReachedBy(goals, first, second).map(({ id }) => id)).toEqual(['push-ups']);
    expect(goalsReachedBy(goals, second, addTallySet(second, squats.id, 40))).toEqual([]);
  });

  // The toast of a battle names the exercises of a goal as the battle names them now.
  it('take the names of their exercises from the battle in progress', () => {
    const burpees = { id: '0195f2a4-6b1e-7c3d-8e9f-0a1b2c3d4e5f', name: 'Бурпі' };
    const fight = createSession(fightConfig({ exercises: [{ ...burpees, sets: [10] }] }), testDeps());
    const level = createSession({ mode: 'campaign', level: 'forest-ravens/1/1', exercise: pushUps, sets: [1] }, testDeps());
    const duel = createSession({ mode: 'duel', round: 'final-battle/1/1', from: 0, sets: [{ exercise: squats, reps: 15 }] }, testDeps());

    expect(goalExercises(goal([{ ...burpees, name: 'Берпі' }, pushUps]), battleExercises(fight)).map(({ name }) => name)).toEqual([
      'Бурпі',
      'Відтискання',
    ]);
    expect(battleExercises(level)).toEqual([pushUps]);
    expect(battleExercises(duel)).toEqual([squats]);
  });

  it('show the names the catalog gives their exercises now', () => {
    const burpees = { id: '0195f2a4-6b1e-7c3d-8e9f-0a1b2c3d4e5f', name: 'Бурпі' };
    const set = goal([pushUps, { ...burpees, name: 'Берпі' }, { id: 'deleted', name: 'Скручування' }]);

    expect(goalExercises(set, [pushUps, squats, burpees]).map(({ name }) => name)).toEqual(['Відтискання', 'Бурпі', 'Скручування']);
  });

  it('come in the order they were set', () => {
    const later = { ...goal(), id: 'a', createdAt: '2026-12-11T10:00:00.000Z' };
    const earlier = { ...goal(), id: 'b' };
    const twin = { ...goal(), id: 'c' };

    expect([later, twin, earlier].sort(oldestGoalFirst).map(({ id }) => id)).toEqual(['b', 'c', 'a']);
  });

  // §24.13: the section of the goals shows those in progress first.
  it('stand in progress first and reached after them, each in the order they were set', () => {
    const active = (id: string): TrackedGoal => ({ ...goal(), id, reps: 10, achievedAt: null });
    const reached = (id: string): TrackedGoal => ({ ...goal(), id, reps: 100, achievedAt: SET_AT });
    const goals = [reached('a'), active('b'), reached('c'), active('d')];

    expect(goals.map(goalStatus)).toEqual(['reached', 'active', 'reached', 'active']);
    expect(goalsInProgressFirst(goals).map(({ id }) => id)).toEqual(['b', 'd', 'a', 'c']);
  });
});
