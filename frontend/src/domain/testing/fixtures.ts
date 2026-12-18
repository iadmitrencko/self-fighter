import fc from 'fast-check';
import type { ExerciseRef } from '../catalog/exercise';
import { EXERCISES_MAX, ROUNDS_MAX, SET_REPS_MAX, SET_REPS_MIN } from '../config/limits';
import type { FightConfig, TallyConfig } from '../config/types';
import {
  createSession,
  nextStageIndex,
  type FightSession,
  type FightStage,
  type GameMark,
  type Session,
  type SessionDeps,
  type TallySession,
} from '../engine/session';
import { finalize, type CampaignAttempt, type DuelAttempt, type FightAttempt, type TallyAttempt } from '../history/attempt';
import { completeSet, levelConfig, retreat } from '../kozak/battle';
import { DUEL, duelConfig, duelProgress, type DuelDone } from '../kozak/duel';
import { findLevel, SICH } from '../kozak/journey';
import type { BattleOutcome, Outcome } from '../results/results';

export const pushUps: ExerciseRef = { id: 'push-ups', name: 'Відтискання' };
export const squats: ExerciseRef = { id: 'squats', name: 'Присідання' };
export const pullUps: ExerciseRef = { id: 'pull-ups', name: 'Підтягування' };

export const STARTED_AT = new Date('2026-10-30T10:00:00.000Z');
const FINISHED_AT = new Date(STARTED_AT.getTime() + 600_000);

export function testDeps(overrides: Partial<SessionDeps> = {}): SessionDeps {
  let created = 0;

  return {
    now: () => STARTED_AT,
    newId: () => {
      created += 1;

      return `attempt-${created}`;
    },
    ...overrides,
  };
}

// Any attempt to change a frozen value throws in strict mode, so it proves a function is pure.
export function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }

  return value;
}

// Does every set, or retreats when the set `retreatAt` comes (§6, §24.5).
export function play<TSession extends Session>(session: TSession, retreatAt: number | null = null): TSession {
  let current = session;

  // Bounded, so a broken engine fails the test instead of hanging it.
  for (let step = 0; step < session.stages.length; step += 1) {
    const index = nextStageIndex(current);

    if (index === null) {
      break;
    }
    current = index === retreatAt ? retreat(current) : completeSet(current);
  }

  return current;
}

/**
 * §6.4: does every set of a fight with the repetitions `reps` gives it, those planned unless it says
 * otherwise, or retreats when the set `retreatAt` comes.
 */
export function playFight(
  session: FightSession,
  reps: (stage: FightStage) => number = ({ target }) => target,
  retreatAt: number | null = null,
): FightSession {
  let current = session;

  for (let step = 0; step < session.stages.length; step += 1) {
    const index = nextStageIndex(current);
    const stage = index === null ? undefined : current.stages[index];

    if (index === null || stage === undefined) {
      break;
    }
    current = index === retreatAt ? retreat(current) : completeSet(current, reps(stage));
  }

  return current;
}

/**
 * §6.4: the repetitions that end a fight as asked. Every set as planned wins it; a draw wins the first
 * half of its rounds and falls one repetition short in every set of the second half, so it loses those
 * rounds, and its rounds must be even.
 */
export function repsFor(outcome: Exclude<Outcome, 'loss'>, rounds: number): (stage: FightStage) => number {
  if (outcome === 'draw' && rounds % 2 !== 0) {
    throw new Error(`A fight of ${rounds} rounds cannot end in a draw`);
  }

  return ({ round, target }) => (outcome === 'draw' && round >= rounds / 2 ? target - 1 : target);
}

// §6: push-ups and squats in three rounds.
export function fightConfig(overrides: Partial<FightConfig> = {}): FightConfig {
  return {
    mode: 'fight',
    exercises: [
      { ...pushUps, sets: [10, 12, 10] },
      { ...squats, sets: [15, 15, 20] },
    ],
    ...overrides,
  };
}

const repsArbitrary = fc.integer({ min: SET_REPS_MIN, max: SET_REPS_MAX });

// Any fight the grid lets the player put together.
export const fightConfigArbitrary: fc.Arbitrary<FightConfig> = fc
  .record({ rounds: fc.integer({ min: 1, max: ROUNDS_MAX }), count: fc.integer({ min: 1, max: EXERCISES_MAX }) })
  .chain(({ rounds, count }) =>
    fc.array(fc.array(repsArbitrary, { minLength: rounds, maxLength: rounds }), { minLength: count, maxLength: count }),
  )
  .map((rows) => ({
    mode: 'fight' as const,
    exercises: rows.map((sets, index) => ({ id: `exercise-${index + 1}`, name: `Вправа ${index + 1}`, sets })),
  }));

