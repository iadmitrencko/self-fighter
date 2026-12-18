import type { ExerciseRef } from '../catalog/exercise';
import { DONE_REPS_MAX, DONE_REPS_MIN, TALLY_SET_MAX, TALLY_SET_MIN } from '../config/limits';
import type { CampaignConfig } from '../config/types';
import { markSet, type Session, type SetStage, type TallySession } from '../engine/session';
import { addTallySet, tallySetDefault, tallyTurn } from '../engine/tally';
import { spendEnergy, type EnergyPool } from './energy';
import type { LevelDefinition } from './journey';

/**
 * §24.4: a battle of the game takes a unit of its pool when it starts, whatever its result.
 * The session keeps the new state of the pool, and the attempt carries it to the history.
 * Returns null when the pool is empty.
 */
export function enterBattle<TSession extends Session>(
  session: TSession,
  pool: EnergyPool,
  fullAt: string | null,
): TSession | null {
  const energyFullAt = spendEnergy(pool, fullAt, new Date(session.startedAt));

  return energyFullAt === null ? null : { ...session, game: { pool, energyFullAt } };
}

export function levelConfig(level: LevelDefinition, exercise: ExerciseRef): CampaignConfig {
  return {
    mode: 'campaign',
    level: level.id,
    exercise: { id: exercise.id, name: exercise.name },
    sets: [...level.sets],
  };
}

/**
 * §6, §24.5: the player says a set is done. A set of a fight keeps the repetitions done as well,
 * more or fewer than planned (§6.4), and the planned ones unless told otherwise. A set of a fight of
 * «набір кількості» goes to the exercise the player took while it is short of its count, or else to the
 * one whose turn it is, and takes as many as it offers unless told otherwise (§6.6). The rest between sets takes as long as it needs.
 */
export function completeSet<TSession extends Session>(session: TSession, reps?: number, exercise?: string): TSession {
  return completed(session, reps, exercise) as TSession;
}

function completed(session: Session, reps: number | undefined, exercise: string | undefined): Session {
  return session.mode === 'tally'
    ? completeTallySet(session, reps, exercise)
    : markSet(session, true, reps === undefined ? undefined : clampDoneReps(reps));
}

function completeTallySet(session: TallySession, reps: number | undefined, exercise: string | undefined): TallySession {
  const taken = tallyTurn(session, exercise);

  return taken === null
    ? session
    : addTallySet(session, taken.id, reps === undefined ? tallySetDefault(session, taken.id) : clampTallyReps(reps));
}

// The repetitions done stay within the limits: none at all, or as many as a set may plan.
export function clampDoneReps(reps: number): number {
  return Number.isFinite(reps) ? Math.min(DONE_REPS_MAX, Math.max(DONE_REPS_MIN, Math.round(reps))) : DONE_REPS_MIN;
}

// §6.6: a set of «набір кількості» takes one repetition at least: a set of none adds nothing to a count.
export function clampTallyReps(reps: number): number {
  return Number.isFinite(reps) ? Math.min(TALLY_SET_MAX, Math.max(TALLY_SET_MIN, Math.round(reps))) : TALLY_SET_MIN;
}

/**
 * §6, §24.5: leaving a battle of the game in the middle loses what is left of it, so its energy
 * stays spent. No set ahead is done, and a count of «набір кількості» stays where it is (§6.6).
 */
export function retreat<TSession extends Session>(session: TSession): TSession {
  return retreated(session) as TSession;
}

function retreated(session: Session): Session {
  switch (session.mode) {
    case 'tally':
      return { ...session, retreated: true };
    case 'fight':
      return { ...session, stages: leftUndone(session.stages) };
    case 'campaign':
      return { ...session, stages: leftUndone(session.stages) };
    case 'duel':
      return { ...session, stages: leftUndone(session.stages) };
  }
}

function leftUndone<TStage extends SetStage>(stages: readonly TStage[]): TStage[] {
  return stages.map((stage) => (stage.done === null ? { ...stage, done: false } : stage));
}
