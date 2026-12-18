import type { ArenaConfig } from '../domain/config/types';
import type { Attempt } from '../domain/history/attempt';
import type { Statistics } from '../domain/history/statistics';
import { WEEKDAYS, type DailyGoal, type Weekday } from '../domain/kozak/daily';
import type { TrackedGoal } from '../domain/kozak/goals';
import type { ExerciseTotal, GameRecord, Tally } from '../domain/kozak/record';
import { isRecord } from './buffer';
import type {
  AttemptPage,
  CurrentUser,
  CustomExercise,
  Settings,
} from './contract';
import { StorageError } from './errors';

// The shapes the server sends (backend/src/*/Application/*View.php). Any other shape is a server failure.

// The account signed in on this browser, or none (§23.1).
export interface BrowserState {
  readonly user: CurrentUser | null;
}

export function parseMe(body: unknown): BrowserState {
  if (!isRecord(body)) {
    throw unexpected();
  }

  return { user: body.user === null ? null : parseUser(body.user) };
}

// §22: whether the analytics count the player (backend/src/Analytics/Presentation/Http/AnalyticsController.php).
export function parseAnalytics(body: unknown): boolean {
  if (!isRecord(body) || typeof body.enabled !== 'boolean') {
    throw unexpected();
  }

  return body.enabled;
}

export function parseExercises(body: unknown): CustomExercise[] {
  if (!Array.isArray(body)) {
    throw unexpected();
  }

  return body.map(parseExercise);
}

export function parseExercise(value: unknown): CustomExercise {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    typeof value.description !== 'string'
  ) {
    throw unexpected();
  }

  return { id: value.id, name: value.name, description: value.description };
}

// The server checked every configuration against the schema when it was saved.
export function parseSettings(body: unknown): Settings {
  if (!isRecord(body)) {
    throw unexpected();
  }

  return body;
}

// The server checked every attempt against the schema before it saved it.
export function parseAttempt(value: unknown): Attempt {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.finishedAt !== 'string') {
    throw unexpected();
  }

  return value as unknown as Attempt;
}

export function parsePage(body: unknown): AttemptPage {
  if (
    !isRecord(body) ||
    !Array.isArray(body.items) ||
    (body.nextCursor !== null && typeof body.nextCursor !== 'string')
  ) {
    throw unexpected();
  }

  return {
    items: body.items.map((item) => ({ attempt: parseAttempt(item), status: 'saved' as const })),
    nextCursor: body.nextCursor,
  };
}

export function parseStatistics(body: unknown): Statistics {
  if (
    !isRecord(body) ||
    typeof body.total !== 'number' ||
    typeof body.wins !== 'number' ||
    typeof body.draws !== 'number' ||
    typeof body.losses !== 'number'
  ) {
    throw unexpected();
  }

  return {
    total: body.total,
    wins: body.wins,
    draws: body.draws,
    losses: body.losses,
  };
}

// §24: the record of the game as the server counts it from the attempts it keeps.
export function parseGameRecord(body: unknown): GameRecord {
  if (
    !isRecord(body) ||
    !Array.isArray(body.passed) ||
    !body.passed.every((level) => typeof level === 'string') ||
    !isRecord(body.energy) ||
    !isOptionalText(body.energy.fight) ||
    !isOptionalText(body.energy.campaign) ||
    !isOptionalText(body.duelAt)
  ) {
    throw unexpected();
  }

  return {
    fights: parseTally(body.fights),
    campaign: parseTally(body.campaign),
    passed: body.passed,
    energy: { fight: body.energy.fight, campaign: body.energy.campaign },
    exercises: parseExerciseTotals(body.exercises),
    days: parseDays(body.days),
    week: parseWeek(body.week),
    duel: parseDuel(body.duel),
    duelAt: body.duelAt,
    daily: parseDaily(body.daily),
  };
}

// §24.14: the days a fight of each daily goal was won, by the id of the goal.
function parseDaily(value: unknown): Readonly<Record<string, readonly string[]>> {
  if (!isRecord(value)) {
    throw unexpected();
  }

  return Object.fromEntries(Object.entries(value).map(([goal, days]) => [goal, parseDays(days)]));
}

