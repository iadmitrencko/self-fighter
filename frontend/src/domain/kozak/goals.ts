import type { ExerciseRef } from '../catalog/exercise';
import { doneReps, type Session } from '../engine/session';
import type { Attempt } from '../history/attempt';
import { setsDone } from './record';

// §24.13: the limits of a goal. The server takes them from backend/schema/goal.schema.json, and a
// test keeps the two the same.
export const GOAL_TARGET_MIN = 1;
export const GOAL_TARGET_MAX = 1_000_000;
// What a new goal offers first: «1 000 відтискань».
export const GOAL_TARGET_DEFAULT = 1_000;
export const GOAL_EXERCISES_MAX = 20;

/**
 * §24.13: a number of repetitions of one exercise or of several together that the player sets out
 * to do. Every battle that finishes from the moment the goal is set brings it the repetitions of its
 * exercises until it is reached, as it brings them to the statistics (§24.10): a fight those the
 * player did, a level of the journey and a battle of the duel those of the sets done.
 */
export interface Goal {
  readonly id: string;
  // Each once, named as the catalog named them when the goal was set.
  readonly exercises: readonly ExerciseRef[];
  // The repetitions of all its exercises together.
  readonly target: number;
  // From this moment the battles count. It keeps whole seconds, as the server keeps the end of a battle.
  readonly createdAt: string;
}

// A goal with how far the battles have taken it.
export interface TrackedGoal extends Goal {
  // The repetitions of its exercises since it was set, up to the target: a goal reached counts no more.
  readonly reps: number;
  // When the battle that reached the target finished, or null while the target is ahead.
  readonly achievedAt: string | null;
}

// §24.13: a goal the battles still bring closer, or one they have reached.
export type GoalStatus = 'active' | 'reached';

export interface GoalDraft {
  readonly exercises: readonly ExerciseRef[];
  // The field as the player typed it: an empty one is no number, not zero (§4.3).
  readonly target: string;
}

export type GoalErrorCode = 'goal-exercise-required' | 'goal-exercises-too-many' | 'goal-target-required';

export type GoalValidation =
  | { readonly ok: true; readonly exercises: readonly ExerciseRef[]; readonly target: number }
  | { readonly ok: false; readonly errors: readonly GoalErrorCode[] };

// §4.3: a target beyond the limits stops at the nearest one.
export function clampGoalTarget(target: number): number {
  return Number.isFinite(target)
    ? Math.min(GOAL_TARGET_MAX, Math.max(GOAL_TARGET_MIN, Math.round(target)))
    : GOAL_TARGET_MIN;
}

// An exercise chosen twice counts once.
export function validateGoalDraft({ exercises, target }: GoalDraft): GoalValidation {
  const chosen = exercises.filter(({ id }, index) => exercises.findIndex((other) => other.id === id) === index);
  const typed = target.trim();
  const errors: GoalErrorCode[] = [];

  if (chosen.length === 0) {
    errors.push('goal-exercise-required');
  }
  if (chosen.length > GOAL_EXERCISES_MAX) {
    errors.push('goal-exercises-too-many');
  }
  if (typed === '') {
    errors.push('goal-target-required');
  }

  return errors.length > 0
    ? { ok: false, errors }
    : { ok: true, exercises: chosen.map(({ id, name }) => ({ id, name })), target: clampGoalTarget(Number(typed)) };
}

// A goal set now: the battles that finish from this second on count.
export function newGoal(id: string, exercises: readonly ExerciseRef[], target: number, now: Date): Goal {
  return { id, exercises, target, createdAt: toTheSecond(now.toISOString()) };
}

// The server keeps the moment of a goal to the second, as it keeps the end of a battle.
export function toTheSecond(instant: string): string {
  return `${instant.slice(0, 19)}.000Z`;
}

// A goal before its first battle.
export function trackGoal(goal: Goal, attempts: readonly Attempt[]): TrackedGoal {
  return advanceGoal({ ...goal, reps: 0, achievedAt: null }, attempts);
}

/**
 * The goal with the repetitions of more battles, such as those that wait in the browser for the
 * server: of its exercises, in the battles that finished since it was set, in the order they
 * finished, until the target. A battle that never started took no energy and brings nothing, as in
 * the record of the game.
 */
