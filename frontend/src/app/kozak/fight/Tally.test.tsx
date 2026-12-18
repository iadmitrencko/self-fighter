import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { TallyConfig } from '../../../domain/config/types';
import { createSession } from '../../../domain/engine/session';
import { completeSet, enterBattle } from '../../../domain/kozak/battle';
import { newDailyGoal } from '../../../domain/kozak/daily';
import { fightConfig, pullUps, pushUps, squats, tallyConfig, testDeps } from '../../../domain/testing/fixtures';
import { newId } from '../../../storage/ids';
import { createMemoryStorage } from '../../../storage/memory';
import { gameTally } from '../../../storage/testing/attempts';
import { renderKozak } from '../../testing/render';

// §6.6: the fights of «набір кількості», from the editor to the history.

function target(exercise: string): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>('spinbutton', { name: `${exercise}: скільки набрати` });
}

function totals(): string | null | undefined {
  return document.querySelector('.k-editor__totals')?.textContent;
}

// A fight of «набір кількості» that has taken its energy and waits for its first set.
function started(config: TallyConfig = tallyConfig(), dailyGoal?: string) {
  const storage = createMemoryStorage();
  const created = createSession(config, testDeps());
  const session = enterBattle(dailyGoal === undefined ? created : { ...created, dailyGoal }, 'fight', null);

  if (session === null) {
    throw new Error('A full pool refuses no fight');
  }
  storage.gameSessions.fight.save(session);

  return storage;
}

async function battle() {
  const dialog = await screen.findByRole('dialog', { name: 'Бій' });

  return {
    dialog: within(dialog),
    set: () => dialog.querySelector('.k-battle__set')?.textContent,
    reps: () => dialog.querySelector<HTMLInputElement>('input.k-battle__reps')?.value,
    note: () => dialog.querySelector('.k-battle__plan')?.textContent,
    done: () => dialog.querySelector('.k-battle__count b')?.textContent,
    picked: () => dialog.querySelector<HTMLInputElement>('.k-battle__option-input:checked')?.closest('label')?.textContent,
  };
}