// §24.10: the largest set and every repetition done of each exercise, by its id.
function parseExerciseTotals(value: unknown): Readonly<Record<string, ExerciseTotal>> {
  if (!isRecord(value)) {
    throw unexpected();
  }

  return Object.fromEntries(
    Object.entries(value).map(([exercise, totals]) => {
      if (!isRecord(totals) || !isCount(totals.best) || !isCount(totals.total)) {
        throw unexpected();
      }

      return [exercise, { best: totals.best, total: totals.total }];
    }),
  );
}

// §24.12: the days with a battle by the calendar of the player, as 'YYYY-MM-DD'.
function parseDays(value: unknown): readonly string[] {
  if (!Array.isArray(value) || !value.every(isDate)) {
    throw unexpected();
  }

  return value;
}

// §24.10: the repetitions of each exercise by the day.
function parseWeek(value: unknown): Readonly<Record<string, Readonly<Record<string, number>>>> {
  if (!isRecord(value)) {
    throw unexpected();
  }

  return Object.fromEntries(
    Object.entries(value).map(([day, reps]) => {
      if (!isDate(day) || !isRecord(reps)) {
        throw unexpected();
      }

      return [day, parseCounts(reps)];
    }),
  );
}

function parseCounts(value: Readonly<Record<string, unknown>>): Readonly<Record<string, number>> {
  return Object.fromEntries(
    Object.entries(value).map(([key, count]) => {
      if (!isCount(count)) {
        throw unexpected();
      }

      return [key, count];
    }),
  );
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

// §24.9: the places of the sets of the duel done, by the round.
function parseDuel(value: unknown): Readonly<Record<string, readonly number[]>> {
  if (!isRecord(value)) {
    throw unexpected();
  }

  return Object.fromEntries(
    Object.entries(value).map(([round, places]) => {
      if (!Array.isArray(places) || !places.every(isCount)) {
        throw unexpected();
      }

      return [round, places];
    }),
  );
}

// §24.13: the goals of the player with what the fights have brought them (backend/src/Workout/Application/GoalView.php).
export function parseGoals(body: unknown): TrackedGoal[] {
  if (!Array.isArray(body)) {
    throw unexpected();
  }

  return body.map(parseGoal);
}

function parseGoal(value: unknown): TrackedGoal {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    !Array.isArray(value.exercises) ||
    !isCount(value.target) ||
    typeof value.createdAt !== 'string' ||
    !isCount(value.reps) ||
    !isOptionalText(value.achievedAt)
  ) {
    throw unexpected();
  }

  return {
    id: value.id,
    exercises: value.exercises.map((exercise) => {
      if (!isRecord(exercise) || typeof exercise.id !== 'string' || typeof exercise.name !== 'string') {
        throw unexpected();
      }

      return { id: exercise.id, name: exercise.name };
    }),
    target: value.target,
    createdAt: value.createdAt,
    reps: value.reps,
    achievedAt: value.achievedAt,
  };
}

// §24.14: the daily goals of the player (backend/src/Workout/Application/DailyGoalView.php). The server
// checked every fight of a goal against the schema when it was saved.
export function parseDailyGoals(body: unknown): DailyGoal[] {
  if (!Array.isArray(body)) {
    throw unexpected();
  }

  return body.map(parseDailyGoal);
}

function parseDailyGoal(value: unknown): DailyGoal {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    !isRecord(value.plan) ||
    (value.plan.mode !== 'fight' && value.plan.mode !== 'tally') ||
    !Array.isArray(value.plan.exercises) ||
    !Array.isArray(value.days) ||
    !value.days.every(isWeekday) ||
    typeof value.createdAt !== 'string'
  ) {
    throw unexpected();
  }

  return { id: value.id, plan: value.plan as unknown as ArenaConfig, days: value.days, createdAt: value.createdAt };
}

function isWeekday(value: unknown): value is Weekday {
  return WEEKDAYS.includes(value as Weekday);
}

function parseTally(value: unknown): Tally {
  if (!isRecord(value) || !isCount(value.wins) || !isCount(value.draws) || !isCount(value.losses)) {
    throw unexpected();
  }

  return { wins: value.wins, draws: value.draws, losses: value.losses };
}

function parseUser(value: unknown): CurrentUser {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.createdAt !== 'string' ||
    !isOptionalText(value.nickname) ||
    !isOptionalText(value.name) ||
    !isOptionalText(value.email)
  ) {
    throw unexpected();
  }

  return { id: value.id, createdAt: value.createdAt, nickname: value.nickname, name: value.name, email: value.email };
}

function isOptionalText(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function unexpected(): StorageError {
  return new StorageError('server');
}
