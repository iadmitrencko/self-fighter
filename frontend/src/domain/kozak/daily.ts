import type { ExerciseRef } from '../catalog/exercise';
import type { ArenaConfig } from '../config/types';
import { addDays, localDate } from './calendar';
import { toTheSecond } from './goals';

/**
 * §24.14: a daily goal is a fight the player promises to win on chosen days of the week, in rounds or
 * as a count, put together as any other (§6, §6.6). The player fights it from the goal. On each of its
 * days, the day it is set on too, a fight of the goal won that day wins the day; a day that ends without
 * one is lost, a day without the game as well. Days before the goal do not count. Days go by the
 * calendar of the player (§24.12).
 */

// The days of the week as ISO 8601 numbers them: 1 is Monday and 7 is Sunday.
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const WEEKDAYS: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 7];

export interface DailyGoal {
  readonly id: string;
  // The fight of the goal, named as the catalog named its exercises when the goal was set.
  readonly plan: ArenaConfig;
  // The days of the week it asks for a fight, each once, Monday first.
  readonly days: readonly Weekday[];
  // When the player set it: its days start with the day this falls on. Whole seconds, as the server keeps it.
  readonly createdAt: string;
}

// What a day of the goal came to: won; lost; today, still to win; ahead in the week; or not counted,
// before the day the goal was set.
export type DayOutcome = 'won' | 'lost' | 'due' | 'ahead' | 'off';

export interface GoalDay {
  readonly date: string;
  readonly weekday: Weekday;
  readonly outcome: DayOutcome;
}

export interface DailyTally {
  readonly wins: number;
  readonly losses: number;
}

export interface DailyDraft {
  // The fight put together, or null while it has no exercise.
  readonly plan: ArenaConfig | null;
  readonly days: readonly Weekday[];
}

export type DailyErrorCode = 'daily-exercise-required' | 'daily-days-required';

export type DailyValidation =
  | { readonly ok: true; readonly plan: ArenaConfig; readonly days: readonly Weekday[] }
  | { readonly ok: false; readonly errors: readonly DailyErrorCode[] };

// A goal needs a fight with an exercise and a day of the week at least. A day chosen twice counts once.
export function validateDailyDraft({ plan, days }: DailyDraft): DailyValidation {
  const errors: DailyErrorCode[] = [];

  if (plan === null || plan.exercises.length === 0) {
    errors.push('daily-exercise-required');
  }
  if (days.length === 0) {
    errors.push('daily-days-required');
  }

  return plan === null || errors.length > 0 ? { ok: false, errors } : { ok: true, plan, days: sortedDays(days) };
}

function sortedDays(days: readonly Weekday[]): readonly Weekday[] {
  return WEEKDAYS.filter((day) => days.includes(day));
}

// A goal set now: its days start today.
export function newDailyGoal(id: string, plan: ArenaConfig, days: readonly Weekday[], now: Date): DailyGoal {
  return { id, plan: JSON.parse(JSON.stringify(plan)) as ArenaConfig, days: sortedDays(days), createdAt: toTheSecond(now.toISOString()) };
}

// The day of the week of a date written as 'YYYY-MM-DD'.
export function weekdayOf(date: string): Weekday {
  const day = new Date(`${date}T00:00:00.000Z`).getUTCDay();

  return (day === 0 ? 7 : day) as Weekday;
}

/**
 * What a day came to for the goal, today being `today`, or null on a day the goal does not ask for.
 * `won` are the days a fight of the goal was won (GameRecord.daily).
 */
export function dayOutcome(goal: DailyGoal, won: readonly string[], date: string, today: string, timeZone: string): DayOutcome | null {
  if (!goal.days.includes(weekdayOf(date))) {
    return null;
  }
  const first = localDate(goal.createdAt, timeZone);

  if (date < first) {
    return 'off';
  }
  if (won.includes(date)) {
    return 'won';
  }
  if (date > today) {
    return 'ahead';
  }
  if (date === today) {
    return 'due';
  }

  return 'lost';
}

// The days won and lost since the goal was set. Today counts once it is won.
export function dailyTally(goal: DailyGoal, won: readonly string[], today: string, timeZone: string): DailyTally {
  let wins = 0;
  let losses = 0;

  for (let date = localDate(goal.createdAt, timeZone); date <= today; date = addDays(date, 1)) {
    const outcome = dayOutcome(goal, won, date, today, timeZone);

    wins += outcome === 'won' ? 1 : 0;
    losses += outcome === 'lost' ? 1 : 0;
  }

  return { wins, losses };
}

// The days of the goal in the week of today, Monday first, each with what it came to.
export function goalWeek(goal: DailyGoal, won: readonly string[], today: string, timeZone: string): readonly GoalDay[] {
  const monday = addDays(today, 1 - weekdayOf(today));

  return WEEKDAYS.flatMap((weekday) => {
    const date = addDays(monday, weekday - 1);
    const outcome = dayOutcome(goal, won, date, today, timeZone);

    return outcome === null ? [] : [{ date, weekday, outcome }];
  });
}

// The next day after today the goal asks for a fight.
export function nextGoalDay(goal: DailyGoal, today: string): Weekday | null {
  for (let ahead = 1; ahead <= 7; ahead += 1) {
    const weekday = weekdayOf(addDays(today, ahead));

    if (goal.days.includes(weekday)) {
      return weekday;
    }
  }

  return null;
}

// The order the goals were set in, as the server lists them.
export function oldestDailyFirst(a: DailyGoal, b: DailyGoal): number {
  return compare(a.createdAt, b.createdAt) || compare(a.id, b.id);
}

function compare(a: string, b: string): number {
  return Number(a > b) - Number(a < b);
}

/**
 * The fight of the goal with its exercises by their names in the catalog now, so a renamed exercise of
 * the player shows its new name. One the player has deleted keeps the name it had when the goal was set.
 */
export function dailyPlan(goal: DailyGoal, catalog: readonly ExerciseRef[]): ArenaConfig {
  const named = <TExercise extends ExerciseRef>(exercise: TExercise): TExercise => ({
    ...exercise,
    name: catalog.find(({ id }) => id === exercise.id)?.name ?? exercise.name,
  });

  return goal.plan.mode === 'fight'
    ? { ...goal.plan, exercises: goal.plan.exercises.map(named) }
    : { ...goal.plan, exercises: goal.plan.exercises.map(named) };
}