describe('the editor of a fight of «набір кількості»', () => {
  // §6.6: the count starts from the grid of the player: all the repetitions of each exercise.
  it('turns the fight into a count and back', async () => {
    const { user, storage } = renderKozak('/fight/edit');
    await screen.findByRole('heading', { level: 1, name: 'Склади бій' });
    const kind = within(screen.getByRole('group', { name: 'Вид бою' }));

    expect(kind.getByRole('radio', { name: 'Раунди' })).toHaveProperty('checked', true);
    await user.click(kind.getByRole('radio', { name: 'Набір кількості' }));

    expect(screen.queryByRole('region', { name: 'Сітка бою' })).toBeNull();
    expect([target('Відтискання').value, target('Присідання').value]).toEqual(['30', '30']);
    expect(totals()).toBe('2 вправи · 60 повторів');
    expect(screen.getByText('Вправи й скільки повторень набрати в кожній: підходами, скільки їх знадобиться.')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Більше: Відтискання' }));
    await user.clear(target('Присідання'));
    await user.type(target('Присідання'), '45');
    await user.tab();
    await user.click(screen.getByRole('button', { name: 'Додати вправу' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Додати вправу' })).getByRole('button', { name: 'Підтягування' }));
    await user.click(screen.getByRole('button', { name: 'Прибрати вправу Відтискання' }));

    expect([target('Присідання').value, target('Підтягування').value]).toEqual(['45', '30']);
    expect(totals()).toBe('2 вправи · 75 повторів');

    // The grid waits as the player left it.
    await user.click(kind.getByRole('radio', { name: 'Раунди' }));
    expect(screen.getByRole('region', { name: 'Сітка бою' })).toBeTruthy();
    expect(totals()).toBe('2 вправи · 3 раунди · 60 повторів');
    await user.click(kind.getByRole('radio', { name: 'Набір кількості' }));

    await user.click(screen.getByRole('link', { name: 'Готово' }));

    expect(await screen.findByText('Набери кожну кількість — підходами, скільки їх знадобиться. Відступиш — програєш.')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'План бою' })).getByRole('listitem').textContent).toBe(
      'НабратиПрисідання 45Підтягування 30',
    );
    await waitFor(async () =>
      expect(await storage.settings.get()).toEqual({
        tally: { mode: 'tally', exercises: [{ ...squats, target: 45 }, { ...pullUps, target: 30 }] },
        chosen: 'tally',
      }),
    );
  });

  // §6.2: the next time the editor opens the kind chosen last, with the last fight of each kind.
  it('opens the kind chosen last', async () => {
    const storage = createMemoryStorage();
    await storage.settings.save(fightConfig());
    await storage.settings.save(tallyConfig());
    const { user } = renderKozak('/fight/edit', { storage });

    expect(await screen.findByRole('radio', { name: 'Набір кількості' })).toHaveProperty('checked', true);
    expect([target('Відтискання').value, target('Присідання').value]).toEqual(['30', '40']);

    await user.click(screen.getByRole('radio', { name: 'Раунди' }));
    expect(totals()).toBe('2 вправи · 3 раунди · 82 повтори');
  });
});

describe('the briefing of a fight of «набір кількості»', () => {
  it('starts the count for a unit of energy', async () => {
    const storage = createMemoryStorage();
    await storage.settings.save(tallyConfig());
    const { user, analytics } = renderKozak('/fight', { storage });

    const card = within(await screen.findByRole('region', { name: 'План бою' }));
    expect(document.querySelector('.k-plan__head')?.textContent).toBe('Набір кількості · 2 вправи · 70 повторень');
    expect(card.getByRole('listitem').textContent).toBe('НабратиВідтискання 30Присідання 40');

    await user.click(screen.getByRole('button', { name: /^До бою/ }));

    expect(await screen.findByRole('dialog', { name: 'Бій' })).toBeTruthy();
    expect(storage.gameSessions.fight.load()).toMatchObject({ mode: 'tally', config: tallyConfig(), stages: [] });
    expect(analytics.events).toEqual([{ name: 'workout_started', mode: 'tally' }]);
  });

  // A fight in progress waits for the player, with what is done of its counts.
  it('offers the fight in progress back', async () => {
    const storage = started();
    const session = storage.gameSessions.fight.load();

    if (session !== null) {
      storage.gameSessions.fight.save(completeSet(session, 12));
    }
    renderKozak('/fight', { storage });

    expect(await screen.findByText('Набрано 12 з 70 повторень')).toBeTruthy();
  });
});

describe('a fight of «набір кількості»', () => {
  // §6.6: the sets go round the exercises, each as many as the last one of its exercise, until every count is reached.
  it('goes set by set until every count is reached', async () => {
    const storage = started(tallyConfig({ exercises: [{ ...pushUps, target: 25 }, { ...squats, target: 12 }] }));
    const { user, analytics } = renderKozak('/fight/battle', { storage });
    const view = await battle();

    expect(view.dialog.getByText('Набір кількості · 2 вправи')).toBeTruthy();
    expect([view.set(), view.picked(), view.reps(), view.note(), view.done()]).toEqual([
      '1',
      'Відтискання 0 з 25',
      '10',
      'Лишилося 25',
      '0 з 37',
    ]);

    await user.click(view.dialog.getByRole('button', { name: 'Більше повторів' }));
    await user.click(view.dialog.getByRole('button', { name: 'Підхід виконано' }));

    // Squats take their turn, ten at first but no more than their count.
    expect([view.set(), view.picked(), view.reps(), view.note(), view.done()]).toEqual([
      '2',
      'Присідання 0 з 12',
      '10',
      'Лишилося 12',
      '11 з 37',
    ]);

    // The player takes push-ups again: their last set comes back.
    await user.click(view.dialog.getByRole('radio', { name: /^Відтискання/ }));
    expect([view.picked(), view.reps()]).toEqual(['Відтискання 11 з 25', '11']);
    await user.clear(view.dialog.getByRole('spinbutton', { name: 'Відтискання: зроблено повторів' }));
    await user.type(view.dialog.getByRole('spinbutton', { name: 'Відтискання: зроблено повторів' }), '20');
    expect(view.note()).toBe('Цим підходом кількість набрано');
    await user.click(view.dialog.getByRole('button', { name: 'Підхід виконано' }));

    // Push-ups are reached and take no more sets.
    expect(view.dialog.getByRole('radio', { name: /^Відтискання/ })).toHaveProperty('disabled', true);
    expect([view.picked(), view.reps()]).toEqual(['Присідання 0 з 12', '10']);
    await user.click(view.dialog.getByRole('button', { name: 'Підхід виконано' }));
    expect([view.picked(), view.reps(), view.note()]).toEqual(['Присідання 10 з 12', '2', 'Цим підходом кількість набрано']);
    await user.click(view.dialog.getByRole('button', { name: 'Підхід виконано' }));

    expect(await view.dialog.findByText('Кількість набрано')).toBeTruthy();
    expect(view.dialog.getByText('43 з 37 повторень')).toBeTruthy();
    await user.click(view.dialog.getByRole('button', { name: 'Завершити бій' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Бій виграно' })).toBeTruthy();
    expect(screen.getByText('Кожну кількість набрано.')).toBeTruthy();
    const sets = within(screen.getByRole('region', { name: 'Підходи кожної вправи' }));
    expect(sets.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '01Відтискання31 з 25Підходів: 11 · 20',
      '02Присідання12 з 12Підходів: 10 · 2',
    ]);
    expect((await storage.attempts.game('UTC')).fights).toEqual({ wins: 1, draws: 0, losses: 0 });
    expect(analytics.events).toEqual([{ name: 'workout_completed', mode: 'tally', outcome: 'win' }]);
  });

  // A set takes one repetition at least.
  it('keeps a set of one repetition at least', async () => {
    const storage = started(tallyConfig({ exercises: [{ ...pushUps, target: 1 }] }));
    const { user } = renderKozak('/fight/battle', { storage });
    const view = await battle();

    expect(view.reps()).toBe('1');
    expect(view.dialog.getByRole('button', { name: 'Менше повторів' })).toHaveProperty('disabled', true);
    // One exercise needs no choice.
    expect(view.dialog.queryByRole('radio')).toBeNull();
    await user.click(view.dialog.getByRole('button', { name: 'Підхід виконано' }));

    expect(await view.dialog.findByText('Кількість набрано')).toBeTruthy();
  });

  // §6.6: a retreat loses the fight, however much is done.
  it('is lost by a retreat', async () => {
    const storage = started();
    const { user } = renderKozak('/fight/battle', { storage });
    const view = await battle();

    await user.click(view.dialog.getByRole('button', { name: 'Підхід виконано' }));
    await user.click(view.dialog.getByRole('button', { name: 'Завершити' }));
    const confirm = within(screen.getByRole('dialog', { name: 'Відступити з бою?' }));
    expect(confirm.getByText('Кількість не буде набрано, а витрачена енергія не повернеться. У рахунку козака це поразка.')).toBeTruthy();
    await user.click(confirm.getByRole('button', { name: 'Відступити' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Бій програно' })).toBeTruthy();
    expect(screen.getByText('Бій покинуто посередині, тож це поразка. Енергія відновиться, і можна спробувати знову.')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Підходи кожної вправи' })).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '01Відтискання10 з 30Підходів: 10',
      '02Присідання0 з 40Підходів: Жодного підходу',
    ]);
  });
});

describe('the result of a fight of «набір кількості»', () => {
  // §13.4: «Повторити» opens the same count in the editor.
  it('repeats the count in the editor', async () => {
    const storage = createMemoryStorage();
    const attempt = gameTally('win', '2026-10-30T09:00:00.000Z', '2026-10-30T11:00:00.000Z');
    await storage.attempts.save(attempt);
    const { user } = renderKozak(`/fight/result/${attempt.id}`, { storage });

    expect(await screen.findByRole('heading', { level: 1, name: 'Бій виграно' })).toBeTruthy();
    expect([...document.querySelectorAll('.k-tile')].map((tile) => tile.textContent)).toEqual([
      'Підходів7',
      'Повторень70 з 70',
      'Слава+1',
    ]);
    await user.click(screen.getByRole('link', { name: 'Повторити' }));

    expect(await screen.findByRole('radio', { name: 'Набір кількості' })).toHaveProperty('checked', true);
    expect([target('Відтискання').value, target('Присідання').value]).toEqual(['30', '40']);
  });

  // §24.14: a fight of a daily goal says what it did for the day, and goes back to the goal.
  it('tells the day of a daily goal', async () => {
    const storage = createMemoryStorage();
    const goal = newDailyGoal(newId(), tallyConfig(), [5], new Date('2026-10-30T08:00:00.000Z'));
    await storage.dailyGoals.save(goal);
    const attempt = gameTally('win', '2026-10-30T09:00:00.000Z', '2026-10-30T11:00:00.000Z', goal.id);
    await storage.attempts.save(attempt);
    renderKozak(`/fight/result/${attempt.id}`, { storage });

    expect(await screen.findByText('Ціль на день виконано: день виграно.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Повторити' }).getAttribute('href')).toBe(`/fight?goal=${goal.id}`);
  });
});

describe('the history of fights of «набір кількості»', () => {
  it('names the kind and the repetitions of the counts', async () => {
    const storage = createMemoryStorage();
    await storage.attempts.save(gameTally('win', '2026-10-30T09:00:00.000Z', '2026-10-30T11:00:00.000Z', newId()));
    renderKozak('/history', { storage });

    expect((await screen.findByText(/^Набір кількості/)).textContent).toBe(
      'Набір кількості, ціль на день · 2 вправи · 70 з 70 повторень',
    );
  });
});
