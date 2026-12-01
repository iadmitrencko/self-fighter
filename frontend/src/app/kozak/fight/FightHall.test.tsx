import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createSession } from '../../../domain/engine/session';
import { fightConfig, pullUps, pushUps, squats, testDeps } from '../../../domain/testing/fixtures';
import { createMemoryStorage } from '../../../storage/memory';
import { gameFight } from '../../../storage/testing/attempts';
import { renderKozak } from '../../testing/render';

// Ten fights the hour before the clock of the tests (10:00): the first unit comes back at 11:00.
async function spentFights() {
  const storage = createMemoryStorage();

  for (let fight = 0; fight < 10; fight += 1) {
    const minute = String(fight).padStart(2, '0');
    const fullAt = new Date(Date.parse('2026-10-30T11:00:00.000Z') + fight * 2 * 3_600_000).toISOString();
    await storage.attempts.save(gameFight('loss', `2026-10-30T09:${minute}:00.000Z`, fullAt));
  }

  return storage;
}

// The hall once the fight it puts together is on the screen.
async function hall() {
  await screen.findByRole('button', { name: /^До бою/ });

  return within(screen.getByRole('region', { name: 'Сітка бою' }));
}

function cell(name: string): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>('spinbutton', { name });
}

describe('the hall of fights', () => {
  // §6: a new player starts with the first ready-made exercises in three rounds.
  it('puts a new player in front of a fight of the ready-made exercises', async () => {
    renderKozak('/fight');

    expect(await screen.findByRole('heading', { level: 1, name: 'Бій' })).toBeTruthy();
    expect(screen.getByText('Склади бій і вигравай раунд за раундом.')).toBeTruthy();
    const grid = await hall();
    expect(grid.getAllByRole('spinbutton').map((field) => (field as HTMLInputElement).value)).toEqual(['10', '10', '10', '10', '10', '10']);
    expect(cell('Відтискання, раунд 1').getAttribute('aria-valuenow')).toBe('10');
    expect(cell('Присідання, раунд 3')).toBeTruthy();
    expect(grid.getByRole('group', { name: 'Раунди' }).querySelector('output')?.textContent).toBe('3');
    const summary = within(screen.getByRole('region', { name: 'Твій бій' }));
    expect(summary.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['2 вправи', '3 раунди', '60 повторів']);
    // §6.4: a set is won by the plan, a round by its sets, the fight by its rounds.
    expect(summary.getByText(', коли зроблено не менше плану.', { exact: false }).textContent).toBe(
      'Підхід твій, коли зроблено не менше плану. Раунд твій, коли твоїх підходів у ньому більше, а порівну — нічия.',
    );
    expect(summary.getAllByRole('term').map((term) => term.textContent)).toEqual(['Перемога', 'Нічия', 'Поразка', 'Нагорода']);
    expect(summary.getAllByRole('definition').map((rule) => rule.textContent)).toEqual([
      'Більше виграних раундів.',
      'Рахунок рівний.',
      'Більше програних або відступ.',
      '+1 слава за перемогу',
    ]);
    // §24.4: the start names the energy it takes.
    expect(screen.getByRole('button', { name: 'До бою −1 енергія' })).toBeTruthy();
    // §24.1: the energy of fights stands in the header of the game, over every screen.
    expect(screen.getByRole('link', { name: 'Енергія боїв: 10 з 10' }).getAttribute('href')).toBe('/fight');
  });

  // §6: the rounds and the repetitions change freely, within the limits.
  it('lets the player put the fight together', async () => {
    const { user } = renderKozak('/fight');
    const grid = await hall();

    await user.click(grid.getByRole('button', { name: 'Більше: Відтискання, раунд 1' }));
    await user.click(grid.getByRole('button', { name: 'Менше: Присідання, раунд 3' }));

    expect([cell('Відтискання, раунд 1').value, cell('Присідання, раунд 3').value]).toEqual(['11', '9']);

    // A new round repeats the last one, and «−» takes the last one away.
    await user.click(grid.getByRole('button', { name: 'Додати раунд' }));

    expect([cell('Відтискання, раунд 4').value, cell('Присідання, раунд 4').value]).toEqual(['10', '9']);

    await user.click(grid.getByRole('button', { name: 'Прибрати останній раунд' }));

    expect(grid.getAllByRole('spinbutton')).toHaveLength(6);
    expect(grid.queryByRole('spinbutton', { name: 'Відтискання, раунд 4' })).toBeNull();

    // A number can be typed in as well; it stays within the limits.
    await user.clear(cell('Відтискання, раунд 2'));
    await user.type(cell('Відтискання, раунд 2'), '25');
    await user.tab();
    await user.clear(cell('Присідання, раунд 1'));
    await user.type(cell('Присідання, раунд 1'), '0');
    await user.tab();

    expect([cell('Відтискання, раунд 2').value, cell('Присідання, раунд 1').value]).toEqual(['25', '1']);
    expect(grid.getByText(/^Разом Відтискання/).closest('p')?.textContent).toBe('Разом Відтискання: 46');
    expect(grid.getByText(/^Разом за раунд 1/).closest('p')?.textContent).toBe('Разом за раунд 1: 12');
    expect(grid.getByText(/^Разом за бій/).closest('p')?.textContent).toBe('Разом за бій: 66');
    expect(grid.getByRole('button', { name: 'Менше: Присідання, раунд 1' })).toHaveProperty('disabled', true);

    await user.click(grid.getByRole('button', { name: 'Прибрати вправу Присідання' }));

    expect(grid.queryByRole('spinbutton', { name: /^Присідання/ })).toBeNull();
    // One exercise: the sums of the rounds would only repeat its cells.
    expect(grid.queryByText(/^Разом за раунд/)).toBeNull();
    expect(within(screen.getByRole('region', { name: 'Твій бій' })).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '1 вправа',
      '3 раунди',
      '46 повторів',
    ]);
  });

  // The arrows of a keyboard step by one, the keys of a page by ten; Escape leaves the number as it was.
  it('changes a number from the keyboard', async () => {
    const { user } = renderKozak('/fight');
    await hall();

    await user.click(cell('Відтискання, раунд 1'));
    await user.keyboard('{ArrowUp}{ArrowUp}{PageUp}{ArrowDown}');

    expect(cell('Відтискання, раунд 1').value).toBe('21');

    await user.keyboard('7{Escape}');
    await user.tab();

    expect(cell('Відтискання, раунд 1').value).toBe('21');
    expect(screen.getByRole('spinbutton', { name: 'Відтискання, раунд 1' }).getAttribute('aria-describedby')).toBe(
      screen.getByText('Натисни число, щоб змінити повтори.').id,
    );
  });

  // §6.2: a single round needs no sums of the exercises, and the rounds stay between one and ten.
  it('keeps the rounds within the limits', async () => {
    const { user } = renderKozak('/fight');
    const grid = await hall();
    const fewer = grid.getByRole('button', { name: 'Прибрати останній раунд' });

    await user.click(fewer);
    await user.click(fewer);

    expect(fewer).toHaveProperty('disabled', true);
    expect(grid.getAllByRole('spinbutton')).toHaveLength(2);
    expect(grid.queryByText(/^Разом Відтискання/)).toBeNull();

    for (let round = 1; round < 10; round += 1) {
      await user.click(grid.getByRole('button', { name: 'Додати раунд' }));
    }

    expect(grid.getByRole('button', { name: 'Додати раунд' })).toHaveProperty('disabled', true);
    expect(grid.getAllByRole('spinbutton')).toHaveLength(20);
  });

  // §5: the catalog and the custom exercises give the rows of the fight.
  it('adds an exercise of the catalog and a custom one', async () => {
    const { user, storage } = renderKozak('/fight');
    await hall();

    await user.click(screen.getByRole('button', { name: 'Додати вправу' }));
    const pick = within(screen.getByRole('dialog', { name: 'Додати вправу' }));
    expect(pick.queryByRole('button', { name: 'Відтискання' })).toBeNull();
    await user.click(pick.getByRole('button', { name: 'Підтягування' }));

    expect(cell('Підтягування, раунд 3').value).toBe('10');
    expect(screen.queryByRole('dialog')).toBeNull();

    // The choice closes without a new row, by a tap as well as by Escape.
    await user.click(screen.getByRole('button', { name: 'Додати вправу' }));
    expect(within(screen.getByRole('dialog', { name: 'Додати вправу' })).getByText('Усі вправи каталогу вже в бою. Додай власну.')).toBeTruthy();
    await user.click(within(screen.getByRole('dialog', { name: 'Додати вправу' })).getByRole('button', { name: 'Закрити' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Додати вправу' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Додати вправу' })).getByRole('button', { name: 'Власна вправа' }));
    const form = within(screen.getByRole('dialog', { name: 'Власна вправа' }));
    await user.type(form.getByRole('textbox', { name: 'Назва' }), 'Бурпі');
    await user.click(form.getByRole('button', { name: 'Зберегти' }));

    expect((await screen.findByRole<HTMLInputElement>('spinbutton', { name: 'Бурпі, раунд 1' })).value).toBe('10');
    expect(await storage.exercises.list()).toMatchObject([{ name: 'Бурпі' }]);
  });

  // §6, §24.4: the start takes a unit of energy, and the next fight starts from this one.
  it('starts the fight and keeps it for the next time', async () => {
    const { user, storage, analytics } = renderKozak('/fight');
    await hall();

    await user.click(screen.getByRole('button', { name: /^До бою/ }));

    expect(await screen.findByRole('dialog', { name: 'Бій' })).toBeTruthy();
    const session = storage.gameSessions.fight.load();
    const config = {
      mode: 'fight',
      exercises: [
        { ...pushUps, sets: [10, 10, 10] },
        { ...squats, sets: [10, 10, 10] },
      ],
    };
    expect(session?.game?.pool).toBe('fight');
    expect(session?.config).toEqual(config);
    expect(analytics.events).toEqual([{ name: 'workout_started', mode: 'fight' }]);
    expect(await storage.settings.get('fight')).toEqual(config);
  });

  it('brings the last fight back', async () => {
    const storage = createMemoryStorage();
    await storage.settings.save(fightConfig({ exercises: [{ ...pullUps, sets: [3, 5] }] }));
    renderKozak('/fight', { storage });
    await hall();

    expect([cell('Підтягування, раунд 1').value, cell('Підтягування, раунд 2').value]).toEqual(['3', '5']);
    expect(screen.queryByRole('spinbutton', { name: /^Відтискання/ })).toBeNull();
  });

  it('starts no fight without an exercise', async () => {
    const { user } = renderKozak('/fight');
    const grid = await hall();

    await user.click(grid.getByRole('button', { name: 'Прибрати вправу Відтискання' }));
    await user.click(grid.getByRole('button', { name: 'Прибрати вправу Присідання' }));

    expect(screen.getByText('Додай хоча б одну вправу.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^До бою/ })).toHaveProperty('disabled', true);
    // The rounds stay for the next exercise.
    expect(grid.getByRole('group', { name: 'Раунди' }).querySelector('output')?.textContent).toBe('3');
  });

  // §24.4: without energy the hall waits.
  it('waits for the energy to come back', async () => {
    renderKozak('/fight', { storage: await spentFights() });

    expect(await screen.findByRole('button', { name: 'Енергія боїв вичерпалася' })).toHaveProperty('disabled', true);
    expect(screen.getByText('Енергії немає. Наступна одиниця через 1 год.')).toBeTruthy();
  });

  it('offers the fight in progress back and starts no second one', async () => {
    const storage = createMemoryStorage();
    const first = createSession(fightConfig(), testDeps());
    storage.gameSessions.fight.save(first);
    const { user } = renderKozak('/fight', { storage });
    await hall();

    expect(screen.getByRole('heading', { name: 'Незавершений бій' })).toBeTruthy();
    expect(screen.getByText('Виконано 0 з 6 підходів')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Продовжити бій' }).getAttribute('href')).toBe('/fight/battle');

    await user.click(screen.getByRole('button', { name: /^До бою/ }));

    expect(screen.getByRole('alert').textContent).toContain('незавершений бій');
    expect(storage.gameSessions.fight.load()).toEqual(first);
  });

  it('keeps the ready-made exercises when custom ones fail to load', async () => {
    const storage = createMemoryStorage();
    storage.exercises.list = () => Promise.reject(new Error('offline'));
    renderKozak('/fight', { storage });

    expect(await screen.findByText('Не вдалося завантажити твої вправи, доступні лише готові.')).toBeTruthy();
    expect(cell('Відтискання, раунд 1')).toBeTruthy();
  });
});
