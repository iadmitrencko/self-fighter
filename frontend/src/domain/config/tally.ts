import type { ExerciseRef } from '../catalog/exercise';
import type { FightGrid } from './grid';
import { EXERCISES_MAX, TALLY_TARGET_DEFAULT, TALLY_TARGET_MAX, TALLY_TARGET_MIN } from './limits';
import type { TallyConfig, TallyExercise } from './types';

/**
 * §6.6: a fight of «набір кількості» as the player puts it together: the exercises and the
 * repetitions to reach in each, in sets of any size.
 */
export interface TallyPlan {
  readonly exercises: readonly TallyExercise[];
}

// The count of an exercise stays within the limits: a step or a number beyond them stops at the edge.
export function clampTarget(target: number): number {
  return Number.isFinite(target)
    ? Math.min(TALLY_TARGET_MAX, Math.max(TALLY_TARGET_MIN, Math.round(target)))
    : TALLY_TARGET_MIN;
}

function row({ id, name }: ExerciseRef, target: number): TallyExercise {
  return { id, name, target: clampTarget(target) };
}

// The exercises of the grid with the repetitions of all their rounds: the same work as a count.
export function tallyOfGrid(grid: FightGrid): TallyPlan {
  return { exercises: grid.exercises.map((exercise) => row(exercise, exercise.sets.reduce((total, reps) => total + reps, 0))) };
}

/**
 * The last count of the player, so the next one starts from it, or the exercises of the grid before
 * any. Exercises that left the catalog are dropped and the rest take their current names; a count
 * beyond the limits comes within them.
 */
export function restoreTally(saved: TallyConfig | null, catalog: readonly ExerciseRef[], grid: FightGrid): TallyPlan {
  if (saved === null || saved.exercises.length === 0) {
    return tallyOfGrid(grid);
  }
  const exercises: TallyExercise[] = [];

  for (const { id, target } of saved.exercises) {
    const current = catalog.find((exercise) => exercise.id === id);

    if (current !== undefined && exercises.length < EXERCISES_MAX && !exercises.some((exercise) => exercise.id === id)) {
      exercises.push(row(current, target));
    }
  }

  return { exercises };
}

export function canAddTallyExercise(plan: TallyPlan): boolean {
  return plan.exercises.length < EXERCISES_MAX;
}

// A new exercise asks for as many repetitions as three rounds of a new exercise of the grid. It appears once.
export function addTallyExercise(plan: TallyPlan, exercise: ExerciseRef): TallyPlan {
  if (!canAddTallyExercise(plan) || plan.exercises.some(({ id }) => id === exercise.id)) {
    return plan;
  }

  return { exercises: [...plan.exercises, row(exercise, TALLY_TARGET_DEFAULT)] };
}

export function removeTallyExercise(plan: TallyPlan, id: string): TallyPlan {
  return { exercises: plan.exercises.filter((exercise) => exercise.id !== id) };
}

// A custom exercise renamed in the catalog takes its new name in the count as well.
export function renameTallyExercise(plan: TallyPlan, { id, name }: ExerciseRef): TallyPlan {
  return { exercises: plan.exercises.map((exercise) => (exercise.id === id ? { ...exercise, name } : exercise)) };
}

export function setTarget(plan: TallyPlan, id: string, target: number): TallyPlan {
  return {
    exercises: plan.exercises.map((exercise) => (exercise.id === id ? { ...exercise, target: clampTarget(target) } : exercise)),
  };
}

// The repetitions of every exercise together.
export function tallyTotal({ exercises }: { readonly exercises: readonly TallyExercise[] }): number {
  return exercises.reduce((total, { target }) => total + target, 0);
}

// The fight to start, or null while it has no exercise (§6.6).
export function tallyToConfig(plan: TallyPlan): TallyConfig | null {
  return plan.exercises.length === 0
    ? null
    : { mode: 'tally', exercises: plan.exercises.map(({ id, name, target }) => ({ id, name, target })) };
}
