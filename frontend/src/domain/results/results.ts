import type { ExerciseRef } from '../catalog/exercise';
import type { FightConfig, TallyConfig } from '../config/types';
import type { DuelStage, FightStage, SetStage, TallyStage } from '../engine/session';

// The result of a whole battle (§14.2). A fight in rounds may end in a draw (§6.4); a fight of «набір
// кількості», a level of the journey and a battle of the duel are won or lost.
export type Outcome = 'win' | 'draw' | 'loss';
export type BattleOutcome = Exclude<Outcome, 'draw'>;

// A set of the journey: done or not.
export interface SetResult {
  readonly target: number;
  readonly done: boolean;
}

// §6.4: a set of a fight: the repetitions planned and those done, more or fewer. null when the player
// retreated before the set came.
export interface FightSetResult {
  readonly target: number;
  readonly reps: number | null;
}

// §6: the sets of one exercise of a fight, one for every round.
export interface FightExerciseResult {
  readonly exercise: ExerciseRef;
  readonly sets: readonly FightSetResult[];
}

// §6.4: a fight goes to the side with more rounds, and as many rounds won as lost is a draw.
export interface FightResult {
  readonly exercises: readonly FightExerciseResult[];
  readonly outcome: Outcome;
}

// §6.6: an exercise of a fight of «набір кількості»: the repetitions to reach and every set done of it,
// in order.
export interface TallyExerciseResult {
  readonly exercise: ExerciseRef;
  readonly target: number;
  readonly sets: readonly number[];
}

// §6.6: a fight of «набір кількості» is won when every count is reached, and a retreat loses it.
export interface TallyResult {
  readonly exercises: readonly TallyExerciseResult[];
  readonly outcome: BattleOutcome;
}

// §24.5: a level of the journey is won when every set is done.
export interface CampaignResult {
  readonly sets: readonly SetResult[];
  readonly outcome: BattleOutcome;
}

// §24.9: a set of the duel with its exercise.
export interface DuelSetResult extends SetResult {
  readonly exercise: ExerciseRef;
}

// A battle of the duel is won when it does every set left in its round.
export interface DuelResult {
  readonly sets: readonly DuelSetResult[];
  readonly outcome: BattleOutcome;
}

// §6.4: the rounds of a fight won, drawn and lost.
export interface RoundScore {
  readonly won: number;
  readonly drawn: number;
  readonly lost: number;
}

function setResult({ target, done }: SetStage): SetResult {
  return { target, done: done === true };
}

function decide(sets: readonly SetResult[]): BattleOutcome {
  return sets.every(({ done }) => done) ? 'win' : 'loss';
}

// §6.4: the side with more wins takes it, and as many wins as losses is a draw: so the sets decide a
// round, and the rounds decide the fight.
function majority(won: number, lost: number): Outcome {
  return won > lost ? 'win' : won < lost ? 'loss' : 'draw';
}

// §6.4: a set of a fight is won when the player did the repetitions planned or more. A set the player
// never came to is lost.
export function setHolds({ target, reps }: FightSetResult): boolean {
  return reps !== null && reps >= target;
}

// §6.4: every exercise of a round counts apart, so a round of two exercises, one set won and one lost,
// is a draw.
function roundOutcome(sets: readonly FightSetResult[]): Outcome {
  const won = sets.filter(setHolds).length;

  return majority(won, sets.length - won);
}

function score(rounds: readonly Outcome[]): RoundScore {
  const count = (outcome: Outcome) => rounds.filter((round) => round === outcome).length;

  return { won: count('win'), drawn: count('draw'), lost: count('loss') };
}

export function fightRounds(exercises: readonly FightExerciseResult[]): Outcome[] {
  const rounds = Math.max(0, ...exercises.map(({ sets }) => sets.length));

  return Array.from({ length: rounds }, (_, round) =>
    // An exercise without the round has no set in it.
    roundOutcome(exercises.flatMap(({ sets }) => sets.slice(round, round + 1))),
  );
}

export function roundScore(exercises: readonly FightExerciseResult[]): RoundScore {
  return score(fightRounds(exercises));
}

// §6.4: the score of a fight in progress: the rounds over so far, those whose every set is done.
export function scoreSoFar(stages: readonly FightStage[]): RoundScore {
  const rounds = [...new Set(stages.map(({ round }) => round))].map((round) => stages.filter((stage) => stage.round === round));

  return score(rounds.filter((sets) => sets.every(({ done }) => done === true)).map(roundOutcome));
}

// §12.4: the player left the fight before its last set.
export function retreated(exercises: readonly FightExerciseResult[]): boolean {
  return exercises.some(({ sets }) => sets.some(({ reps }) => reps === null));
}

// The repetitions the fight planned and those the player did.
export function fightReps(exercises: readonly FightExerciseResult[]): { readonly done: number; readonly planned: number } {
  const sets = exercises.flatMap(({ sets: list }) => list);

  return {
    done: sets.reduce((total, { reps }) => total + (reps ?? 0), 0),
    planned: sets.reduce((total, { target }) => total + target, 0),
  };
}

/**
 * §6.4, §12.4: more rounds won than lost wins the fight, and as many is a draw; a drawn round counts
 * for neither side. A retreat loses the fight, whatever its rounds say.
 */
function decideFight(exercises: readonly FightExerciseResult[]): Outcome {
  if (retreated(exercises)) {
    return 'loss';
  }
  const { won, lost } = roundScore(exercises);

  return majority(won, lost);
}

export function computeFightResult(config: FightConfig, stages: readonly FightStage[]): FightResult {
  const exercises = config.exercises.map(({ id, name }) => ({
    exercise: { id, name },
    sets: stages
      .filter(({ exercise }) => exercise.id === id)
      .map(({ target, done, reps }) => ({ target, reps: done === true ? reps : null })),
  }));

  return { exercises, outcome: decideFight(exercises) };
}

// §6.6: the repetitions an exercise of a fight of «набір кількості» has done.
export function tallyDone({ sets }: TallyExerciseResult): number {
  return sets.reduce((total, reps) => total + reps, 0);
}

export function tallyReached(exercise: TallyExerciseResult): boolean {
  return tallyDone(exercise) >= exercise.target;
}

// The repetitions the counts asked for and those the player did, past a count too.
export function tallyReps(exercises: readonly TallyExerciseResult[]): { readonly done: number; readonly target: number } {
  return {
    done: exercises.reduce((total, exercise) => total + tallyDone(exercise), 0),
    target: exercises.reduce((total, { target }) => total + target, 0),
  };
}

/**
 * §6.6, §12.4: a fight of «набір кількості» is over once every count is reached, which wins it, or once
 * the player leaves it, which loses it whatever is done.
 */
export function computeTallyResult(config: TallyConfig, stages: readonly TallyStage[], retreated: boolean): TallyResult {
  const exercises = config.exercises.map(({ id, name, target }) => ({
    exercise: { id, name },
    target,
    sets: stages.filter(({ exercise }) => exercise.id === id).map(({ reps }) => reps),
  }));

  return { exercises, outcome: !retreated && exercises.every(tallyReached) ? 'win' : 'loss' };
}

export function computeCampaignResult(stages: readonly SetStage[]): CampaignResult {
  const sets = stages.map(setResult);

  return { sets, outcome: decide(sets) };
}

export function computeDuelResult(stages: readonly DuelStage[]): DuelResult {
  const sets = stages.map((stage) => ({ exercise: stage.exercise, ...setResult(stage) }));

  return { sets, outcome: decide(sets) };
}
