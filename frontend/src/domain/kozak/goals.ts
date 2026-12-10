import type { ExerciseRef } from '../catalog/exercise';
import { doneReps, type FightSession } from '../engine/session';
import type { Attempt, FightAttempt } from '../history/attempt';

// §24.13: the limits of a goal. The server takes them from backend/schema/goal.schema.json, and a
// test keeps the two the same.
export const GOAL_TARGET_MIN = 1;
export const GOAL_TARGET_MAX = 1_000_000;
// What a new goal offers first: «1 000 відтискань».
export const GOAL_TARGET_DEFAULT = 1_000;
export const GOAL_EXERCISES_MAX = 20;

/**
 * §24.13: a number of repetitions of one exercise or of several together that the player sets out
 * to do. Every fight that finishes from the moment the goal is set brings it the repetitions of its
 * exercises until it is reached; the levels of the journey and the battles of the duel bring nothing.
 */
export interface Goal {
  readonly id: string;
  // Each once, named as the catalog named them when the goal was set.
  readonly exercises: readonly ExerciseRef[];
  // The repetitions of all its exercises together.
  readonly target: number;
  // From this moment the fights count. It keeps whole seconds, as the server keeps the end of a fight.
  readonly createdAt: string;
}

// A goal with how far the fights have taken it.
export interface TrackedGoal extends Goal {
  // The repetitions of its exercises since it was set, up to the target: a goal reached counts no more.
  readonly reps: number;
  // When the fight that reached the target finished, or null while the target is ahead.
  readonly achievedAt: string | null;
}

// §24.13: a goal the fights still bring closer, or one they have reached.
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

// A goal set now: the fights that finish from this second on count.
export function newGoal(id: string, exercises: readonly ExerciseRef[], target: number, now: Date): Goal {
  return { id, exercises, target, createdAt: toTheSecond(now.toISOString()) };
}

// The server keeps the moment of a goal to the second, as it keeps the end of a fight.
export function toTheSecond(instant: string): string {
  return `${instant.slice(0, 19)}.000Z`;
}

// A goal before its first fight.
export function trackGoal(goal: Goal, attempts: readonly Attempt[]): TrackedGoal {
  return advanceGoal({ ...goal, reps: 0, achievedAt: null }, attempts);
}

/**
 * The goal with the repetitions of more fights, such as those that wait in the browser for the
 * server: of its exercises, in the fights that finished since it was set, in the order they finished,
 * until the target. A battle that never started took no energy and brings nothing, as in the record
 * of the game.
 */
export function advanceGoal(goal: TrackedGoal, attempts: readonly Attempt[]): TrackedGoal {
  const counted = new Set(goal.exercises.map(({ id }) => id));
  const fights = attempts
    .filter((attempt): attempt is FightAttempt => attempt.mode === 'fight' && attempt.game !== null && attempt.finishedAt >= goal.createdAt)
    .toSorted((a, b) => compare(a.finishedAt, b.finishedAt) || compare(a.id, b.id));
  let { reps, achievedAt } = goal;

  for (const fight of fights) {
    if (achievedAt !== null) {
      break;
    }
    reps = Math.min(goal.target, reps + repsOf(fight, counted));

    if (reps === goal.target) {
      achievedAt = fight.finishedAt;
    }
  }

  return { ...goal, reps, achievedAt };
}

/**
 * The goals a set of a fight in progress has just reached: the sets done before it left them short
 * of their target, and with it they get there. `goals` stand as the fights before this one left them.
 */
export function goalsReachedBy(goals: readonly TrackedGoal[], before: FightSession, after: FightSession): readonly TrackedGoal[] {
  return goals.filter((goal) => {
    const counted = new Set(goal.exercises.map(({ id }) => id));

    return goal.reps + sessionReps(before, counted) < goal.target && goal.reps + sessionReps(after, counted) >= goal.target;
  });
}

// What the sets of a fight in progress have done so far of the exercises of a goal.
function sessionReps({ stages }: FightSession, exercises: ReadonlySet<string>): number {
  return stages.filter(({ exercise }) => exercises.has(exercise.id)).reduce((sum, stage) => sum + doneReps(stage), 0);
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

// §6.4: a set of a fight brings the repetitions the player did; one left undone brings nothing.
function repsOf(fight: FightAttempt, exercises: ReadonlySet<string>): number {
  return fight.result.exercises
    .filter(({ exercise }) => exercises.has(exercise.id))
    .flatMap(({ sets }) => sets)
    .reduce((sum, { reps }) => sum + (reps ?? 0), 0);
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
