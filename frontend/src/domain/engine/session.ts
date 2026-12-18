import type { ExerciseRef } from '../catalog/exercise';
import { roundsOf } from '../config/grid';
import type { CampaignConfig, DuelConfig, FightConfig, TallyConfig } from '../config/types';
import type { EnergyPool } from '../kozak/energy';
import { tallyOver } from './tally';

// Version 8 knows the battles of the game only: a fight in rounds (§6) or as a count (§6.6), a level
// of the journey (§24.5) and a battle of the duel with the King of robbers (§24.9). A set of a fight
// keeps the repetitions the player did, so a fight may end in a draw (§6.4), and a fight may name the
// daily goal it is fought for (§24.14). Section 3.7 of the plan.
export const SCHEMA_VERSION = 8 as const;

// A battle of the game: the pool of energy it took and when that pool is full again (§24.4).
export interface GameMark {
  readonly pool: EnergyPool;
  readonly energyFullAt: string;
}

// One set of a battle: its repetitions and, once its turn has passed, whether they were done.
export interface SetStage {
  readonly target: number;
  // null while the set waits, false once the player retreated before doing it.
  readonly done: boolean | null;
}

// A set of a fight: one exercise in one round, and the repetitions the player did, as many as
// planned, more or fewer (§6.4). null while the set waits, and for good once the player retreated.
export interface FightStage extends SetStage {
  readonly round: number;
  readonly exercise: ExerciseRef;
  readonly reps: number | null;
}

// A set of a round of the duel and its exercise.
export interface DuelStage extends SetStage {
  readonly exercise: ExerciseRef;
}

// §6.6: a set of a fight of «набір кількості»: its exercise and the repetitions done, one at least.
export interface TallyStage {
  readonly exercise: ExerciseRef;
  readonly reps: number;
}

interface SessionBase {
  readonly schemaVersion: typeof SCHEMA_VERSION;
  readonly id: string;
  readonly startedAt: string;
  // The pool of energy the battle took, set as it starts (§24.4).
  readonly game: GameMark | null;
}

// A fight the player puts together, in rounds or as a count.
interface ArenaBase extends SessionBase {
  // §24.14: the daily goal the fight is fought for, when it started from the goal.
  readonly dailyGoal?: string;
}

export interface FightSession extends ArenaBase {
  readonly mode: 'fight';
  readonly config: FightConfig;
  readonly stages: readonly FightStage[];
}

// §6.6: a fight of «набір кількості». A set joins it once it is done: how many it takes is up to the
// player.
export interface TallySession extends ArenaBase {
  readonly mode: 'tally';
  readonly config: TallyConfig;
  readonly stages: readonly TallyStage[];
  // Whether the player left before every count was reached (§12.4).
  readonly retreated: boolean;
}

// A level of the journey: a stage per set.
export interface CampaignSession extends SessionBase {
  readonly mode: 'campaign';
  readonly config: CampaignConfig;
  readonly stages: readonly SetStage[];
}

// §24.9: a battle of the duel with the King: a stage per set of the round it goes on with.
export interface DuelSession extends SessionBase {
  readonly mode: 'duel';
  readonly config: DuelConfig;
  readonly stages: readonly DuelStage[];
}

export type Session = FightSession | TallySession | CampaignSession | DuelSession;

// The battles whose sets are known before they start, each waiting for its turn.
export type StagedSession = FightSession | CampaignSession | DuelSession;

// The fights take the energy of fights, so one of them is in progress at a time (§24.4).
export type ArenaSession = FightSession | TallySession;

// The battles of the journey take its energy, so one of them is in progress at a time (§24.4).
export type JourneySession = CampaignSession | DuelSession;

export function isFightSession(session: Session): session is FightSession {
  return session.mode === 'fight';
}

export function isArenaSession(session: Session): session is ArenaSession {
  return session.mode === 'fight' || session.mode === 'tally';
}

export function isCampaignSession(session: Session): session is CampaignSession {
  return session.mode === 'campaign';
}

export function isJourneySession(session: Session): session is JourneySession {
  return session.mode === 'campaign' || session.mode === 'duel';
}

export interface SessionDeps {
  readonly now: () => Date;
  readonly newId: () => string;
}

