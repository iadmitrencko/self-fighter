import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createSession } from '../../domain/engine/session';
import { newDailyGoal } from '../../domain/kozak/daily';
import { fightConfig, pushUps, squats, tallyConfig, testDeps } from '../../domain/testing/fixtures';
import { newId } from '../../storage/ids';
import { createMemoryStorage } from '../../storage/memory';
import { gameFight, gameTally } from '../../storage/testing/attempts';
import { renderKozak } from '../testing/render';

// §24.14: the daily goals. The clock of the tests starts on Friday, October 30, 2026, at 10:00 UTC.

// A storage with a goal of Fridays, set this morning.
async function withGoal() {
  const storage = createMemoryStorage();
  const goal = newDailyGoal(newId(), tallyConfig(), [5], new Date('2026-10-30T08:00:00.000Z'));
  await storage.dailyGoals.save(goal);

  return { storage, goal };
}

// A daily goal as it reads on its tile, line by line.
function dailyTiles(): string[] {
  return [...document.querySelectorAll('.k-daily__goal')].map((tile) =>
    [...tile.querySelectorAll('h3, p')].map(({ textContent }) => (textContent ?? '').trim()).join(' | '),
  );
}

// The days of the goals this week, as a screen reader hears them.
function week(): string[] {
  return [...document.querySelectorAll('.k-daily__day .visually-hidden')].map(({ textContent }) => textContent ?? '');
}

