import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { FightConfig } from '../../../domain/config/types';
import { createSession } from '../../../domain/engine/session';
import { enterBattle } from '../../../domain/kozak/battle';
import { newGoal } from '../../../domain/kozak/goals';
import { fightConfig, pushUps, squats, testDeps } from '../../../domain/testing/fixtures';
import { newId } from '../../../storage/ids';
import { createMemoryStorage } from '../../../storage/memory';
import { renderKozak } from '../../testing/render';

// A fight that has taken its energy and waits for its first set.
function started(config: FightConfig = fightConfig()) {
  const storage = createMemoryStorage();
  const session = enterBattle(createSession(config, testDeps()), 'fight', null);

  if (session === null) {
    throw new Error('A full pool refuses no fight');
  }
  storage.gameSessions.fight.save(session);

  return { storage, session };
}

async function battle() {
  const dialog = await screen.findByRole('dialog', { name: 'Бій' });

  return {
    dialog: within(dialog),
    set: () => dialog.querySelector('.k-battle__set')?.textContent,
    exercise: () => dialog.querySelector('.k-battle__label--gold')?.textContent,
    reps: () => dialog.querySelector<HTMLInputElement>('input.k-battle__reps')?.value,
    score: () => dialog.querySelector('.k-battle__count--score .visually-hidden')?.textContent,
    scoreShown: () => dialog.querySelector('.k-battle__count--score [aria-hidden="true"]')?.textContent,
  };
}

