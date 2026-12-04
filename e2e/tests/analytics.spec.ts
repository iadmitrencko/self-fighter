import { expect, test, type Page } from '@playwright/test';
import { anotherDevice, expectAccessible, googleAccount, playFight, repeatFight, signIn } from './helpers';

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

// §19, §22: the analytics count a signed-in player, and the way in says so before the first fight.
test('the battles of a player reach the numbers of the server', async ({ page }) => {
  const events = sentEvents(page);
  const taken = takenEvents(page);

  await page.goto('/game/fight');
  await expect(page.getByText(/^Гра рахує старти й завершення боїв/)).toBeVisible();
  await signIn(page);
  await playFight(page);
  await repeatFight(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Бій виграно');

  const sent = ['workout_completed', 'workout_completed', 'workout_repeated', 'workout_started', 'workout_started'];
  await expect.poll(() => events.toSorted()).toEqual(sent);
  // The server takes every one of them; PHPUnit checks that it names the user.
  await expect.poll(() => taken.toSorted()).toEqual(sent);
});

// §18 «Пошук і приватність», §22: the player turns the analytics off in the settings, the choice holds
// on every browser of the account, and the game works as before.
test('a player who turned the analytics off is counted on no browser', async ({ page, browser }, testInfo) => {
  const account = googleAccount();
  const events = sentEvents(page);

  await page.goto('/game/settings');
  await signIn(page, account);
  await expect(page.getByText('Зараз аналітика рахує твої бої.')).toBeVisible();
  await page.getByRole('button', { name: 'Вимкнути аналітику' }).click();

  await expect(page.getByText('Аналітику вимкнено: гра не надсилає жодної події.')).toBeVisible();
  await expectAccessible(page);

  await playFight(page);
  await repeatFight(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Бій виграно');
  // A request started before the reload would show by now.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Бій виграно');
  expect(events).toEqual([]);

  // Whatever a browser still sends, the server counts nothing.
  const refused = await page.evaluate(async () => {
    const response = await fetch('/api/v1/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'workout_started', mode: 'fight' }),
    });

    return response.status;
  });
  expect(refused).toBe(409);

  const laptop = await anotherDevice(browser, testInfo);
  const laptopEvents = sentEvents(laptop);
  await laptop.goto('/game/settings');
  await signIn(laptop, account);

  await expect(laptop.getByText('Аналітику вимкнено: гра не надсилає жодної події.')).toBeVisible();
  await playFight(laptop);
  await laptop.reload();
  await expect(laptop.getByRole('heading', { level: 1 })).toHaveText('Бій виграно');
  expect(laptopEvents).toEqual([]);
});
