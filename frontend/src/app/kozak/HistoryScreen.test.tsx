import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Attempt } from '../../domain/history/attempt';
import { historyTexts } from '../../i18n/uk';
import { createMemoryStorage, type MemoryStorage } from '../../storage/memory';
import { duelAttempt, gameFight, levelAttempt } from '../../storage/testing/attempts';
import { renderKozak } from '../testing/render';

async function storageWith(...attempts: Attempt[]): Promise<MemoryStorage> {
  const storage = createMemoryStorage();

  for (const attempt of attempts) {
    await storage.attempts.save(attempt);
  }

  return storage;
}

function tally() {
  const stats = within(screen.getByRole('region', { name: 'Загальна статистика' }));

  return {
    total: stats.getByText(/^(бій|бої|боїв)$/).closest('p')?.textContent,
    counts: stats.getAllByRole('definition').map((value) => value.textContent),
  };
}

// The card of an attempt in the list, by the name it starts with.
function entry(name: RegExp): HTMLElement {
  return screen.getByRole('link', { name });
}

describe('the history of the game', () => {
  // §24.1: one history of the fights, the levels of the journey and the battles of the duel.
  it('names where every attempt comes from and opens its result', async () => {
    const fight = gameFight('win', '2026-10-29T11:00:00.000Z', '2026-10-29T13:00:00.000Z');
    const level = levelAttempt('forest-ravens/1/2', 'loss', '2026-10-29T12:00:00.000Z', '2026-10-29T17:00:00.000Z');
    const duel = duelAttempt(2, '2026-10-29T13:00:00.000Z', '2026-10-29T19:00:00.000Z', { retreatAt: 1 });
    renderKozak('/history', { storage: await storageWith(fight, level, duel) });

    expect(await screen.findByRole('heading', { level: 1, name: 'Історія' })).toBeTruthy();
    expect(document.title).toBe('Історія — Self-Fighter');
    const items = await screen.findAllByRole('listitem');
    // Numbers keep to one line with what joins them.
    expect(items.map((item) => item.querySelector('.k-entry__details')?.textContent)).toEqual([
      'Фінальна битва · раунд\u00a02 · 1\u00a0з\u00a04 підходів',
      'Похід · Лісові круки · етап\u00a01 · 0\u00a0з\u00a04 підходів',
      'Бій · 2 вправи · раунди\u00a03\u00a0:\u00a00',
    ]);
    expect(items.map((item) => item.querySelector('.k-entry__outcome')?.textContent)).toEqual(['Поразка', 'Поразка', 'Перемога']);
    // A level and a battle of the duel open their own result, a fight the result of a fight.
    expect(items.map((item) => item.querySelector('a')?.getAttribute('href'))).toEqual([
      `/journey/result/${duel.id}`,
      `/journey/result/${level.id}`,
      `/fight/result/${fight.id}`,
    ]);
  });

  it('opens the result of a fight of the game', async () => {
    const fight = gameFight('win', '2026-10-29T11:00:00.000Z', '2026-10-29T13:00:00.000Z');
    const { user } = renderKozak('/history', { storage: await storageWith(fight) });

    await user.click(await screen.findByRole('link', { name: /^Відтискання, Присідання/ }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Бій виграно' })).toBeTruthy();
  });

  // §14.2: the total is always the sum of wins, draws and losses.
  it('counts every attempt in the statistics', async () => {
    const storage = await storageWith(
      gameFight('win', '2026-10-29T10:00:00.000Z', '2026-10-29T12:00:00.000Z'),
      levelAttempt('forest-ravens/1/1', 'loss', '2026-10-29T11:00:00.000Z', '2026-10-29T13:00:00.000Z'),
      gameFight('loss', '2026-10-29T12:00:00.000Z', '2026-10-29T14:00:00.000Z'),
    );
    renderKozak('/history', { storage });

    expect(await screen.findAllByRole('listitem')).toHaveLength(3);
    expect(tally()).toEqual({ total: '3 бої', counts: ['1', '0', '2'] });
    // §6.4: a fight left before its last set loses that set, which draws its round, and the retreat loses the fight.
    const newest = entry(/^Відтискання, Присідання Поразка/);
    expect(within(newest).getByText('Бій · 2 вправи · раунди 2 : 0, 1 нічия')).toBeTruthy();
  });

  // §6.4: a fight may end in a draw, which the history counts and filters.
  it('counts a drawn fight', async () => {
    const storage = await storageWith(
      gameFight('draw', '2026-10-29T10:00:00.000Z', '2026-10-29T12:00:00.000Z'),
      gameFight('win', '2026-10-29T11:00:00.000Z', '2026-10-29T13:00:00.000Z'),
    );
    const { user } = renderKozak('/history', { storage });
    await screen.findAllByRole('listitem');

    expect(tally()).toEqual({ total: '2 бої', counts: ['1', '1', '0'] });
    expect(within(entry(/^Відтискання, Присідання Нічия/)).getByText('Бій · 2 вправи · раунди 1 : 1')).toBeTruthy();
    expect(historyTexts.fightDetails(2, { won: 1, drawn: 2, lost: 0 })).toBe('2 вправи · раунди\u00a01\u00a0:\u00a00, 2\u00a0нічиї');

    await user.click(screen.getByRole('radio', { name: 'Нічиї' }));

    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(1));
    expect(tally()).toEqual({ total: '1 бій', counts: ['0', '1', '0'] });
  });

  // §14.3: filters by fights and the journey, the duel with the King among its battles, and by result.
  it('filters by mode and result together with the statistics', async () => {
    const storage = await storageWith(
      gameFight('loss', '2026-10-29T11:00:00.000Z', '2026-10-29T13:00:00.000Z'),
      gameFight('win', '2026-10-29T12:00:00.000Z', '2026-10-29T15:00:00.000Z'),
      levelAttempt('forest-ravens/1/1', 'win', '2026-10-29T13:00:00.000Z', '2026-10-29T18:00:00.000Z'),
      duelAttempt(2, '2026-10-29T14:00:00.000Z', '2026-10-29T20:00:00.000Z', { retreatAt: 1 }),
    );
    const { user } = renderKozak('/history', { storage });
    const modes = within(await screen.findByRole('group', { name: 'Режим' }));
    await screen.findAllByRole('listitem');

    expect(modes.getAllByRole('radio').map((radio) => radio.closest('label')?.textContent)).toEqual(['Усі', 'Бій', 'Похід']);

    await user.click(modes.getByRole('radio', { name: 'Бій' }));

    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(2));
    expect(tally().total).toBe('2 бої');

    // §24.9: the final battle is a part of the journey, and its battles open their own result.
    await user.click(modes.getByRole('radio', { name: 'Похід' }));

    expect(await screen.findByRole('link', { name: /^Перше випробування Перемога Похід/ })).toBeTruthy();
    const duel = await screen.findByRole('link', { name: /^Важкий удар Поразка Фінальна битва · раунд/ });
    expect(duel.getAttribute('href')).toMatch(/^\/journey\/result\//);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(tally().total).toBe('2 бої');

    await user.click(modes.getByRole('radio', { name: 'Усі' }));
    await user.click(screen.getByRole('radio', { name: 'Поразки' }));

    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(2));
    expect(tally()).toEqual({ total: '2 бої', counts: ['0', '0', '2'] });
  });

  // §14.3, §24.10: the exercises the cossack has done filter the fights, the levels and the duel alike.
  it('filters by an exercise the cossack has done', async () => {
    const storage = await storageWith(
      gameFight('win', '2026-10-29T11:00:00.000Z', '2026-10-29T13:00:00.000Z'),
      levelAttempt('forest-ravens/1/1', 'win', '2026-10-29T13:00:00.000Z', '2026-10-29T18:00:00.000Z'),
      duelAttempt(2, '2026-10-29T14:00:00.000Z', '2026-10-29T20:00:00.000Z', { retreatAt: 1 }),
    );
    const { user } = renderKozak('/history', { storage });
    const exercises = within(await screen.findByRole('group', { name: 'Вправа' }));
    await screen.findAllByRole('listitem');

    // In the order of the catalog, as the statistics of the cossack shows them.
    expect(exercises.getAllByRole('radio').map((radio) => radio.closest('label')?.textContent)).toEqual([
      'Усі',
      'Відтискання',
      'Присідання',
      'Підтягування',
    ]);

    await user.click(exercises.getByRole('radio', { name: 'Присідання' }));

    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(2));
    expect(entry(/^Важкий удар/)).toBeTruthy();
    expect(entry(/^Відтискання, Присідання/)).toBeTruthy();
    expect(tally()).toEqual({ total: '2 бої', counts: ['1', '0', '1'] });

    // The filters go together.
    await user.click(screen.getByRole('radio', { name: 'Похід' }));

    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(1));
    expect(entry(/^Важкий удар/)).toBeTruthy();
  });

  // Before the first set done there is no exercise to filter by.
  it('offers no exercises before any is done', async () => {
    renderKozak('/history');

    expect(await screen.findByRole('group', { name: 'Режим' })).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Вправа' })).toBeNull();
  });

  // §14: back from a result, the history is as the player left it: the same filter, as many attempts
  // shown, and the attempt opened has the focus.
  it('comes back from a result as the player left it', async () => {
    const attempts = Array.from({ length: 23 }, (_, index) => {
      const at = new Date(Date.UTC(2026, 9, 1, index)).toISOString();

      return gameFight(index === 0 ? 'loss' : 'win', at, at);
    });
    const { user } = renderKozak('/history', { storage: await storageWith(...attempts) });
    await screen.findAllByRole('listitem');

    await user.click(screen.getByRole('radio', { name: 'Перемоги' }));
    await waitFor(() => expect(tally().total).toBe('22 бої'));
    await user.click(screen.getByRole('button', { name: 'Показати ще' }));
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(22));
    const opened = screen.getAllByRole('listitem').at(-1)?.querySelector('a');
    const address = opened?.getAttribute('href');
    await user.click(opened ?? document.body);

    expect(await screen.findByRole('heading', { level: 1, name: 'Бій виграно' })).toBeTruthy();
    // The way back says so and keeps the filter in the address of the history.
    const back = screen.getByRole('link', { name: 'Назад до історії' });
    expect(back.getAttribute('href')).toBe('/history?outcome=win');

    await user.click(back);

    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(22));
    expect(screen.getByRole('radio', { name: 'Перемоги' })).toHaveProperty('checked', true);
    await waitFor(() => expect(document.activeElement?.getAttribute('href')).toBe(address));
  });

  // The history opened afresh starts at its top, with no filter.
  it('opens afresh from a result opened elsewhere', async () => {
    const fight = gameFight('win', '2026-10-29T11:00:00.000Z', '2026-10-29T13:00:00.000Z');
    renderKozak(`/fight/result/${fight.id}`, { storage: await storageWith(fight) });

    await screen.findByRole('heading', { level: 1, name: 'Бій виграно' });

    expect(screen.getByRole('link', { name: 'До історії' }).getAttribute('href')).toBe('/history');
    expect(screen.queryByRole('link', { name: 'Назад до історії' })).toBeNull();
  });

  it('leads to the first battle while the history is empty', async () => {
    renderKozak('/history');

    expect(await screen.findByText('Історія ще порожня. Тут з’являться завершені бої.')).toBeTruthy();
    expect(tally()).toEqual({ total: '0 боїв', counts: ['0', '0', '0'] });
    expect(screen.getByRole('link', { name: 'До бою' }).getAttribute('href')).toBe('/fight');
    expect(screen.getByRole('link', { name: 'У похід' }).getAttribute('href')).toBe('/journey');
  });

  it('says so when a filter finds nothing', async () => {
    const { user } = renderKozak('/history', { storage: await storageWith(gameFight('win', '2026-10-29T10:00:00.000Z', '2026-10-29T12:00:00.000Z')) });
    await screen.findAllByRole('listitem');

    await user.click(screen.getByRole('radio', { name: 'Нічиї' }));

    expect(await screen.findByText('За цим фільтром боїв немає.')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'До бою' })).toBeNull();
  });

  it('loads the history page by page', async () => {
    const attempts = Array.from({ length: 22 }, (_, index) => {
      const at = new Date(Date.UTC(2026, 9, 1, index)).toISOString();

      return gameFight('win', at, at);
    });
    const { user } = renderKozak('/history', { storage: await storageWith(...attempts) });

    expect(await screen.findAllByRole('listitem')).toHaveLength(20);

    await user.click(screen.getByRole('button', { name: 'Показати ще' }));

    expect(await screen.findAllByRole('listitem')).toHaveLength(22);
    expect(screen.queryByRole('button', { name: 'Показати ще' })).toBeNull();
  });

  it('explains a failure and tries again', async () => {
    const storage = createMemoryStorage();
    const list = storage.attempts.list.bind(storage.attempts);
    let failures = 1;
    storage.attempts.list = (query) => (failures-- > 0 ? Promise.reject(new Error('offline')) : list(query));
    const { user } = renderKozak('/history', { storage });

    expect(await screen.findByText('Сервер зараз не відповідає. Спробуй ще раз за хвилину.')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }));

    expect(await screen.findByText('Історія ще порожня. Тут з’являться завершені бої.')).toBeTruthy();
  });
});

// §23.1: every player has signed in, so the history opens on any device.
describe('the note of the history', () => {
  it('tells that the history opens on any device', async () => {
    renderKozak('/history');

    expect(await screen.findByText(/^Історія відкривається на будь-якому пристрої/)).toBeTruthy();
    // The data of the player waits in the settings of the game; the sections do not list them.
    expect(screen.getAllByRole('link', { name: 'Налаштування' }).map((link) => link.getAttribute('href'))).toEqual(['/settings']);
  });
});
