import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Ajv from 'ajv';
import { describe, expect, it } from 'vitest';
import { fightConfig, pushUps, squats, tallyConfig } from '../testing/fixtures';
import {
  dailyPlan,
  dailyTally,
  dayOutcome,
  goalWeek,
  newDailyGoal,
  nextGoalDay,
  oldestDailyFirst,
  validateDailyDraft,
  weekdayOf,
  WEEKDAYS,
  type DailyGoal,
} from './daily';

// §24.14: the server checks every daily goal against backend/schema/daily-goal.schema.json, whose
// fight is that of the attempts. Vitest runs in frontend/, and Docker Compose mounts the schema next to it.
const read = (file: string) => JSON.parse(readFileSync(resolve(`../backend/schema/${file}`), 'utf8')) as object;
const ajv = new Ajv({ allErrors: true, allowUnionTypes: true });
ajv.addSchema(read('attempt.schema.json'), 'attempt.json');
ajv.addSchema(read('daily-goal.schema.json'), 'daily-goal.json');

function check(goal: unknown): string | null {
  const validate = ajv.getSchema('daily-goal.json');

  if (validate === undefined) {
    throw new Error('The schema of daily goals did not load');
  }

  return validate(JSON.parse(JSON.stringify(goal))) ? null : ajv.errorsText(validate.errors);
}

// What the browser sends the server: the goal without its id, which is its address.
function payload({ plan, days, createdAt }: DailyGoal) {
  return { plan, days, createdAt };
}

// Monday, October 26, 2026, in the morning: a goal of Mondays, Wednesdays and Fridays.
const MONDAY = new Date('2026-10-26T08:00:00.000Z');
const goal = newDailyGoal('goal', tallyConfig(), [5, 1, 3], MONDAY);

