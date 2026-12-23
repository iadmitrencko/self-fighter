import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Attempt } from '../../../domain/history/attempt';
import { createSession } from '../../../domain/engine/session';
import { finalize } from '../../../domain/history/attempt';
import { fightConfig, fightGame, playFight, pullUps, pushUps, squats, testDeps } from '../../../domain/testing/fixtures';
import { newId } from '../../../storage/ids';
import { createApiStorage } from '../../../storage/api';
import { createBrowserBuffer } from '../../../storage/buffer';
import { createMemoryStorage } from '../../../storage/memory';
import { gameFight, levelAttempt } from '../../../storage/testing/attempts';
import { createFakeServer } from '../../../storage/testing/fakeServer';
import { renderKozak } from '../../testing/render';

async function saved(...attempts: Attempt[]) {
  const storage = createMemoryStorage();

  for (const attempt of attempts) {
    await storage.attempts.save(attempt);
  }

  return storage;
}

// The tiles under the title: the rounds as a screen reader hears them, the repetitions and the glory.
function tiles(): (string | null)[] {
  return screen.getAllByRole('definition').map((value) => value.querySelector('.visually-hidden')?.textContent ?? value.textContent);
}

describe('the result of a fight', () => {
  // §24.2, §24.6: right after the fight that brings a new rank the result tells it and the foe it brings.
  it('tells the new rank and the foe it brings', async () => {
    const wins = Array.from({ length: 10 }, (_, fight) => {
      const minute = String(fight).padStart(2, '0');

      return gameFight('win', `2026-10-29T10:${minute}:00.000Z`, `2026-10-29T12:${minute}:00.000Z`);
    });
    const [last] = wins.slice(-1);
    renderKozak({ pathname: `/fight/result/${last?.id ?? ''}`, state: { fresh: true } }, { storage: await saved(...wins) });

    expect((await screen.findByText(/Нове звання/)).textContent).toBe('Нове звання: ЗаставнийНовий суперник: Ногаєць');
  });

  // §6.4, §24.3: every round won wins the fight and brings glory.
  it('tells a won fight with its glory and every set', async () => {
    const fight = gameFight('win', '2026-10-30T09:50:00.000Z', '2026-10-30T11:50:00.000Z');
    renderKozak(`/fight/result/${fight.id}`, { storage: await saved(fight) });

    expect(await screen.findByRole('heading', { level: 1, name: 'Бій виграно' })).toBeTruthy();
    expect(screen.getByText('Виграних раундів більше, ніж програних.')).toBeTruthy();
    expect(tiles()).toEqual(['виграно 3, програно 0', '82 з 82', '+1']);
    const grid = within(screen.getByRole('region', { name: 'Підходи бою' }));
    expect(grid.getAllByText(/^Раунд \d: \d+ з \d+/).map((label) => label.textContent)).toEqual([
      'Раунд 1: 10 з 10, за планом',
      'Раунд 2: 12 з 12, за планом',
      'Раунд 3: 10 з 10, за планом',
      'Раунд 1: 15 з 15, за планом',
      'Раунд 2: 15 з 15, за планом',
      'Раунд 3: 20 з 20, за планом',
    ]);
    expect(grid.getAllByText(/^Раунд \d: (перемога|поразка)$/).map((label) => label.textContent)).toEqual([
      'Раунд 1: перемога',
      'Раунд 2: перемога',
      'Раунд 3: перемога',
    ]);
  });

  // §12.4: a retreat loses the fight whatever its score, and the sets after it stay undone: the last
  // round, push-ups done and squats left, is a draw.
  it('tells a lost fight and the set left undone', async () => {
    const fight = gameFight('loss', '2026-10-30T09:50:00.000Z', '2026-10-30T11:50:00.000Z');
    renderKozak(`/fight/result/${fight.id}`, { storage: await saved(fight) });

    expect(await screen.findByRole('heading', { level: 1, name: 'Бій програно' })).toBeTruthy();
    expect(screen.getByText(/^Бій покинуто посередині, тож це поразка/)).toBeTruthy();
    expect(tiles()).toEqual(['виграно 2, програно 0, 1 нічия', '62 з 82', '0']);
    const grid = within(screen.getByRole('region', { name: 'Підходи бою' }));
    expect(grid.getByText('Раунд 3: не виконано')).toBeTruthy();
    expect(grid.getByText('Раунд 3: нічия')).toBeTruthy();
  });

  // §6.4: as many rounds won as lost; a set short of its plan loses its round.
  it('tells a drawn fight', async () => {
    const fight = gameFight('draw', '2026-10-30T09:50:00.000Z', '2026-10-30T11:50:00.000Z');
    renderKozak(`/fight/result/${fight.id}`, { storage: await saved(fight) });

    // The title tells the outcome alone, with no label of it over the title.
    expect(await screen.findByRole('heading', { level: 1, name: 'Сили рівні' })).toBeTruthy();
    expect(screen.queryByText('Нічия', { selector: 'p' })).toBeNull();
    expect(tiles()).toEqual(['виграно 1, програно 1', '50 з 52', '0']);
    expect(screen.getByText('Слава приходить лише з перемогою.')).toBeTruthy();
    const grid = within(screen.getByRole('region', { name: 'Підходи бою' }));
    expect(grid.getByText('Раунд 2: 11 з 12, менше плану')).toBeTruthy();
    expect(grid.getAllByText(/^Раунд \d: (перемога|нічия|поразка)$/).map((label) => label.textContent)).toEqual([
      'Раунд 1: перемога',
      'Раунд 2: поразка',
    ]);
  });

  // §6.4: a drawn round counts for neither side, and the score names it apart.
  it('tells a round drawn exercise by exercise', async () => {
    const config = fightConfig({ exercises: [{ ...pushUps, sets: [5, 5] }, { ...squats, sets: [10, 10] }] });
    const session = playFight(createSession(config, testDeps({ newId: () => newId(Date.parse('2026-10-30T09:50:00.000Z')) })), ({ round, exercise }) =>
      round === 0 ? (exercise.id === 'push-ups' ? 6 : 10) : exercise.id === 'push-ups' ? 6 : 9,
    );
    const fight = { ...finalize(session, new Date('2026-10-30T09:50:00.000Z')), game: fightGame('2026-10-30T11:50:00.000Z') };
    renderKozak(`/fight/result/${fight.id}`, { storage: await saved(fight) });

    expect(await screen.findByRole('heading', { level: 1, name: 'Бій виграно' })).toBeTruthy();
    expect(tiles()).toEqual(['виграно 1, програно 0, 1 нічия', '31 з 30', '+1']);
    expect(screen.getByText('1 нічия')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Підходи бою' })).getByText('Раунд 2: нічия')).toBeTruthy();
  });

  // §13.3: the same fight again opens in the editor, not the last fight of the player, and starts from
  // the briefing as any other; the old attempt stays as it was.
  it('repeats the fight through the editor', async () => {
    const fight = gameFight('loss', '2026-10-30T09:50:00.000Z', '2026-10-30T11:50:00.000Z');
    const storage = await saved(fight);
    await storage.settings.save(fightConfig({ exercises: [{ ...pullUps, sets: [3] }] }));
    const { user, analytics } = renderKozak(`/fight/result/${fight.id}`, { storage });

    const repeat = await screen.findByRole('link', { name: 'Повторити' });
    expect(screen.queryByRole('link', { name: 'Новий бій' })).toBeNull();

    await user.click(repeat);

    // Nothing starts yet: the editor has the fight to look at and to change.
    expect(await screen.findByRole('heading', { level: 1, name: 'Склади бій' })).toBeTruthy();
    expect(screen.getAllByRole<HTMLInputElement>('spinbutton').map(({ value }) => value)).toEqual(['10', '12', '10', '15', '15', '20']);
    expect(storage.gameSessions.fight.load()).toBeNull();

    await user.click(screen.getByRole('link', { name: 'Готово' }));
    await user.click(await screen.findByRole('button', { name: /^До бою/ }));

    expect(await screen.findByRole('dialog', { name: 'Бій' })).toBeTruthy();
    const session = storage.gameSessions.fight.load();
    expect(session?.config).toEqual(fightConfig());
    expect(session?.id).not.toBe(fight.id);
    expect((await storage.attempts.get(fight.id))?.attempt).toEqual(fight);
    expect((await storage.settings.get()).fight).toEqual(fightConfig());
    // §19 counts the repeats apart and the repeated fight among the starts.
    expect(analytics.events).toEqual([
      { name: 'workout_repeated', mode: 'fight' },
      { name: 'workout_started', mode: 'fight' },
    ]);
  });

  // §24.5: a level of the journey has a result of its own, and an old address leads there as well.
  it('opens a level of the journey in its own result', async () => {
    const level = levelAttempt('forest-ravens/1/1', 'win', '2026-10-29T17:42:00.000Z', '2026-10-29T22:00:00.000Z');
    renderKozak(`/fight/result/${level.id}`, { storage: await saved(level) });

    expect(await screen.findByRole('heading', { level: 1, name: 'Розбійника схоплено' })).toBeTruthy();
  });

  it('says when there is no such attempt', async () => {
    renderKozak('/fight/result/019a3b2c-1d2e-7f30-8a41-b52c63d74e85');

    expect(await screen.findByRole('heading', { level: 1, name: 'Спробу не знайдено' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Новий бій' }).getAttribute('href')).toBe('/fight');
  });

  // §15.4: a fight that waits for the network says so.
  it('says when a fight still waits for the server', async () => {
    const server = createFakeServer();
    server.signIn({ sub: 'tester' });
    const storage = createApiStorage({ fetch: server.fetch, buffer: createBrowserBuffer(null) });
    // The game knows the account and its record before the connection drops, so it opens without the network.
    await storage.attempts.game('UTC');
    server.online = false;
    const fight = gameFight('win', '2026-10-30T09:50:00.000Z', '2026-10-30T11:50:00.000Z');
    await storage.attempts.save(fight);
    renderKozak(`/fight/result/${fight.id}`, { storage });

    expect(await screen.findByText("Спроба очікує надсилання: вона піде на сервер, щойно з'явиться зв'язок.")).toBeTruthy();
  });
});