export function advanceGoal(goal: TrackedGoal, attempts: readonly Attempt[]): TrackedGoal {
  const counted = new Set(goal.exercises.map(({ id }) => id));
  const battles = attempts
    .filter((attempt) => attempt.game !== null && attempt.finishedAt >= goal.createdAt)
    .toSorted((a, b) => compare(a.finishedAt, b.finishedAt) || compare(a.id, b.id));
  let { reps, achievedAt } = goal;

  for (const battle of battles) {
    if (achievedAt !== null) {
      break;
    }
    reps = Math.min(goal.target, reps + repsOf(battle, counted));

    if (reps === goal.target) {
      achievedAt = battle.finishedAt;
    }
  }

  return { ...goal, reps, achievedAt };
}

/**
 * The goals a set of a battle in progress has just reached: the sets done before it left them short
 * of their target, and with it they get there. `goals` stand as the battles before this one left them.
 */
export function goalsReachedBy(goals: readonly TrackedGoal[], before: Session, after: Session): readonly TrackedGoal[] {
  return goals.filter((goal) => {
    const counted = new Set(goal.exercises.map(({ id }) => id));

    return goal.reps + sessionReps(before, counted) < goal.target && goal.reps + sessionReps(after, counted) >= goal.target;
  });
}

// What the sets of a battle in progress have done so far of the exercises of a goal.
function sessionReps(session: Session, exercises: ReadonlySet<string>): number {
  return repsSoFar(session).reduce((sum, [exercise, reps]) => sum + (exercises.has(exercise) ? reps : 0), 0);
}

// The exercises of a battle in progress, named as the player knows them now.
export function battleExercises(session: Session): readonly ExerciseRef[] {
  switch (session.mode) {
    case 'fight':
    case 'tally':
      return session.config.exercises;
    case 'campaign':
      return [session.config.exercise];
    case 'duel':
      return session.config.sets.map(({ exercise }) => exercise);
  }
}

// The repetitions of the sets of a battle in progress with their exercise: a level of the journey names
// it once for all, and a fight of «набір кількості» has its sets done only.
function repsSoFar(session: Session): readonly (readonly [exercise: string, reps: number])[] {
  switch (session.mode) {
    case 'campaign': {
      const { id } = session.config.exercise;

      return session.stages.map((stage) => [id, doneReps(stage)] as const);
    }
    case 'tally':
      return session.stages.map(({ exercise, reps }) => [exercise.id, reps] as const);
    case 'fight':
    case 'duel':
      return session.stages.map((stage) => [stage.exercise.id, doneReps(stage)] as const);
  }
}

// The order the goals were set in, as the server lists them.
export function oldestGoalFirst(a: Goal, b: Goal): number {
  return compare(a.createdAt, b.createdAt) || compare(a.id, b.id);
}

export function goalStatus({ achievedAt }: TrackedGoal): GoalStatus {
  return achievedAt === null ? 'active' : 'reached';
}

// §24.13: the goals in progress first and then those reached, each in the order they were set.
export function goalsInProgressFirst(goals: readonly TrackedGoal[]): readonly TrackedGoal[] {
  return goals.toSorted((a, b) => Number(goalStatus(a) === 'reached') - Number(goalStatus(b) === 'reached'));
}

// Times and ids in the order of their characters, as the server orders them, whatever the language.
function compare(a: string, b: string): number {
  return Number(a > b) - Number(a < b);
}

// What a battle brings the exercises of a goal, as to the statistics: a set of a fight the
// repetitions the player did (§6.4), one of the journey those planned once it is done.
function repsOf(battle: Attempt, exercises: ReadonlySet<string>): number {
  return setsDone(battle).reduce((sum, [exercise, reps]) => sum + (exercises.has(exercise) ? reps : 0), 0);
}

// What is left to do, nothing once the target is reached.
export function goalLeft({ target, reps }: TrackedGoal): number {
  return Math.max(0, target - reps);
}

/**
 * The exercises of the goal by their names in the catalog now, so a renamed exercise of the player
 * shows its new name. One the player has deleted keeps the name it had when the goal was set.
 */
export function goalExercises({ exercises }: Goal, catalog: readonly ExerciseRef[]): readonly ExerciseRef[] {
  return exercises.map(({ id, name }) => ({ id, name: catalog.find((exercise) => exercise.id === id)?.name ?? name }));
}
