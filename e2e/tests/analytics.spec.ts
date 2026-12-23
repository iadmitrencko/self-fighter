import { expect, test, type Page } from '@playwright/test';
import { playFight, repeatFight, signIn } from './helpers';

// The names of the events this page sends to the server, in the order the browser sends them.
function sentEvents(page: Page): string[] {
  const names: string[] = [];

  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/v1/events') {
      names.push((request.postDataJSON() as { name: string }).name);
    }
  });

  return names;
}

// The names of the events the server took, in the order it answered.
function takenEvents(page: Page): string[] {
  const names: string[] = [];

  page.on('response', (response) => {
    if (new URL(response.url()).pathname === '/api/v1/events' && response.ok()) {
      names.push((response.request().postDataJSON() as { name: string }).name);
    }
  });

  return names;
}

// §19, §22: the analytics count a signed-in player.
test('the battles of a player reach the numbers of the server', async ({ page }) => {
  const events = sentEvents(page);
  const taken = takenEvents(page);

  await page.goto('/game/fight');
  await signIn(page);
  await playFight(page);
  await repeatFight(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Бій виграно');

  const sent = ['workout_completed', 'workout_completed', 'workout_repeated', 'workout_started', 'workout_started'];
  await expect.poll(() => events.toSorted()).toEqual(sent);
  // The server takes every one of them; PHPUnit checks that it names the user.
  await expect.poll(() => taken.toSorted()).toEqual(sent);
});
