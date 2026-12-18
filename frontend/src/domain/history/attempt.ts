import type { CampaignConfig, DuelConfig, FightConfig, TallyConfig } from '../config/types';
import {
  nextStageIndex,
  SCHEMA_VERSION,
  type ArenaSession,
  type CampaignSession,
  type DuelSession,
  type FightSession,
  type GameMark,
  type Session,
  type TallySession,
} from '../engine/session';
import {
  computeCampaignResult,
  computeDuelResult,
  computeFightResult,
  computeTallyResult,
  type CampaignResult,
  type DuelResult,
  type FightResult,
  type TallyResult,
} from '../results/results';

export interface AttemptBase {
  readonly schemaVersion: typeof SCHEMA_VERSION;
  readonly id: string;
  readonly startedAt: string;
  readonly finishedAt: string;
  readonly durationMs: number;
  // The pool of energy the battle took (§24.4). A saved attempt always names it; only a battle that
  // never started, as a test may finish one, has none.
  readonly game: GameMark | null;
}

// A fight the player put together, in rounds or as a count.
interface ArenaAttemptBase extends AttemptBase {
  // §24.14: the daily goal the fight was fought for, when it started from the goal.
  readonly dailyGoal?: string;
}

// §6: a fight of the game in rounds.
export interface FightAttempt extends ArenaAttemptBase {
  readonly mode: 'fight';
  readonly config: FightConfig;
  readonly result: FightResult;
}

// §6.6: a fight of «набір кількості».
export interface TallyAttempt extends ArenaAttemptBase {
  readonly mode: 'tally';
  readonly config: TallyConfig;
  readonly result: TallyResult;
}

// §24.5: a level of the journey.
export interface CampaignAttempt extends AttemptBase {
  readonly mode: 'campaign';
  readonly config: CampaignConfig;
  readonly result: CampaignResult;
}

// §24.9: a battle of the duel with the King of robbers.
export interface DuelAttempt extends AttemptBase {
  readonly mode: 'duel';
  readonly config: DuelConfig;
  readonly result: DuelResult;
}

// Every attempt is a battle of the game (§24.1).
export type Attempt = FightAttempt | TallyAttempt | CampaignAttempt | DuelAttempt;
export type AttemptMode = Attempt['mode'];

// The fights of the section «Бій», in rounds or as a count: both take the energy of fights.
export type ArenaAttempt = FightAttempt | TallyAttempt;

export function isArenaAttempt(attempt: Attempt): attempt is ArenaAttempt {
  return attempt.mode === 'fight' || attempt.mode === 'tally';
}

// §14.3: the exercises an attempt has, by their ids, each once: those of a fight, the exercise of a
// level of the journey, the exercises of the sets of a battle of the duel.
export function exercisesOf(attempt: Attempt): readonly string[] {
  switch (attempt.mode) {
    case 'fight':
    case 'tally':
      return attempt.config.exercises.map(({ id }) => id);
    case 'campaign':
      return [attempt.config.exercise.id];
    case 'duel':
      return [...new Set(attempt.config.sets.map(({ exercise }) => exercise.id))];
  }
}

// The daily goal a fight names comes along to its attempt; any other battle has none.
function dailyGoalOf({ dailyGoal }: ArenaSession): { readonly dailyGoal?: string } {
  return dailyGoal === undefined ? {} : { dailyGoal };
}

export function finalize(session: FightSession, finishedAt: Date): FightAttempt;
export function finalize(session: TallySession, finishedAt: Date): TallyAttempt;
export function finalize(session: CampaignSession, finishedAt: Date): CampaignAttempt;
export function finalize(session: DuelSession, finishedAt: Date): DuelAttempt;
export function finalize(session: ArenaSession, finishedAt: Date): ArenaAttempt;
export function finalize(session: Session, finishedAt: Date): Attempt;
// The attempt keeps the id of the session, so saving it twice cannot create a second record.
export function finalize(session: Session, finishedAt: Date): Attempt {
  if (nextStageIndex(session) !== null) {
    throw new Error(`Session ${session.id} is not finished`);
  }

  const base = {
    schemaVersion: SCHEMA_VERSION,
    id: session.id,
    startedAt: session.startedAt,
    finishedAt: finishedAt.toISOString(),
    // The device clock can move backwards during a battle.
    durationMs: Math.max(0, finishedAt.getTime() - Date.parse(session.startedAt)),
    game: session.game,
  };

  switch (session.mode) {
    case 'campaign':
      return { ...base, mode: session.mode, config: session.config, result: computeCampaignResult(session.stages) };
    case 'duel':
      return { ...base, mode: session.mode, config: session.config, result: computeDuelResult(session.stages) };
    case 'fight':
      return {
        ...base,
        ...dailyGoalOf(session),
        mode: session.mode,
        config: session.config,
        result: computeFightResult(session.config, session.stages),
      };
    case 'tally':
      return {
        ...base,
        ...dailyGoalOf(session),
        mode: session.mode,
        config: session.config,
        result: computeTallyResult(session.config, session.stages, session.retreated),
      };
  }
}
