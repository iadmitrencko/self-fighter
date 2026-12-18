import type { ExerciseRef } from '../catalog/exercise';
import { TALLY_SET_DEFAULT } from '../config/limits';
import type { TallyConfig, TallyExercise } from '../config/types';
import type { TallySession, TallyStage } from './session';

/**
 * §6.6: a fight of «набір кількості» in progress. Every exercise has a count to reach, and the player
 * does sets of any size until each count is reached: that wins the fight. The sets go round the
 * exercises still short of their count, as the rounds of a fight go round its exercises (§6.3), and the
 * player may take another of them instead.
 */

interface TallyState {
  readonly config: TallyConfig;
  readonly stages: readonly TallyStage[];
}

// An exercise of the fight with what is done of it so far.
export interface TallyCount {
  readonly exercise: TallyExercise;
  // The repetitions done, past the count too when the last set went beyond it.
  readonly done: number;
  readonly sets: number;
  readonly reached: boolean;
}

// The exercises in the order of the fight, each with its repetitions and sets so far.
export function tallyCounts({ config, stages }: TallyState): readonly TallyCount[] {
  return config.exercises.map((exercise) => {
    const own = stages.filter((stage) => stage.exercise.id === exercise.id);
    const done = own.reduce((sum, { reps }) => sum + reps, 0);

    return { exercise, done, sets: own.length, reached: done >= exercise.target };
  });
}

// Every count is reached: the fight is won.
export function tallyOver(state: TallyState): boolean {
  return tallyCounts(state).every(({ reached }) => reached);
}

// Whether the exercise is in the fight and still short of its count, so it may take a set.
export function tallyOpen(state: TallyState, exercise: string): boolean {
  return tallyCounts(state).some((count) => count.exercise.id === exercise && !count.reached);
}

/**
 * The exercise of the next set unless the player takes another: of those still short of their count,
 * the one with the fewest sets so far, the first in the fight among equals. Null once every count is
 * reached.
 */
export function nextTallyExercise(state: TallyState): ExerciseRef | null {
  const open = tallyCounts(state).filter(({ reached }) => !reached);
  const fewest = open.reduce<TallyCount | null>((best, count) => (best === null || count.sets < best.sets ? count : best), null);

  return fewest === null ? null : { id: fewest.exercise.id, name: fewest.exercise.name };
}

// The exercise of the set to do now: the one the player took while it is short of its count, or else
// the one whose turn it is. Null once every count is reached.
export function tallyTurn(state: TallyState, picked?: string): ExerciseRef | null {
  const own = picked === undefined ? undefined : state.config.exercises.find(({ id }) => id === picked);

  return own !== undefined && tallyOpen(state, own.id) ? { id: own.id, name: own.name } : nextTallyExercise(state);
}

// What a set of the exercise offers before the player changes it: as many as its last set, ten for the
// first one, and no more than is left of its count.
export function tallySetDefault(state: TallyState, exercise: string): number {
  const count = tallyCounts(state).find((candidate) => candidate.exercise.id === exercise);

  if (count === undefined) {
    return TALLY_SET_DEFAULT;
  }
  const last = state.stages.findLast((stage) => stage.exercise.id === exercise)?.reps ?? TALLY_SET_DEFAULT;

  return Math.max(1, Math.min(last, count.exercise.target - count.done));
}

/**
 * A set done of an exercise still short of its count, with the repetitions the player did. A set of an
 * exercise that has reached its count, of one the fight does not have or of a fight that is over
 * records nothing, so a second tap changes nothing.
 */
export function addTallySet(session: TallySession, exercise: string, reps: number): TallySession {
  const own = session.config.exercises.find(({ id }) => id === exercise);

  return own === undefined || session.retreated || !tallyOpen(session, own.id)
    ? session
    : { ...session, stages: [...session.stages, { exercise: { id: own.id, name: own.name }, reps }] };
}
