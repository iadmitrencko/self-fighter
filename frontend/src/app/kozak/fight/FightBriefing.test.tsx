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

// The title over the picture as it shows, «Ігор Дмитренко VS Тінь», and as a screen reader says it.
async function versus() {
  const spoken = await screen.findByText(/ проти своєї тіні$/);
  const parts = [...(spoken.closest('p')?.querySelectorAll('[aria-hidden="true"]') ?? [])];

  return { shown: parts.map((part) => part.textContent), spoken: spoken.textContent };
}

// The counts over the plan: «2 вправи · 3 раунди · 60 повторень».
function counts(): string | null | undefined {
  return document.querySelector('.k-plan__head')?.textContent;
}

// The plan of the fight once the briefing shows it, a line for every round.
async function plan() {
  const card = within(await screen.findByRole('region', { name: 'План бою' }));

  return { card, rounds: card.getAllByRole('listitem').map((item) => item.textContent) };
}

describe('the briefing of a fight', () => {
  // §24.6: «Бій з тінню»: a new player faces the shadow of the first two ready-made exercises.
  it('puts the cossack face to face with his shadow', async () => {
    renderKozak('/fight');

    expect(await screen.findByRole('heading', { level: 1, name: 'Бій з тінню' })).toBeTruthy();
    expect(document.title).toBe('Бій з тінню — Self-Fighter');
    expect(screen.getByText('Виконай план — забери раунд. Зробиш менше — програєш.')).toBeTruthy();
    expect(screen.getByRole('img', { name: /Навпроти стоїть його тінь\.$/ }).getAttribute('src')).toMatch(/recruit-duel-wide-1280\.webp$/);
    // A cossack without a name stands without one, and so does his shadow: «VS» alone stands between them.
    expect(screen.getByText('VS').closest('p')?.textContent).toBe('VS');
    expect(screen.queryByText('Тінь')).toBeNull();
    expect(screen.queryByText(/ проти своєї тіні$/)).toBeNull();
    // Every round has its line, the same as the one before it too.
    const { card, rounds } = await plan();
    expect(rounds).toEqual(['Раунд 1Відтискання 10Присідання 10', 'Раунд 2Відтискання 10Присідання 10', 'Раунд 3Відтискання 10Присідання 10']);
    expect(counts()).toBe('2 вправи · 3 раунди · 60 повторень');
    // §6.4: the lead says it in a word; the rules of a round and of a fight are not spelled out here.
    expect(screen.queryByText(/Раунд твій/)).toBeNull();
    expect(screen.getByText('За перемогу: +1 слава')).toBeTruthy();
    // §24.4: the start names the energy it takes, and the plan leads to the editor.
    expect(screen.getByRole('button', { name: 'До бою −1 енергія' })).toBeTruthy();
    expect(card.getByRole('link', { name: 'Змінити бій' }).getAttribute('href')).toBe('/fight/edit');
    // §24.1: the energy of fights stands in the header of the game, over every screen.
    expect(screen.getByRole('link', { name: 'Енергія боїв: 10 з 10' }).getAttribute('href')).toBe('/fight');
  });

  // §24.11: the title over the picture names the cossack against his shadow, without his rank.
  it('names the cossack against his shadow', async () => {
    const storage = createMemoryStorage();
    await storage.account.rename('Іван Сірко');
    renderKozak('/fight', { storage });

    expect(await versus()).toEqual({ shown: ['Іван Сірко', 'VS', 'Тінь'], spoken: 'Іван Сірко проти своєї тіні' });
  });

  // §24.11: the longest name the player may give the cossack stays whole, in a smaller size.
  it('keeps the longest name of the cossack whole', async () => {
    const storage = createMemoryStorage();
    const longest = 'Олександр-Святослав Довгоназвенко-Петрук';
    await storage.account.rename(longest);
    renderKozak('/fight', { storage });

    expect((await versus()).shown).toEqual([longest, 'VS', 'Тінь']);
    expect(screen.getByText(longest).className).toBe('k-shadow__name k-shadow__name--long');
  });

  // §6, §24.4: the start takes a unit of energy, and the next fight starts from this one.
  it('starts the fight and keeps it for the next time', async () => {
    const { user, storage, analytics } = renderKozak('/fight');

    await user.click(await screen.findByRole('button', { name: /^До бою/ }));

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

  // §6.2: the last fight of the player comes back, its rounds one by one when they differ.
  it('brings the last fight back', async () => {
    const storage = createMemoryStorage();
    await storage.settings.save(fightConfig({ exercises: [{ ...pullUps, sets: [3, 5, 5] }] }));
    renderKozak('/fight', { storage });

    expect((await plan()).rounds).toEqual(['Раунд 1Підтягування 3', 'Раунд 2Підтягування 5', 'Раунд 3Підтягування 5']);
    expect(counts()).toBe('1 вправа · 3 раунди · 13 повторень');
  });

  // §24.4: without energy the briefing waits, and the plan may still change.
  it('waits for the energy to come back', async () => {
    renderKozak('/fight', { storage: await spentFights() });

    expect(await screen.findByRole('button', { name: 'Енергія боїв вичерпалася' })).toHaveProperty('disabled', true);
    expect(screen.getByText('Енергії немає. Наступна одиниця через 1 год.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Змінити бій' })).toBeTruthy();
  });

  // §6.2: a fight of custom exercises deleted since comes back empty; the editor stays a tap away.
  it('leads to the editor when the last fight has no exercise left, energy or not', async () => {
    const storage = await spentFights();
    await storage.settings.save(fightConfig({ exercises: [{ id: '019a3b2c-1d2e-7f30-8a41-b52c63d74e85', name: 'Бурпі', sets: [10, 10] }] }));
    renderKozak('/fight', { storage });

    expect(await screen.findByText('У бою ще немає вправ.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Скласти бій' }).getAttribute('href')).toBe('/fight/edit');
    expect(screen.queryByRole('button', { name: /^До бою|^Енергія боїв вичерпалася/ })).toBeNull();
    expect(screen.queryByRole('region', { name: 'План бою' })).toBeNull();
  });

  it('offers the fight in progress back and starts no second one', async () => {
    const storage = createMemoryStorage();
    const first = createSession(fightConfig(), testDeps());
    storage.gameSessions.fight.save(first);
    const { user } = renderKozak('/fight', { storage });

    expect(await screen.findByRole('heading', { name: 'Незавершений бій' })).toBeTruthy();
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
    expect((await plan()).rounds).toEqual(['Раунд 1Відтискання 10Присідання 10', 'Раунд 2Відтискання 10Присідання 10', 'Раунд 3Відтискання 10Присідання 10']);
  });
});