// §6.6: a fight of «набір кількості»: 30 push-ups and 40 squats.
export function tallyConfig(overrides: Partial<TallyConfig> = {}): TallyConfig {
  return {
    mode: 'tally',
    exercises: [
      { ...pushUps, target: 30 },
      { ...squats, target: 40 },
    ],
    ...overrides,
  };
}

/**
 * §6.6: does sets of `reps` repetitions, each of the exercise whose turn it is, until every count is
 * reached, or no more than `sets` of them.
 */
export function playTally(session: TallySession, reps = 10, sets = Number.POSITIVE_INFINITY): TallySession {
  let current = session;

  // Bounded, so a broken engine fails the test instead of hanging it.
  for (let step = 0; step < Math.min(sets, 2000) && nextStageIndex(current) !== null; step += 1) {
    current = completeSet(current, reps);
  }

  return current;
}

/**
 * §6.6: a fight of «набір кількості» of the game, won set by set or left after two sets, for a daily
 * goal when it names one (§24.14).
 */
export function tallyAttempt(outcome: BattleOutcome, game: GameMark = fightGame(), dailyGoal?: string): TallyAttempt {
  const created = createSession(tallyConfig(), testDeps());
  const session = dailyGoal === undefined ? created : { ...created, dailyGoal };

  return { ...finalize(outcome === 'win' ? playTally(session) : retreat(playTally(session, 10, 2)), FINISHED_AT), game };
}

export function fightGame(energyFullAt = '2026-10-30T12:00:00.000Z'): GameMark {
  return { pool: 'fight', energyFullAt };
}

// §6: push-ups and squats in two rounds: an even fight may end in a draw (§6.4).
export function evenFightConfig(): FightConfig {
  return fightConfig({
    exercises: [
      { ...pushUps, sets: [10, 12] },
      { ...squats, sets: [15, 15] },
    ],
  });
}

/**
 * §6: a fight of the game: every set as planned, left before its last set, or drawn as `repsFor`
 * draws it in two rounds.
 */
export function fightAttempt(outcome: Outcome, game: GameMark = fightGame()): FightAttempt {
  const session = createSession(outcome === 'draw' ? evenFightConfig() : fightConfig(), testDeps());
  const played =
    outcome === 'loss'
      ? playFight(session, undefined, session.stages.length - 1)
      : playFight(session, repsFor(outcome, outcome === 'draw' ? 2 : 3));

  return { ...finalize(played, FINISHED_AT), game };
}

// §24.5: a level of the journey, won or left before its first set.
// A level of the journey; a loss leaves its sets from `retreatAt` on undone.
export function campaignAttempt(
  id: string,
  outcome: BattleOutcome = 'win',
  energyFullAt = '2026-10-30T15:00:00.000Z',
  { exercise = pullUps, retreatAt = 0 }: { readonly exercise?: ExerciseRef; readonly retreatAt?: number } = {},
): CampaignAttempt {
  const level = findLevel(SICH, id);

  if (level === null) {
    throw new Error(`The journey has no level ${id}`);
  }
  const session = createSession(levelConfig(level, exercise), testDeps());
  const played = outcome === 'win' ? play(session) : play(session, retreatAt);

  return { ...finalize(played, FINISHED_AT), game: { pool: 'campaign', energyFullAt } };
}

/**
 * §24.9: a battle of the duel with the King that goes on with its round after the sets done before,
 * every set done or left at the set `retreatAt`.
 */
export function duelBattle(
  round: number,
  finishedAt: string,
  energyFullAt: string,
  {
    done = {},
    retreatAt = null,
    newId,
  }: { readonly done?: DuelDone; readonly retreatAt?: number | null; readonly newId?: () => string } = {},
): DuelAttempt {
  const progress = duelProgress(DUEL, done, true).rounds[round - 1];
  const config = progress === undefined ? null : duelConfig(progress, [pushUps, squats, pullUps]);

  if (config === null) {
    throw new Error(`The duel has no sets left in round ${round}`);
  }
  const session = createSession(config, testDeps(newId === undefined ? {} : { newId }));

  return { ...finalize(play(session, retreatAt), new Date(finishedAt)), game: { pool: 'campaign', energyFullAt } };
}
