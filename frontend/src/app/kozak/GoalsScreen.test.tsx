import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { newGoal } from '../../domain/kozak/goals';
import { pushUps, squats } from '../../domain/testing/fixtures';
import { StorageError } from '../../storage/errors';
import { newId } from '../../storage/ids';
import { createMemoryStorage } from '../../storage/memory';
import { gameFight, levelAttempt } from '../../storage/testing/attempts';
import { renderKozak } from '../testing/render';

// A goal as it reads on its tile, line by line: the exercises, the repetitions done of the target, and
// since when it counts with what is left, or when it was reached. Thousands keep a space of their own.
function goalTiles(): string[] {
  return within(screen.getByRole('region', { name: 'Довгострокові цілі' }))
    .queryAllByRole('listitem')
    .map((tile) => [...tile.querySelectorAll('h3, p')].map(({ textContent }) => (textContent ?? '').trim()).join(' | '));
}

async function addGoal(user: ReturnType<typeof renderKozak>['user']) {
  await user.click(await screen.findByRole('button', { name: 'Додати ціль' }));

  return within(screen.getByRole('dialog', { name: 'Нова ціль' }));
}

// Push-ups reached by the fights since 9:00 and squats they took to 100 of 1 000, set in that order.
async function oneReached() {
  const storage = createMemoryStorage();
  await storage.goals.save(newGoal(newId(), [pushUps], 50, new Date('2026-10-30T09:00:00.000Z')));
  await storage.goals.save(newGoal(newId(), [squats], 1000, new Date('2026-10-30T09:10:00.000Z')));
  // Push-ups 10, 12 and 10 and squats 15, 15 and 20 in each fight, one of them before the goals.
  await storage.attempts.save(gameFight('win', '2026-10-30T08:50:00.000Z', '2026-10-30T10:50:00.000Z'));
  await storage.attempts.save(gameFight('win', '2026-10-30T09:30:00.000Z', '2026-10-30T11:30:00.000Z'));
  await storage.attempts.save(levelAttempt('forest-ravens/1/1', 'win', '2026-10-30T09:40:00.000Z', '2026-10-30T11:40:00.000Z'));
  await storage.attempts.save(gameFight('win', '2026-10-30T09:45:00.000Z', '2026-10-30T11:45:00.000Z'));

  return storage;
}

