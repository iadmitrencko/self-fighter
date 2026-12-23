import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, finishSets, googleAccount, openSection, openSignedIn, playFight, signIn } from './helpers';

interface GameRecord {
  fights: { wins: number; draws: number; losses: number };
  campaign: { wins: number; draws: number; losses: number };
  passed: string[];
  energy: { fight: string | null; campaign: string | null };
}

async function gameRecord(page: Page): Promise<GameRecord | null> {
  const response = await page.request.get('/api/v1/game');

  return response.ok() ? ((await response.json()) as GameRecord) : null;
}

// §24: the cossack game opens from the header, and its first level is played to the end.
test('the first level of the journey is won and brings glory', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('banner').getByRole('link', { name: 'Грати' }).click();

  // §23.1: the game needs an account, so it asks to sign in and comes back to the cossack.
  await expect(page.getByRole('heading', { level: 1, name: 'Увійди, щоб грати' })).toBeVisible();
  await expectAccessible(page);
  await signIn(page, googleAccount(''));

  await expect(page.getByRole('heading', { level: 1, name: 'Звання: Джура' })).toBeVisible();
  // §24.11: a cossack without a name asks the player for one over the rank.
  await expect(page.getByText('Як звати тебе, козаче? Напиши своє ім’я.')).toBeVisible();
  await expectAccessible(page);

  // §24.2: the next rank leads to all the ranks and what brings glory.
  await page.getByRole('link', { name: /^Ще 10 слави до звання\s«Заставний»$/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Звання', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Як здобути славу' })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('navigation', { name: 'Розділи гри' }).getByRole('link', { name: 'Похід' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Похід «Січ»' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('article').filter({ hasText: 'Лісові круки' }).getByRole('link', { name: 'Вирушити в кампанію' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Лісові круки' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Відкрити етап' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Перші сліди' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Перейти до випробування' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Перше випробування' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Почати випробування' }).click();

  const battle = page.getByRole('dialog', { name: 'Перше випробування' });
  await expect(battle).toBeVisible();
  await expectAccessible(page);

  for (let set = 0; set < 3; set += 1) {
    await battle.getByRole('button', { name: 'Підхід виконано' }).click();
  }
  await expect(battle.getByText('Усі підходи виконано')).toBeVisible();
  await battle.getByRole('button', { name: 'Завершити бій' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Розбійника схоплено' })).toBeVisible();
  await expectAccessible(page);
  await expect.poll(async () => (await gameRecord(page))?.passed).toEqual(['forest-ravens/1/1']);

  // §24.1: the history is a section of the game and names the level.
  await openSection(page, 'Історія');
  await expect(page.getByRole('heading', { level: 1, name: 'Історія' })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Перше випробування Перемога Похід/ })).toBeVisible();
  await expectAccessible(page);

  // §24.1: the data of the player waits in the menu of the player.
  await openSection(page, 'Налаштування');
  await expect(page.getByRole('heading', { level: 1, name: 'Налаштування' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Видалити всі дані' })).toBeVisible();
  await expectAccessible(page);
  // §24.11: the player names the cossack.
  await page.getByRole('textbox', { name: 'Ім’я або псевдонім козака' }).fill('Іван Сірко');
  await page.getByRole('button', { name: 'Зберегти' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Ім’я козака збережено.' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Розділи гри' }).getByRole('link', { name: 'Козак' }).click();
  // Chromium puts a space after the block of the name, before its hidden comma; a screen reader keeps quiet about it.
  await expect(page.getByRole('heading', { level: 1, name: /^Іван Сірко ?, Звання: Джура$/ })).toBeVisible();
  // A cossack with a name is not asked for one again.
  await expect(page.getByText('Як звати тебе, козаче?')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /^Ще 8 слави до звання\s«Заставний»$/ })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Поступ до звання «Заставний»' })).toHaveAttribute('aria-valuenow', '2');
  await expect(page.getByRole('region', { name: 'Бойовий рахунок' }).getByRole('listitem')).toHaveText(['1 перемога', '0 нічиїх', '0 поразок']);
  // §24.10: the level brought three pull-ups, one in each set, today; §24.12: and the first day of a run.
  await expect(page.getByRole('table', { name: 'Статистика' }).getByRole('row', { name: /^Підтягування/ }).getByRole('cell')).toHaveText(['1', '3', '3']);
  await expect(page.getByText('1 день поспіль')).toBeVisible();
  // §24.10: the exercise chosen in the table takes the chart to itself, named on a pill over it.
  const pullUps = page.getByRole('table', { name: 'Статистика' }).getByRole('button', { name: 'Підтягування' });
  await pullUps.click();
  await expect(pullUps).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('region', { name: 'Останні 7 днів' }).getByRole('button', { name: 'Прибрати вправу Підтягування з графіка' })).toBeVisible();
  await expectAccessible(page);
});

// §24.5: «Чорний прапор» opens beside «Лісові круки», with its own maps and levels.
test('the campaign «Чорний прапор» leads to its first level', async ({ page }) => {
  await openSignedIn(page, '/game/journey');
  await page.getByRole('article').filter({ hasText: 'Чорний прапор' }).getByRole('link', { name: 'Вирушити в кампанію' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Чорний прапор' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Відкрити етап' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Перші напади' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Перейти до випробування' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Сліди на дорозі' })).toBeVisible();
  await expect(page.getByText('Схема 1-1-2 · 3 підходи')).toBeVisible();
  await expectAccessible(page);
});

// §24.5: «Степові вовки» opens beside the other campaigns, with the maps of the Wild Field.
test('the campaign «Степові вовки» leads to its first level', async ({ page }) => {
  await openSignedIn(page, '/game/journey');
  await page.getByRole('article').filter({ hasText: 'Степові вовки' }).getByRole('link', { name: 'Вирушити в кампанію' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Степові вовки' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Відкрити етап' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Перші сліди' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Перейти до випробування' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Покинутий віз' })).toBeVisible();
  await expect(page.getByText('Схема 2-3-3 · 3 підходи')).toBeVisible();
  await expectAccessible(page);
});

// §24.5: a retreat loses the level and keeps it open for another try.
test('a retreat from a level is a defeat', async ({ page }) => {
  await openSignedIn(page, '/game/journey/forest-ravens/1/1');
  await page.getByRole('button', { name: 'Почати випробування' }).click();

  const battle = page.getByRole('dialog', { name: 'Перше випробування' });
  await battle.getByRole('button', { name: 'Підхід виконано' }).click();
  await battle.getByRole('button', { name: 'Завершити' }).click();
  await page.getByRole('dialog', { name: 'Відступити з бою?' }).getByRole('button', { name: 'Відступити' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Цього разу ворог устояв' })).toBeVisible();
  await expectAccessible(page);
  await expect.poll(async () => (await gameRecord(page))?.campaign).toEqual({ wins: 0, draws: 0, losses: 1 });
  await expect(page.getByRole('link', { name: 'Спробувати ще раз' })).toBeVisible();
});

// §6, §24.6: a fight is put together freely, takes energy and brings glory.
test('a fight of the game spends energy and brings glory', async ({ page }) => {
  await openSignedIn(page, '/game/fight');
  await expect(page.getByRole('heading', { level: 1, name: /^Бій із / })).toBeVisible();
  await expectAccessible(page);

  // The briefing leads to the editor, and «Готово» back.
  await page.getByRole('link', { name: 'Змінити бій' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Склади бій' })).toBeVisible();
  const first = page.getByRole('spinbutton', { name: 'Відтискання, раунд 1' });
  await expect(first).toHaveValue('10');
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Прибрати вправу Присідання' }).click();
  await page.getByRole('button', { name: 'Прибрати останній раунд' }).click();
  await page.getByRole('button', { name: 'Прибрати останній раунд' }).click();
  // «+» and «−» open around a cell that takes the focus.
  await first.click();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Більше: Відтискання, раунд 1' }).click();
  await expect(first).toHaveValue('11');
  await expect(first).toBeFocused();
  await expect(page.getByText('1 вправа · 1 раунд · 11 повторів')).toBeVisible();
  await page.getByRole('link', { name: 'Готово' }).click();

  await expect(page.getByRole('region', { name: 'План бою' }).getByRole('listitem')).toHaveText(['Раунд 1Відтискання 11']);
  await page.getByRole('button', { name: /^До бою/ }).click();

  const battle = page.getByRole('dialog', { name: 'Бій' });
  await expect(battle.getByText('1 вправа · 1 раунд')).toBeVisible();
  await expectAccessible(page);
  await finishSets(page);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Бій виграно');
  await expect(page.getByText('+1', { exact: true })).toBeVisible();
  await expectAccessible(page);
  await expect.poll(async () => (await gameRecord(page))?.fights).toEqual({ wins: 1, draws: 0, losses: 0 });
});

// §24.13: the section «Цілі» sets a goal, every fight brings it the repetitions of its exercises up
// to its target, the set that reaches it says so in a toast, and the screen of the cossack keeps the
// goals in progress.
test('a goal counts the repetitions of the fights up to its target', async ({ page }) => {
  await openSignedIn(page, '/game');
  const card = page.getByRole('region', { name: 'Цілі', exact: true });
  await card.getByRole('link', { name: 'Постав собі ціль' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Цілі' })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Додати ціль' }).click();
  const dialog = page.getByRole('dialog', { name: 'Нова ціль' });
  await dialog.getByRole('textbox', { name: 'Скільки повторень' }).fill('50');
  await dialog.getByRole('checkbox', { name: 'Відтискання' }).check();
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Додати ціль' }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { level: 3, name: 'Відтискання' })).toBeVisible();
  await expect(page.locator('.k-goal__count')).toHaveText('0 з 50 повторень');
  await expectAccessible(page);

  // The fight the hall offers a new player: push-ups and squats, 10 of each in 3 rounds.
  await playFight(page);
  await openSection(page, 'Козак');
  await expect(card.locator('.k-goal__count')).toHaveText('30 з 50 повторень');

  // The push-ups of the second round reach 50, and the battle says so at once.
  await page.goto('/game/fight');
  await page.getByRole('button', { name: /^До бою/ }).click();
  const battle = page.getByRole('dialog', { name: 'Бій' });
  for (let set = 0; set < 3; set += 1) {
    await battle.getByRole('button', { name: 'Підхід виконано' }).click();
  }
  const toast = battle.getByRole('status').filter({ hasText: 'Ціль досягнуто' });
  await expect(toast).toHaveText(/Відтискання: 50 повторень\./);
  // axe reads the colours once the toast has faded in.
  await expect(toast).toHaveCSS('opacity', '1');
  await expectAccessible(page);
  for (let set = 0; set < 3; set += 1) {
    await battle.getByRole('button', { name: 'Підхід виконано' }).click();
  }
  await battle.getByRole('button', { name: 'Завершити бій' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Бій виграно');

  // The cossack keeps the goals in progress; the section keeps the one reached, at its target.
  await openSection(page, 'Козак');
  await expect(card.getByText(/^Усі цілі досягнуто/)).toBeVisible();
  await openSection(page, 'Цілі');
  await page.getByRole('radio', { name: 'Досягнуті' }).check();
  await expect(page.locator('.k-goal__count')).toHaveText('50 з 50 повторень');
  await expect(page.locator('.k-goal .k-badge')).toHaveText('Досягнуто');
  await expectAccessible(page);
});

// §6.6: «Набір кількості»: the player sets how many repetitions of each exercise to reach, writes
// down every set, of any exercise still short of its count, and wins once every count is reached.
// The editor then opens the kind chosen last.
test('a fight of «набір кількості» is won once every count is reached', async ({ page }) => {
  await openSignedIn(page, '/game/fight/edit');
  await page.getByRole('radio', { name: 'Набір кількості' }).check();
  // The counts start from the fight of the hall: push-ups and squats, 10 of each in 3 rounds.
  await expect(page.getByRole('spinbutton', { name: 'Присідання: скільки набрати' })).toHaveValue('30');
  await page.getByRole('spinbutton', { name: 'Відтискання: скільки набрати' }).fill('20');
  await page.getByRole('spinbutton', { name: 'Присідання: скільки набрати' }).fill('15');
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Готово' }).click();
  await expect(page.getByText('Набір кількості · 2 вправи · 35 повторень')).toBeVisible();
  await page.getByRole('button', { name: /^До бою/ }).click();

  const battle = page.getByRole('dialog', { name: 'Бій' });
  const reps = (exercise: string) => battle.getByRole('spinbutton', { name: `${exercise}: зроблено повторів` });
  // The player picks the exercise of the set; 10 repetitions are offered.
  await battle.getByRole('radio', { name: /^Присідання/ }).check();
  await expect(reps('Присідання')).toHaveValue('10');
  await expect(battle.getByText('Лишилося 15')).toBeVisible();
  await expectAccessible(page);
  await battle.getByRole('button', { name: 'Підхід виконано' }).click();

  // The exercise with fewer sets comes next, and a set may reach its whole count.
  await reps('Відтискання').fill('20');
  await expect(battle.getByText('Цим підходом кількість набрано')).toBeVisible();
  await battle.getByRole('button', { name: 'Підхід виконано' }).click();
  await expect(battle.getByRole('radio', { name: /^Відтискання/ })).toBeDisabled();

  // The last set offers what is left of the count.
  await expect(reps('Присідання')).toHaveValue('5');
  await battle.getByRole('button', { name: 'Підхід виконано' }).click();
  await expect(battle.getByText('Кількість набрано', { exact: true })).toBeVisible();
  await battle.getByRole('button', { name: 'Завершити бій' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Бій виграно');
  const squats = page.getByRole('region', { name: 'Підходи кожної вправи' }).getByRole('listitem').filter({ hasText: 'Присідання' });
  await expect(squats).toContainText('15 з 15');
  await expect(squats).toContainText('10 · 5');
  await expectAccessible(page);
  await expect.poll(async () => (await gameRecord(page))?.fights).toEqual({ wins: 1, draws: 0, losses: 0 });

  await page.goto('/game/fight/edit');
  await expect(page.getByRole('radio', { name: 'Набір кількості' })).toBeChecked();
  await expect(page.getByRole('spinbutton', { name: 'Присідання: скільки набрати' })).toHaveValue('15');
});

// §24.14: a daily goal is a fight to win on chosen days of the week. Its fight starts straight from
// the goal, a win wins the day, and the fight of the player stays as it was.
test('a daily goal is won by winning its fight on one of its days', async ({ page }) => {
  await openSignedIn(page, '/game/goals');
  await page.getByRole('link', { name: 'Ціль на день', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Нова ціль на день' })).toBeVisible();
  // A new daily goal asks for every day until the player leaves some out.
  await expect(page.getByRole('checkbox', { name: 'неділя' })).toBeChecked();
  await page.getByRole('radio', { name: 'Набір кількості' }).check();
  await page.getByRole('button', { name: 'Прибрати вправу Присідання' }).click();
  await page.getByRole('spinbutton', { name: 'Відтискання: скільки набрати' }).fill('15');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Додати ціль' }).click();

  const goals = page.getByRole('region', { name: 'Цілі на день' });
  await expect(goals.getByRole('heading', { level: 3, name: 'Відтискання' })).toBeVisible();
  await expect(goals.getByText('Бій заплановано на сьогодні')).toBeVisible();
  await expectAccessible(page);
  await goals.getByRole('button', { name: /^До бою/ }).click();

  const battle = page.getByRole('dialog', { name: 'Бій' });
  await battle.getByRole('spinbutton', { name: 'Відтискання: зроблено повторів' }).fill('15');
  await battle.getByRole('button', { name: 'Підхід виконано' }).click();
  await battle.getByRole('button', { name: 'Завершити бій' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Бій виграно');
  await expect(page.getByText('Ціль на день виконано.')).toBeVisible();
  await expectAccessible(page);

  await openSection(page, 'Козак');
  await expect(page.getByRole('region', { name: 'Цілі на день' }).getByText('Сьогодні виконано')).toBeVisible();
  await expectAccessible(page);
  await page.goto('/game/fight/edit');
  await expect(page.getByRole('radio', { name: 'Раунди' })).toBeChecked();
});

// §6.4: a set takes the repetitions done, and as many rounds won as lost is a draw.
test('a fight with as many rounds won as lost is a draw', async ({ page }) => {
  await openSignedIn(page, '/game/fight/edit');
  await page.getByRole('button', { name: 'Прибрати вправу Присідання' }).click();
  await page.getByRole('button', { name: 'Прибрати останній раунд' }).click();
  await page.getByRole('link', { name: 'Готово' }).click();
  await page.getByRole('button', { name: /^До бою/ }).click();

  const battle = page.getByRole('dialog', { name: 'Бій' });
  await battle.getByRole('button', { name: 'Більше повторів' }).click();
  await expect(battle.getByText('План: 10 · на 1 більше')).toBeVisible();
  await battle.getByRole('button', { name: 'Підхід виконано' }).click();
  await expect(battle.getByText('виграно 1, програно 0')).toBeAttached();
  await battle.getByRole('spinbutton', { name: 'Відтискання: зроблено повторів' }).fill('7');
  await expect(battle.getByText('План: 10 · на 3 менше')).toBeVisible();
  await expectAccessible(page);
  await battle.getByRole('button', { name: 'Підхід виконано' }).click();
  await expect(battle.getByText('Бій завершено')).toBeVisible();
  await battle.getByRole('button', { name: 'Завершити бій' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Сили рівні');
  await expect(page.getByRole('region', { name: 'Підходи бою' }).getByText('Раунд 2: 7 з 10, менше плану')).toBeAttached();
  await expectAccessible(page);
  await expect.poll(async () => (await gameRecord(page))?.fights).toEqual({ wins: 0, draws: 1, losses: 0 });
});