// A fight goes round by round: every exercise of the first round, then every one of the second (§6).
function fightStages(config: FightConfig): FightStage[] {
  return Array.from({ length: roundsOf(config) }, (_, round) =>
    config.exercises.flatMap(({ id, name, sets }) => {
      const target = sets[round];

      return target === undefined ? [] : [{ round, exercise: { id, name }, target, done: null, reps: null }];
    }),
  ).flat();
}

function campaignStages({ sets }: CampaignConfig): SetStage[] {
  return sets.map((target) => ({ target, done: null }));
}

function duelStages({ sets }: DuelConfig): DuelStage[] {
  return sets.map(({ exercise, reps }) => ({ exercise, target: reps, done: null }));
}

type AnyConfig = FightConfig | TallyConfig | CampaignConfig | DuelConfig;

export function createSession(config: FightConfig, deps: SessionDeps): FightSession;
export function createSession(config: TallyConfig, deps: SessionDeps): TallySession;
export function createSession(config: CampaignConfig, deps: SessionDeps): CampaignSession;
export function createSession(config: DuelConfig, deps: SessionDeps): DuelSession;
export function createSession(config: FightConfig | TallyConfig, deps: SessionDeps): ArenaSession;
export function createSession(config: AnyConfig, deps: SessionDeps): Session;
// Everything the battle depends on is fixed here, so a reload or a change of the catalog cannot change it.
export function createSession(source: AnyConfig, { now, newId }: SessionDeps): Session {
  const config = JSON.parse(JSON.stringify(source)) as AnyConfig;
  const base = {
    schemaVersion: SCHEMA_VERSION,
    id: newId(),
    startedAt: now().toISOString(),
    game: null,
  };

  switch (config.mode) {
    case 'campaign':
      return { ...base, mode: config.mode, config, stages: campaignStages(config) };
    case 'duel':
      return { ...base, mode: config.mode, config, stages: duelStages(config) };
    case 'fight':
      return { ...base, mode: config.mode, config, stages: fightStages(config) };
    case 'tally':
      return { ...base, mode: config.mode, config, stages: [], retreated: false };
  }
}

/**
 * The set to do now, or null once the battle is over: every set is done or the player retreated. A
 * fight of «набір кількості» is over once every count is reached, and its next set is a new one.
 */
export function nextStageIndex(session: Session): number | null {
  if (session.mode === 'tally') {
    return session.retreated || tallyOver(session) ? null : session.stages.length;
  }
  if (session.stages.some(({ done }) => done === false)) {
    return null;
  }
  const next = session.stages.findIndex(({ done }) => done === null);

  return next === -1 ? null : next;
}

/**
 * Marks the set to do now. A set of a fight done keeps its repetitions, those planned unless the
 * player says otherwise (§6.4). A battle that is over stays as it was, so a second tap records nothing.
 */
export function markSet<TSession extends StagedSession>(session: TSession, done: boolean, reps?: number): TSession {
  const index = nextStageIndex(session);

  if (index === null) {
    return session;
  }

  return {
    ...session,
    stages: session.stages.map((stage, position) => (position === index ? marked(stage, done, reps) : stage)),
  };
}

function marked<TStage extends SetStage>(stage: TStage, done: boolean, reps: number | undefined): TStage {
  return 'reps' in stage ? { ...stage, done, reps: done ? (reps ?? stage.target) : null } : { ...stage, done };
}

// The repetitions a set has done: those the player said in a fight, the planned ones in the journey.
export function doneReps(stage: SetStage | FightStage): number {
  if (stage.done !== true) {
    return 0;
  }

  return 'reps' in stage && stage.reps !== null ? stage.reps : stage.target;
}

/**
 * The repetitions of a battle in progress so far and those it plans, of every exercise together: the
 * sets done of a fight in rounds and of the journey, and of a fight of «набір кількості» the sets done
 * and the counts to reach.
 */
export function sessionReps(session: Session): { readonly done: number; readonly total: number } {
  if (session.mode === 'tally') {
    return {
      done: session.stages.reduce((sum, { reps }) => sum + reps, 0),
      total: session.config.exercises.reduce((sum, { target }) => sum + target, 0),
    };
  }
  const stages: readonly (SetStage | FightStage)[] = session.stages;

  return {
    done: stages.reduce((sum, stage) => sum + doneReps(stage), 0),
    total: stages.reduce((sum, { target }) => sum + target, 0),
  };
}