describe('the section of the goals', () => {
  it('says what a goal is before the first one', async () => {
    renderKozak('/goals');

    expect(await screen.findByRole('heading', { level: 1, name: 'Цілі' })).toBeTruthy();
    expect(document.title).toBe('Цілі — Self-Fighter');
    expect(await screen.findByText('Ще жодної цілі. Постав першу, наприклад 1 000 відтискань, і кожен бій наближатиме її.')).toBeTruthy();
    const filter = within(screen.getByRole('group', { name: 'Стан' }));
    expect(filter.getAllByRole('radio').map((radio) => radio.closest('label')?.textContent)).toEqual(['Усі', 'У процесі', 'Досягнуті']);
    expect(filter.getByRole('radio', { name: 'Усі' })).toHaveProperty('checked', true);
  });

  // The test clock starts on October 30 at 10:00, so the goal counts from that day.
  it('sets a goal of several exercises together', async () => {
    const { user, storage } = renderKozak('/goals');
    const dialog = await addGoal(user);

    expect(dialog.getByRole('textbox', { name: 'Скільки повторень' })).toHaveProperty('value', '1000');
    await user.clear(dialog.getByRole('textbox', { name: 'Скільки повторень' }));
    await user.type(dialog.getByRole('textbox', { name: 'Скільки повторень' }), '1 500');
    await user.click(dialog.getByRole('checkbox', { name: 'Присідання' }));
    await user.click(dialog.getByRole('checkbox', { name: 'Відтискання' }));
    await user.click(dialog.getByRole('button', { name: 'Додати ціль' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() =>
      expect(goalTiles()).toEqual(['Відтискання і Присідання | 0 з 1\u00a0500 повторень | з 30 жовтня · ще 1\u00a0500 повторень']),
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Відтискання і Присідання' })).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Поступ до цілі: Відтискання і Присідання' }).getAttribute('aria-valuemax')).toBe('1500');
    expect(await storage.goals.list()).toMatchObject([{ exercises: [pushUps, squats], target: 1500 }]);
  });

  it('asks for an exercise and a number of repetitions', async () => {
    const { user, storage } = renderKozak('/goals');
    const dialog = await addGoal(user);

    await user.clear(dialog.getByRole('textbox', { name: 'Скільки повторень' }));
    await user.click(dialog.getByRole('button', { name: 'Додати ціль' }));

    expect(dialog.getByRole('alert').textContent).toBe('Вибери хоча б одну вправу.Напиши, скільки повторень.');
    expect(dialog.getByRole('textbox', { name: 'Скільки повторень' }).getAttribute('aria-invalid')).toBe('true');
    expect(await storage.goals.list()).toEqual([]);
  });

  // §4.3: a number beyond the limits stops at the nearest one.
  it('keeps the target within the limits', async () => {
    const { user } = renderKozak('/goals');
    const field = (await addGoal(user)).getByRole('textbox', { name: 'Скільки повторень' });

    await user.clear(field);
    await user.type(field, '0');
    await user.tab();

    expect(field).toHaveProperty('value', '1');

    await user.clear(field);
    await user.type(field, '123456789');
    await user.tab();

    expect(field).toHaveProperty('value', '1000000');
  });

  // §24.13: the fights since a goal was set bring it their repetitions up to its target, and the
  // journey brings none. The goals in progress come first.
  it('shows every goal, those in progress first, and a goal reached at its target', async () => {
    renderKozak('/goals', { storage: await oneReached() });

    await waitFor(() =>
      expect(goalTiles()).toEqual([
        'Присідання | 100 з 1\u00a0000 повторень | з 30 жовтня · ще 900 повторень',
        'Відтискання | 50 з 50 повторень | Досягнуто 30 жовтня',
      ]),
    );
    const reached = screen.getByRole('progressbar', { name: 'Поступ до цілі: Відтискання' });
    expect(['aria-valuenow', 'aria-valuemax'].map((name) => reached.getAttribute(name))).toEqual(['50', '50']);
  });

  it('shows the goals in progress or those reached', async () => {
    const { user } = renderKozak('/goals', { storage: await oneReached() });
    await waitFor(() => expect(goalTiles()).toHaveLength(2));

    await user.click(screen.getByRole('radio', { name: 'Досягнуті' }));
    expect(goalTiles()).toEqual(['Відтискання | 50 з 50 повторень | Досягнуто 30 жовтня']);

    await user.click(screen.getByRole('radio', { name: 'У процесі' }));
    expect(goalTiles()).toEqual(['Присідання | 100 з 1\u00a0000 повторень | з 30 жовтня · ще 900 повторень']);

    await user.click(screen.getByRole('radio', { name: 'Усі' }));
    expect(goalTiles()).toHaveLength(2);
  });

  // The filter lives in the address, so the way back to the section finds it.
  it('takes the filter from its address and says when it finds nothing', async () => {
    const storage = createMemoryStorage();
    await storage.goals.save(newGoal(newId(), [squats], 1000, new Date('2026-10-30T09:10:00.000Z')));
    renderKozak('/goals?status=reached', { storage });

    expect(await screen.findByText('Досягнутих цілей ще немає.')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Досягнуті' })).toHaveProperty('checked', true);
    expect(goalTiles()).toEqual([]);
  });

  it('removes a goal once the player confirms it', async () => {
    const storage = createMemoryStorage();
    await storage.goals.save(newGoal(newId(), [pushUps], 1000, new Date('2026-10-30T09:00:00.000Z')));
    const { user } = renderKozak('/goals', { storage });

    await user.click(await screen.findByRole('button', { name: 'Видалити ціль: Відтискання, 1\u00a0000 повторень' }));
    expect(within(screen.getByRole('dialog', { name: 'Видалити ціль?' })).getByText('Бої, які вже наблизили ціль, лишаться в історії.')).toBeTruthy();
    await user.click(within(screen.getByRole('dialog', { name: 'Видалити ціль?' })).getByRole('button', { name: 'Скасувати' }));

    expect(goalTiles()).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Видалити ціль: Відтискання, 1\u00a0000 повторень' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Видалити ціль?' })).getByRole('button', { name: 'Видалити' }));

    await waitFor(() => expect(goalTiles()).toEqual([]));
    expect(screen.getByText(/^Ще жодної цілі\. /)).toBeTruthy();
    // The bin of the goal left with it, so the focus waits on the title of the screen.
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Цілі' }));
    expect(await storage.goals.list()).toEqual([]);
  });

  it('says when a goal is not removed', async () => {
    const memory = createMemoryStorage();
    await memory.goals.save(newGoal(newId(), [pushUps], 1000, new Date('2026-10-30T09:00:00.000Z')));
    const storage = { ...memory, goals: { ...memory.goals, remove: () => Promise.reject(new StorageError('offline')) } };
    const { user } = renderKozak('/goals', { storage });

    await user.click(await screen.findByRole('button', { name: 'Видалити ціль: Відтискання, 1\u00a0000 повторень' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Видалити ціль?' })).getByRole('button', { name: 'Видалити' }));

    expect((await screen.findByRole('alert')).textContent).toMatch(/Немає зв'язку із сервером/);
    expect(goalTiles()).toHaveLength(1);

    // A new goal starts without the old failure.
    await addGoal(user);
    expect(screen.queryAllByRole('alert')).toEqual([]);
  });

  it('says when the goals do not load and tries again', async () => {
    const memory = createMemoryStorage();
    let fails = true;
    const storage = {
      ...memory,
      goals: { ...memory.goals, list: () => (fails ? Promise.reject(new StorageError('offline')) : memory.goals.list()) },
    };
    const { user } = renderKozak('/goals', { storage });

    expect((await screen.findByRole('alert')).textContent).toMatch(/Немає зв'язку із сервером/);

    fails = false;
    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }));

    expect(await screen.findByText(/^Ще жодної цілі\. /)).toBeTruthy();
  });
});