describe('a fight', () => {
  // §6: every exercise of a round, then the next round, each set done when the player says so.
  it('goes set by set, round by round, and ends with its result', async () => {
    const { storage } = started({
      mode: 'fight',
      exercises: [
        { ...pushUps, sets: [10, 12] },
        { ...squats, sets: [15, 20] },
      ],
    });
    const { user, analytics } = renderKozak('/fight/battle', { storage });
    const view = await battle();

    expect(view.dialog.getByText('2 вправи · 2 раунди')).toBeTruthy();
    const steps: (string | null | undefined)[][] = [];

    for (let set = 0; set < 4; set += 1) {
      steps.push([view.set(), view.exercise(), view.reps()]);
      await user.click(view.dialog.getByRole('button', { name: 'Підхід виконано' }));
    }

    expect(steps).toEqual([
      ['1 / 2', 'Відтискання', '10'],
      ['1 / 2', 'Присідання', '15'],
      ['2 / 2', 'Відтискання', '12'],
      ['2 / 2', 'Присідання', '20'],
    ]);
    expect(await view.dialog.findByText('Бій завершено')).toBeTruthy();
    expect(view.dialog.getByText('57 з 57 повторень')).toBeTruthy();
    expect(view.score()).toBe('виграно 2, програно 0');

    await user.click(view.dialog.getByRole('button', { name: 'Завершити бій' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Бій виграно' })).toBeTruthy();
    expect(storage.gameSessions.fight.load()).toBeNull();
    expect((await storage.attempts.game('UTC')).fights).toEqual({ wins: 1, draws: 0, losses: 0 });
    expect(analytics.events).toEqual([{ name: 'workout_completed', mode: 'fight', outcome: 'win' }]);
  });

  // §6.4: a set takes the repetitions the player did; one short of the plan loses its round, and
  // as many rounds lost as won is a draw.
  it('counts the repetitions done and ends in a draw', async () => {
    const { storage } = started({ mode: 'fight', exercises: [{ ...pushUps, sets: [10, 12] }] });
    const { user, analytics } = renderKozak('/fight/battle', { storage });
    const view = await battle();
    const field = () => view.dialog.getByRole('spinbutton', { name: 'Відтискання: зроблено повторів' });

    expect(view.score()).toBe('виграно 0, програно 0');
    await user.click(view.dialog.getByRole('button', { name: 'Більше повторів' }));
    await user.click(view.dialog.getByRole('button', { name: 'Більше повторів' }));

    expect(view.reps()).toBe('12');
    expect(view.dialog.getByText('План: 10 · на 2 більше')).toBeTruthy();

    await user.click(view.dialog.getByRole('button', { name: 'Підхід виконано' }));

    expect(view.score()).toBe('виграно 1, програно 0');
    expect(view.dialog.getByText('12 з 22')).toBeTruthy();
    // The next set starts from its own plan; a number typed in counts as well.
    expect(view.reps()).toBe('12');
    await user.clear(field());
    await user.type(field(), '9');
    expect(view.dialog.getByText('План: 12 · на 3 менше')).toBeTruthy();
    await user.click(view.dialog.getByRole('button', { name: 'Підхід виконано' }));

    expect(await view.dialog.findByText('Бій завершено')).toBeTruthy();
    expect(view.dialog.getByText('21 з 22 повторень')).toBeTruthy();
    expect(view.score()).toBe('виграно 1, програно 1');

    await user.click(view.dialog.getByRole('button', { name: 'Завершити бій' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Сили рівні' })).toBeTruthy();
    expect((await storage.attempts.game('UTC')).fights).toEqual({ wins: 0, draws: 1, losses: 0 });
    expect(analytics.events).toEqual([{ name: 'workout_completed', mode: 'fight', outcome: 'draw' }]);
  });

  // §6.4: every exercise of a round counts apart: one set won and one short draw the round.
  it('scores a drawn round', async () => {
    const { storage } = started({ mode: 'fight', exercises: [{ ...pushUps, sets: [5] }, { ...squats, sets: [10] }] });
    const { user } = renderKozak('/fight/battle', { storage });
    const view = await battle();

    await user.click(view.dialog.getByRole('button', { name: 'Більше повторів' }));
    await user.click(view.dialog.getByRole('button', { name: 'Підхід виконано' }));
    await user.click(view.dialog.getByRole('button', { name: 'Менше повторів' }));
    await user.click(view.dialog.getByRole('button', { name: 'Підхід виконано' }));

    expect(await view.dialog.findByText('Бій завершено')).toBeTruthy();
    expect(view.score()).toBe('виграно 0, програно 0, 1 нічия');
    expect(view.scoreShown()).toBe('0 : 0 · 1 нічия');
  });

  // The repetitions stay within the limits: none at all, and the arrows of a keyboard step by one.
  it('keeps the repetitions done within the limits', async () => {
    const { storage } = started({ mode: 'fight', exercises: [{ ...pushUps, sets: [1] }] });
    const { user } = renderKozak('/fight/battle', { storage });
    const view = await battle();
    const less = view.dialog.getByRole('button', { name: 'Менше повторів' });

    await user.click(less);

    expect(view.reps()).toBe('0');
    expect(less).toHaveProperty('disabled', true);

    await user.click(view.dialog.getByRole('spinbutton', { name: 'Відтискання: зроблено повторів' }));
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}{ArrowDown}');

    expect(view.reps()).toBe('2');
  });

  // A reload in the middle of a fight continues it.
  it('continues where it stopped', async () => {
    const { storage } = started();
    const view = renderKozak('/fight/battle', { storage });
    await view.user.click((await battle()).dialog.getByRole('button', { name: 'Підхід виконано' }));
    view.unmount();

    renderKozak('/fight/battle', { storage });
    const again = await battle();

    expect([again.set(), again.exercise(), again.reps()]).toEqual(['1 / 3', 'Присідання', '15']);
  });

  // §6, §24.6: leaving a fight loses it, so the game asks first.
  it('is lost by a retreat', async () => {
    const { storage, session } = started();
    const { user } = renderKozak('/fight/battle', { storage });
    const view = await battle();

    await user.click(view.dialog.getByRole('button', { name: 'Завершити' }));
    const question = within(screen.getByRole('dialog', { name: 'Відступити з бою?' }));
    expect(question.getByText(/^Гра зарахує поразку за будь-якого рахунку/)).toBeTruthy();
    await user.click(question.getByRole('button', { name: 'Продовжити бій' }));

    expect(storage.gameSessions.fight.load()).toEqual(session);

    await user.click(view.dialog.getByRole('button', { name: 'Завершити' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Відступити з бою?' })).getByRole('button', { name: 'Відступити' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Бій програно' })).toBeTruthy();
    expect((await storage.attempts.game('UTC')).fights.losses).toBe(1);
  });

  // §24.13: the set that takes a goal to its target says so at once, in a toast in the battle.
  it('says in a toast that a set has reached a goal', async () => {
    const { storage } = started({
      mode: 'fight',
      exercises: [
        { ...pushUps, sets: [10, 12] },
        { ...squats, sets: [15, 20] },
      ],
    });
    // The test clock starts on October 30, a day after the goals.
    await storage.goals.save(newGoal(newId(), [pushUps], 20, new Date('2026-10-29T10:00:00.000Z')));
    await storage.goals.save(newGoal(newId(), [squats], 1000, new Date('2026-10-29T10:00:00.000Z')));
    const { user } = renderKozak('/fight/battle', { storage });
    const view = await battle();
    const done = () => user.click(view.dialog.getByRole('button', { name: 'Підхід виконано' }));
    const toasts = () => [...document.querySelectorAll('.toast')].map(({ textContent }) => textContent);

    // Push-ups 10 and squats 15: short of the goal.
    await done();
    await done();
    expect(toasts()).toEqual([]);

    // Push-ups 12 reach 22 of 20.
    await done();
    await waitFor(() => expect(toasts()).toEqual(['Ціль досягнутоВідтискання: 20 повторень.']));
    // It stands in the battle, which leaves the page behind it inert.
    expect(document.querySelector('.k-battle .toasts .toast')).not.toBeNull();

    await done();
    expect(await view.dialog.findByText('Бій завершено')).toBeTruthy();
    expect(toasts()).toEqual(['Ціль досягнутоВідтискання: 20 повторень.']);
  });

  // A fight of many sets shows them as one bar.
  it('shows a long fight as one bar', async () => {
    const exercises = [pushUps, squats, { id: 'burpees', name: 'Бурпі' }, { id: 'lunges', name: 'Випади' }];
    const { storage } = started({ mode: 'fight', exercises: exercises.map((exercise) => ({ ...exercise, sets: Array.from({ length: 10 }, () => 5) })) });
    renderKozak('/fight/battle', { storage });
    const view = await battle();

    expect(view.dialog.getByRole('progressbar', { name: 'Підходи' }).classList.contains('k-battle__bar')).toBe(true);
  });
});
