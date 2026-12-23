import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { fightConfig, pullUps, pushUps, squats } from '../../../domain/testing/fixtures';
import { createMemoryStorage } from '../../../storage/memory';
import { renderKozak } from '../../testing/render';

// The editor once the fight it puts together is on the screen.
async function editor() {
  await screen.findByRole('heading', { level: 1, name: 'Склади бій' });

  return within(screen.getByRole('region', { name: 'Сітка бою' }));
}

function cell(name: string): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>('spinbutton', { name });
}

// The sums of the fight in the bar under the grid.
function totals(): string | null | undefined {
  return document.querySelector('.k-editor__totals')?.textContent;
}

describe('the editor of a fight', () => {
  // §6.2: a new player starts with the first ready-made exercises in three rounds.
  it('puts the fight of the ready-made exercises on the grid', async () => {
    renderKozak('/fight/edit');
    const grid = await editor();

    expect(document.title).toBe('Склади бій — Self-Fighter');
    expect(grid.getAllByRole('spinbutton').map((field) => (field as HTMLInputElement).value)).toEqual(['10', '10', '10', '10', '10', '10']);
    expect(cell('Відтискання, раунд 1').getAttribute('aria-valuenow')).toBe('10');
    expect(grid.getByRole('group', { name: 'Раунди' }).querySelector('output')?.textContent).toBe('3');
    expect(totals()).toBe('2 вправи · 3 раунди · 60 повторів');
    expect(screen.getByRole('link', { name: 'Готово' }).getAttribute('href')).toBe('/fight');
  });

  // §6: the rounds and the repetitions change freely, within the limits.
  it('lets the player put the fight together', async () => {
    const { user } = renderKozak('/fight/edit');
    const grid = await editor();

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
    expect(totals()).toBe('1 вправа · 3 раунди · 46 повторів');
  });

  // The arrows of a keyboard step by one, the keys of a page by ten; Escape leaves the number as it was.
  it('changes a number from the keyboard', async () => {
    const { user } = renderKozak('/fight/edit');
    await editor();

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
    const { user } = renderKozak('/fight/edit');
    const grid = await editor();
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
    const { user, storage } = renderKozak('/fight/edit');
    await editor();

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

  // §6.2: «Готово» leads back to the briefing, which shows the fight as it is now and keeps it.
  it('brings the fight back to the briefing', async () => {
    const { user, storage } = renderKozak('/fight/edit');
    const grid = await editor();

    await user.click(grid.getByRole('button', { name: 'Прибрати вправу Присідання' }));
    await user.click(grid.getByRole('button', { name: 'Прибрати останній раунд' }));
    await user.click(screen.getByRole('link', { name: 'Готово' }));

    const card = within(await screen.findByRole('region', { name: 'План бою' }));
    expect(card.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Раунд 1Відтискання 10', 'Раунд 2Відтискання 10']);
    expect((await storage.settings.get()).fight).toEqual(fightConfig({ exercises: [{ ...pushUps, sets: [10, 10] }] }));

    // The briefing leads back to the same fight.
    await user.click(card.getByRole('link', { name: 'Змінити бій' }));

    expect((await editor()).getAllByRole('spinbutton')).toHaveLength(2);
  });

  // The fight is kept however the player leaves the editor, a section of the game too.
  it('keeps the fight when the player leaves the editor', async () => {
    const { user, storage } = renderKozak('/fight/edit');
    const grid = await editor();

    await user.click(grid.getByRole('button', { name: 'Більше: Присідання, раунд 1' }));
    await user.click(screen.getByRole('navigation', { name: 'Розділи гри' }).querySelector('a') ?? document.body);

    expect((await storage.settings.get()).fight).toEqual(
      fightConfig({
        exercises: [
          { ...pushUps, sets: [10, 10, 10] },
          { ...squats, sets: [11, 10, 10] },
        ],
      }),
    );
  });

  // §6.2: a fight without exercises does not start; the briefing sends the player back to the editor.
  it('leaves the briefing without a fight to start when every exercise is gone', async () => {
    const { user } = renderKozak('/fight/edit');
    const grid = await editor();

    await user.click(grid.getByRole('button', { name: 'Прибрати вправу Відтискання' }));
    await user.click(grid.getByRole('button', { name: 'Прибрати вправу Присідання' }));

    // The rounds stay for the next exercise.
    expect(grid.getByRole('group', { name: 'Раунди' }).querySelector('output')?.textContent).toBe('3');
    expect(totals()).toBe('0 вправ · 3 раунди · 0 повторів');

    await user.click(screen.getByRole('link', { name: 'Готово' }));

    expect(await screen.findByText('У бою ще немає вправ.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^До бою/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Скласти бій' }).getAttribute('href')).toBe('/fight/edit');
  });

  it('brings the last fight back', async () => {
    const storage = createMemoryStorage();
    await storage.settings.save(fightConfig({ exercises: [{ ...pullUps, sets: [3, 5] }] }));
    renderKozak('/fight/edit', { storage });
    await editor();

    expect([cell('Підтягування, раунд 1').value, cell('Підтягування, раунд 2').value]).toEqual(['3', '5']);
    expect(screen.queryByRole('spinbutton', { name: /^Відтискання/ })).toBeNull();
  });

  // The screen waiting for the fight already has the title of the editor.
  it('names the editor while the fight loads', async () => {
    const storage = createMemoryStorage();
    storage.settings.get = () => new Promise(() => undefined);
    renderKozak('/fight/edit', { storage });

    expect(await screen.findByRole('status')).toBeTruthy();
    expect(document.title).toBe('Склади бій — Self-Fighter');
  });

  it('keeps the ready-made exercises when custom ones fail to load', async () => {
    const storage = createMemoryStorage();
    storage.exercises.list = () => Promise.reject(new Error('offline'));
    renderKozak('/fight/edit', { storage });

    expect(await screen.findByText('Не вдалося завантажити твої вправи. Показуємо лише готові.')).toBeTruthy();
    expect(cell('Відтискання, раунд 1')).toBeTruthy();
  });
});