describe('a daily goal', () => {
  it('keeps its fight, its days in order and the moment it was set to the second', () => {
    expect(newDailyGoal('goal', fightConfig(), [7, 1, 1], new Date('2026-10-26T08:00:00.700Z'))).toEqual({
      id: 'goal',
      plan: fightConfig(),
      days: [1, 7],
      createdAt: '2026-10-26T08:00:00.000Z',
    });
    expect(goal.days).toEqual([1, 3, 5]);
  });

  it('asks for a fight with an exercise and a day of the week', () => {
    expect(validateDailyDraft({ plan: tallyConfig(), days: [3, 1] })).toEqual({ ok: true, plan: tallyConfig(), days: [1, 3] });
    expect(validateDailyDraft({ plan: null, days: [] })).toEqual({
      ok: false,
      errors: ['daily-exercise-required', 'daily-days-required'],
    });
    expect(validateDailyDraft({ plan: tallyConfig({ exercises: [] }), days: [1] })).toEqual({ ok: false, errors: ['daily-exercise-required'] });
  });

  it('knows the days of the week, Monday first', () => {
    expect(['2026-10-26', '2026-10-30', '2026-11-01'].map(weekdayOf)).toEqual([1, 5, 7]);
  });

  /**
   * §24.14: a day of the goal is won by a fight of the goal won that day and lost once it ends without
   * one, the day the goal was set too. Days before it do not count, and a day ahead waits. A day the
   * goal does not ask for is none of its days.
   */
  it('wins and loses its days', () => {
    const outcome = (date: string, won: readonly string[] = []) => dayOutcome(goal, won, date, '2026-11-02', 'UTC');

    expect(outcome('2026-10-26')).toBe('lost');
    expect(outcome('2026-10-26', ['2026-10-26'])).toBe('won');
    expect(outcome('2026-10-27')).toBeNull();
    expect(outcome('2026-10-28')).toBe('lost');
    expect(outcome('2026-10-30', ['2026-10-30'])).toBe('won');
    expect(outcome('2026-11-02')).toBe('due');
    expect(outcome('2026-11-02', ['2026-11-02'])).toBe('won');
    expect(outcome('2026-11-04')).toBe('ahead');
    expect(outcome('2026-10-19')).toBe('off');
  });

  // §24.12: the day the goal was set is a day of the calendar of the player.
  it('starts on the day of the player', () => {
    const late = newDailyGoal('late', tallyConfig(), [1, 2], new Date('2026-10-26T22:30:00.000Z'));

    // Monday by UTC, already Tuesday in Kyiv: Monday is a day of the goal in UTC only.
    expect(dayOutcome(late, [], '2026-10-26', '2026-10-28', 'UTC')).toBe('lost');
    expect(dayOutcome(late, [], '2026-10-26', '2026-10-28', 'Europe/Kyiv')).toBe('off');
    expect(dayOutcome(late, [], '2026-10-27', '2026-10-28', 'Europe/Kyiv')).toBe('lost');
  });

  it('counts the days won and lost so far', () => {
    // Monday, the day the goal was set, and Wednesday lost, Friday and the next Monday won, and the next
    // Wednesday still to win.
    expect(dailyTally(goal, ['2026-10-30', '2026-11-02'], '2026-11-04', 'UTC')).toEqual({ wins: 2, losses: 2 });
    expect(dailyTally(goal, [], '2026-10-26', 'UTC')).toEqual({ wins: 0, losses: 0 });
  });

  it('shows its days of the week of today', () => {
    expect(goalWeek(goal, ['2026-10-30'], '2026-11-04', 'UTC')).toEqual([
      { date: '2026-11-02', weekday: 1, outcome: 'lost' },
      { date: '2026-11-04', weekday: 3, outcome: 'due' },
      { date: '2026-11-06', weekday: 5, outcome: 'ahead' },
    ]);
  });

  it('tells the next day of a fight', () => {
    expect(nextGoalDay(goal, '2026-10-30')).toBe(1);
    expect(nextGoalDay(goal, '2026-10-26')).toBe(3);
    expect(nextGoalDay(newDailyGoal('sundays', tallyConfig(), [7], MONDAY), '2026-11-01')).toBe(7);
    // A goal asks for one day at least, yet a goal without days has no next one either.
    expect(nextGoalDay({ ...goal, days: [] }, '2026-10-30')).toBeNull();
  });

  // The exercises of the player keep the names the catalog gives them now.
  it('names its exercises as the catalog does now', () => {
    const renamed = { id: pushUps.id, name: 'Відтискання на кулаках' };

    expect(dailyPlan(goal, [renamed])).toEqual(tallyConfig({ exercises: [{ ...renamed, target: 30 }, { ...squats, target: 40 }] }));

    // A fight in rounds keeps its rounds.
    const rounds = fightConfig();

    expect(dailyPlan(newDailyGoal('rounds', rounds, [1], MONDAY), [renamed])).toEqual({
      ...rounds,
      exercises: rounds.exercises.map((exercise) => (exercise.id === renamed.id ? { ...exercise, name: renamed.name } : exercise)),
    });
  });

  it('lists the goals in the order they were set', () => {
    const later = newDailyGoal('a', tallyConfig(), [1], new Date('2026-10-27T08:00:00.000Z'));

    expect([later, goal].sort(oldestDailyFirst)).toEqual([goal, later]);

    // Goals set in the same moment go by their ids, as the server lists them.
    const twin = newDailyGoal('a-twin', tallyConfig(), [1], new Date(goal.createdAt));

    expect([goal, twin].sort(oldestDailyFirst)).toEqual([twin, goal]);
  });

  // §24.14: the server takes every daily goal the browser makes.
  it.each([
    ['a count', tallyConfig(), WEEKDAYS],
    ['rounds', fightConfig(), [6]],
  ] as const)('passes the schema with a fight of %s', (_, plan, days) => {
    expect(check(payload(newDailyGoal('id', plan, days, MONDAY)))).toBeNull();
  });

  it.each([
    ['no day', { days: [] }],
    ['a day twice', { days: [1, 1] }],
    ['a day beyond the week', { days: [8] }],
    ['a fight without exercises', { plan: { mode: 'tally', exercises: [] } }],
    ['a count of none', { plan: tallyConfig({ exercises: [{ ...pushUps, target: 0 }] }) }],
    ['a level of the journey', { plan: { mode: 'campaign', level: 'forest-ravens/1/1', exercise: pushUps, sets: [1] } }],
    ['a time with an offset', { createdAt: '2026-10-26T08:00:00.000+02:00' }],
    ['an unknown field', { name: 'Ранок' }],
  ])('refuses %s', (_, change) => {
    expect(check({ ...payload(goal), ...change })).not.toBeNull();
  });
});
