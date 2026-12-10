import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { newGoal } from '../../domain/kozak/goals';
import { pushUps, squats } from '../../domain/testing/fixtures';
import { StorageError } from '../../storage/errors';
import { newId } from '../../storage/ids';
import { createMemoryStorage } from '../../storage/memory';
import { gameFight } from '../../storage/testing/attempts';
import { renderKozak } from '../testing/render';

// §24.13: the card of the goals on the screen of the cossack.
async function goalsCard() {
  return within(await screen.findByRole('region', { name: 'Цілі' }));
}

// A goal as it reads on its tile, line by line: the exercises and the repetitions done of the
// target. Thousands keep a space of their own.
function goalTiles(): string[] {
  return within(screen.getByRole('region', { name: 'Цілі' }))
    .queryAllByRole('listitem')
    .map((tile) => [...tile.querySelectorAll('h3, p')].map(({ textContent }) => (textContent ?? '').trim()).join(' | '));
}

// A goal of push-ups reached by two fights of 32, and one of squats they took to 100 of 1 000.
async function oneReached() {
  const storage = createMemoryStorage();
  await storage.goals.save(newGoal(newId(), [pushUps], 50, new Date('2026-10-30T09:00:00.000Z')));
  await storage.goals.save(newGoal(newId(), [squats], 1000, new Date('2026-10-30T09:10:00.000Z')));
  // Push-ups 10, 12 and 10 and squats 15, 15 and 20 in each fight.
  await storage.attempts.save(gameFight('win', '2026-10-30T09:30:00.000Z', '2026-10-30T11:30:00.000Z'));
  await storage.attempts.save(gameFight('win', '2026-10-30T09:45:00.000Z', '2026-10-30T11:45:00.000Z'));

  return storage;
}

describe('the goals of the cossack', () => {
  // The section of the goals sets them: the card leads there.
  it('lead to the section of the goals before the first one', async () => {
    const { user } = renderKozak('/');
    const card = await goalsCard();

    const link = await card.findByRole('link', { name: 'Постав собі ціль' });
    expect(link.closest('p')?.textContent).toBe('Постав собі ціль, наприклад 1\u00a0000 відтискань, і кожен бій наближатиме її.');
    expect(card.queryByRole('button', { name: 'Додати ціль' })).toBeNull();

    await user.click(link);

    expect(await screen.findByRole('heading', { level: 1, name: 'Цілі' })).toBeTruthy();
  });

  // §24.13: the screen of the cossack keeps the goals in progress, with their numbers only; the
  // section, which the sections of the game lead to, keeps them all.
  it('show the goals in progress only', async () => {
    renderKozak('/', { storage: await oneReached() });
    const card = await goalsCard();

    await waitFor(() => expect(goalTiles()).toEqual(['Присідання | 100 з 1\u00a0000 повторень']));
    expect(card.getByRole('heading', { level: 3, name: 'Присідання' })).toBeTruthy();
    // Both numbers look alike, as the numbers of the statistics.
    expect([...card.getByRole('listitem').querySelectorAll('.k-goal__num')].map(({ textContent }) => textContent)).toEqual(['100', '1\u00a0000']);
    expect(card.getByRole('progressbar', { name: 'Поступ до цілі: Присідання' }).getAttribute('aria-valuenow')).toBe('100');
    expect(card.queryByRole('button', { name: /^Видалити ціль/ })).toBeNull();
    expect(card.queryAllByRole('link')).toEqual([]);
  });

  it('say when every goal is reached', async () => {
    const storage = createMemoryStorage();
    await storage.goals.save(newGoal(newId(), [pushUps], 20, new Date('2026-10-30T09:00:00.000Z')));
    await storage.attempts.save(gameFight('win', '2026-10-30T09:30:00.000Z', '2026-10-30T11:30:00.000Z'));
    renderKozak('/', { storage });
    const card = await goalsCard();

    const link = await card.findByRole('link', { name: 'Постав нову' });
    expect(link.closest('p')?.textContent).toBe('Усі цілі досягнуто. Постав нову, і кожен бій наближатиме її.');
    expect(goalTiles()).toEqual([]);
  });

  it('say when the goals do not load and try again', async () => {
    const memory = createMemoryStorage();
    let fails = true;
    const storage = {
      ...memory,
      goals: { ...memory.goals, list: () => (fails ? Promise.reject(new StorageError('offline')) : memory.goals.list()) },
    };
    const { user } = renderKozak('/', { storage });
    const card = await goalsCard();

    expect((await card.findByRole('alert')).textContent).toMatch(/Немає зв'язку із сервером/);

    fails = false;
    await user.click(card.getByRole('button', { name: 'Спробувати ще раз' }));

    expect(await card.findByRole('link', { name: 'Постав собі ціль' })).toBeTruthy();
  });
});