describe('the daily goals', () => {
  // §24.14: the fight starts from the last one of the player, on every day of the week.
  it('sets a goal of a count on the days chosen', async () => {
    const { user, storage } = renderKozak('/goals');

    expect(await screen.findByText('Ще жодної цілі на день. Склади бій і вибери дні тижня, коли його треба вигравати.')).toBeTruthy();
    await user.click(screen.getByRole('link', { name: 'Ціль на день' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Нова ціль на день' })).toBeTruthy();
    expect(document.title).toBe('Нова ціль на день — Self-Fighter');
    const days = within(screen.getByRole('group', { name: 'Дні тижня' }));
    expect(days.getAllByRole('checkbox').map((day) => [day.closest('label')?.textContent, (day as HTMLInputElement).checked])).toEqual([
      ['Пн', true],
      ['Вт', true],
      ['Ср', true],
      ['Чт', true],
      ['Пт', true],
      ['Сб', true],
      ['Нд', true],
    ]);

    await user.click(screen.getByRole('radio', { name: 'Набір кількості' }));
    await user.click(days.getByRole('checkbox', { name: 'субота' }));
    await user.click(days.getByRole('checkbox', { name: 'неділя' }));
    await user.click(screen.getByRole('button', { name: 'Додати ціль' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Цілі' })).toBeTruthy();
    await waitFor(() =>
      expect(dailyTiles()).toEqual([
        'Відтискання і Присідання | Набір кількості · 60 повторень · Пн, Вт, Ср, Чт, Пт | 0 перемог · 0 поразок | Бій заплановано на сьогодні',
      ]),
    );
    expect(await storage.dailyGoals.list()).toMatchObject([
      { plan: { mode: 'tally', exercises: [{ ...pushUps, target: 30 }, { ...squats, target: 30 }] }, days: [1, 2, 3, 4, 5] },
    ]);
    // The fight of the player stays as it was.
    expect(await storage.settings.get()).toEqual({});
  });

  it('asks for an exercise and a day of the week', async () => {
    const { user, storage } = renderKozak('/goals/daily/new');

    await screen.findByRole('heading', { level: 1, name: 'Нова ціль на день' });
    await user.click(screen.getByRole('button', { name: 'Прибрати вправу Відтискання' }));
    await user.click(screen.getByRole('button', { name: 'Прибрати вправу Присідання' }));
    for (const day of ['понеділок', 'вівторок', 'середа', 'четвер', 'п’ятниця', 'субота', 'неділя']) {
      await user.click(screen.getByRole('checkbox', { name: day }));
    }
    await user.click(screen.getByRole('button', { name: 'Додати ціль' }));

    expect(screen.getByRole('alert').textContent).toBe('Додай у бій хоча б одну вправу.Вибери хоча б один день тижня.');
    expect(await storage.dailyGoals.list()).toEqual([]);

    await user.click(screen.getByRole('link', { name: 'Скасувати' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Цілі' })).toBeTruthy();
  });

  /**
   * A goal of Mondays, Wednesdays and Fridays set on Sunday: Monday lost, Wednesday won by a fight of
   * the goal, and today, Friday, its fight waits.
   */
  it('shows the days won and lost and leads to the fight of today', async () => {
    const storage = createMemoryStorage();
    const goal = newDailyGoal(newId(), tallyConfig(), [5, 1, 3], new Date('2026-10-25T08:00:00.000Z'));
    await storage.dailyGoals.save(goal);
    await storage.attempts.save(gameTally('win', '2026-10-28T09:00:00.000Z', '2026-10-28T11:00:00.000Z', goal.id));
    renderKozak('/goals', { storage });

    await waitFor(() =>
      expect(dailyTiles()).toEqual([
        'Відтискання і Присідання | Набір кількості · 70 повторень · Пн, Ср, Пт | 1 перемога · 1 поразка | Бій заплановано на сьогодні',
      ]),
    );
    expect(week()).toEqual(['понеділок: програно', 'середа: виграно', 'п’ятниця: сьогодні, ще можна виграти']);
    expect(screen.getByRole('button', { name: 'До бою −1 енергія' })).toHaveProperty('disabled', false);
  });

  // §24.14: «До бою» of the goal starts its fight at once, as the goal set it, with no briefing first,
  // and leaves the fight of the player as it was; won, the fight wins the day.
  it('fights the goal straight from its tile and wins the day', async () => {
    const { storage, goal } = await withGoal();
    const { user, analytics } = renderKozak('/goals', { storage });

    await user.click(await screen.findByRole('button', { name: /^До бою/ }));

    const dialog = within(await screen.findByRole('dialog', { name: 'Бій' }));
    expect(storage.gameSessions.fight.load()).toMatchObject({ mode: 'tally', config: tallyConfig(), dailyGoal: goal.id });
    // The fight took a unit of the energy of fights.
    expect(storage.gameSessions.fight.load()?.game?.pool).toBe('fight');

    for (let set = 0; set < 7; set += 1) {
      await user.click(dialog.getByRole('button', { name: 'Підхід виконано' }));
    }
    await user.click(await dialog.findByRole('button', { name: 'Завершити бій' }));

    expect(await screen.findByText('Ціль на день виконано.')).toBeTruthy();
    expect(await storage.settings.get()).toEqual({});
    expect(analytics.events).toEqual([
      { name: 'workout_started', mode: 'tally' },
      { name: 'workout_completed', mode: 'tally', outcome: 'win' },
    ]);
    // «Повторити» brings the fight of the goal back on its briefing.
    expect(screen.getByRole('link', { name: 'Повторити' }).getAttribute('href')).toBe(`/fight?goal=${goal.id}`);

    // The cossack sees the day won.
    await user.click(screen.getByRole('link', { name: 'Козак' }));
    const card = within(await screen.findByRole('region', { name: 'Цілі на день' }));
    expect(card.getByText('Сьогодні виконано')).toBeTruthy();
    expect(card.queryByRole('button', { name: /^До бою/ })).toBeNull();
  });

  it('starts the fight from the card under the cossack as well', async () => {
    const { storage, goal } = await withGoal();
    const { user } = renderKozak('/', { storage });

    const card = within(await screen.findByRole('region', { name: 'Цілі на день' }));
    await user.click(card.getByRole('button', { name: /^До бою/ }));

    expect(await screen.findByRole('dialog', { name: 'Бій' })).toBeTruthy();
    expect(storage.gameSessions.fight.load()).toMatchObject({ mode: 'tally', dailyGoal: goal.id });
  });

  // §24.4: without energy the fight of the goal waits, as on the briefing.
  it('waits for the energy to come back', async () => {
    const { storage } = await withGoal();
    for (let fight = 0; fight < 10; fight += 1) {
      const fullAt = new Date(Date.parse('2026-10-30T11:00:00.000Z') + fight * 2 * 3_600_000).toISOString();
      await storage.attempts.save(gameFight('loss', `2026-10-30T09:0${fight}:00.000Z`, fullAt));
    }
    renderKozak('/goals', { storage });

    expect(await screen.findByRole('button', { name: 'Енергія боїв вичерпалася' })).toHaveProperty('disabled', true);
    expect(screen.getByText('Енергії немає. Наступна одиниця через 1 год.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^До бою/ })).toBeNull();
  });

  // §12.4: a fight of the goal left in the middle comes back, and no second one starts.
  it('brings back the fight of the goal in progress', async () => {
    const { storage, goal } = await withGoal();
    const session = { ...createSession(tallyConfig(), testDeps()), dailyGoal: goal.id };
    storage.gameSessions.fight.save(session);
    renderKozak('/goals', { storage });

    expect((await screen.findByRole('link', { name: 'Продовжити бій' })).getAttribute('href')).toBe('/fight/battle');
    expect(screen.queryByRole('button', { name: /^До бою/ })).toBeNull();
    expect(storage.gameSessions.fight.load()).toEqual(session);
  });

  it('starts no second fight while another one waits', async () => {
    const { storage } = await withGoal();
    const first = createSession(fightConfig(), testDeps());
    storage.gameSessions.fight.save(first);
    const { user, analytics } = renderKozak('/goals', { storage });

    await user.click(await screen.findByRole('button', { name: /^До бою/ }));

    const alert = within(screen.getByRole('alert'));
    expect(alert.getByText('У тебе є незавершений бій. Продовж його або відступи, а тоді починай новий.')).toBeTruthy();
    expect(alert.getByRole('link', { name: 'Продовжити бій' }).getAttribute('href')).toBe('/fight/battle');
    expect(storage.gameSessions.fight.load()).toEqual(first);
    expect(analytics.events).toEqual([]);
  });

  // §24.14: «Повторити» on the result of a fight of the goal leads to its briefing: the goal as it was
  // set, with no way to the editor.
  it('lays the fight of the goal out on its briefing', async () => {
    const { storage, goal } = await withGoal();
    const { user } = renderKozak(`/fight?goal=${goal.id}`, { storage });

    expect(await screen.findByText('Ціль на день · Пт')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'План бою' })).getByRole('listitem').textContent).toBe('НабратиВідтискання 30Присідання 40');
    expect(screen.queryByRole('link', { name: 'Змінити бій' })).toBeNull();
    await user.click(screen.getByRole('button', { name: /^До бою/ }));

    expect(await screen.findByRole('dialog', { name: 'Бій' })).toBeTruthy();
    expect(storage.gameSessions.fight.load()).toMatchObject({ mode: 'tally', config: tallyConfig(), dailyGoal: goal.id });
    expect(await storage.settings.get()).toEqual({});
  });

  it('leaves the fight of the player when the goal is gone', async () => {
    renderKozak(`/fight?goal=${newId()}`);

    expect(await screen.findByText('Такої цілі на день уже немає, тож тут твій звичайний бій.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Змінити бій' })).toBeTruthy();
  });

  it('removes a goal once the player confirms it', async () => {
    const { storage } = await withGoal();
    const { user } = renderKozak('/goals', { storage });

    await user.click(await screen.findByRole('button', { name: 'Видалити ціль на день: Відтискання і Присідання, Пт' }));
    const confirm = within(screen.getByRole('dialog', { name: 'Видалити ціль на день?' }));
    expect(confirm.getByText('Зіграні бої залишаться в історії.')).toBeTruthy();
    await user.click(confirm.getByRole('button', { name: 'Видалити' }));

    await waitFor(() => expect(dailyTiles()).toEqual([]));
    expect(screen.getByText(/^Ще жодної цілі на день/)).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Цілі' }));
    expect(await storage.dailyGoals.list()).toEqual([]);
  });

  // §24.14: the cossack shows the daily goals with what today asks of each; without one, no card.
  it('leave no card under a cossack without them', async () => {
    renderKozak('/');

    await screen.findByRole('region', { name: 'Цілі' });
    expect(screen.queryByRole('region', { name: 'Цілі на день' })).toBeNull();
  });

  it('stand under the cossack', async () => {
    const storage = createMemoryStorage();
    await storage.dailyGoals.save(newDailyGoal(newId(), tallyConfig(), [1, 5], new Date('2026-10-30T08:00:00.000Z')));
    await storage.dailyGoals.save(newDailyGoal(newId(), tallyConfig({ exercises: [{ ...squats, target: 50 }] }), [6], new Date('2026-10-30T09:00:00.000Z')));
    renderKozak('/', { storage });

    await screen.findByRole('region', { name: 'Цілі на день' });
    expect(dailyTiles()).toEqual([
      'Відтискання і Присідання | Набір кількості · 70 повторень · Пн, Пт | Бій заплановано на сьогодні',
      'Присідання | Набір кількості · 50 повторень · Сб | Наступний бій у суботу',
    ]);
  });
});
