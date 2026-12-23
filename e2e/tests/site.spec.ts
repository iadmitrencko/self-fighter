import { expect, test } from '@playwright/test';
import { expectAccessible, signIn } from './helpers';

// §18 «Продукт»: the landing tells what the cossack game is, and the game opens after signing in with Google.
test('the landing explains the game and leads into it', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Від джури до гетьмана – підхід за підходом.');
  await expect(page.locator('#game h3')).toHaveText(['Бій', 'Похід «Січ»', 'Слава й звання', 'Енергія']);
  await expectAccessible(page);

  await page.getByRole('main').getByRole('link', { name: 'Почати бій' }).first().click();

  // §23.1: the game needs an account; Google brings the browser back to the briefing of a fight.
  await expect(page).toHaveURL('/game/fight');
  await signIn(page);
  // §24.1, §24.6: everything is made for the game, so a workout starts with the briefing of a fight
  // against a foe of the era, whoever chance brings.
  await expect(page.getByRole('heading', { level: 1, name: /^Бій із / })).toBeVisible();
  // §6: the briefing offers a fight of the ready-made exercises at once.
  await expect(page.getByRole('region', { name: 'План бою' }).getByRole('listitem')).toHaveText([
    'Раунд 1Відтискання 10Присідання 10',
    'Раунд 2Відтискання 10Присідання 10',
    'Раунд 3Відтискання 10Присідання 10',
  ]);
  await expect(page.getByRole('button', { name: /^До бою/ })).toBeEnabled();
  await expectAccessible(page);
});

test('the two landing introductions fit on one line on desktop and wrap on phones', async ({ page, isMobile }) => {
  await page.goto('/');
  const leads = page.locator('.landing-hero__lead, #game .landing-head__lead');
  await expect(leads).toHaveCount(2);
  await page.evaluate(() => document.fonts.ready);

  for (const lead of await leads.all()) {
    const layout = await lead.evaluate((el) => ({
      wraps: el.clientHeight > Math.ceil(parseFloat(getComputedStyle(el).lineHeight)),
      overflows: el.scrollWidth > el.clientWidth,
    }));
    expect(layout).toEqual({ wraps: isMobile, overflows: false });
  }
});

test('an address the game does not have is a real 404', async ({ page }) => {
  const response = await page.goto('/game/unknown');

  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'Сторінку не знайдено' })).toBeVisible();
  await expectAccessible(page);
});

// The pages about the game share their header and lead into it; the game has a header of its own
// (§24.1). Every page has the same footer, and every screen of the game leads back by itself.
test('the game has a header of its own, the footer is everywhere and screens lead back', async ({ page }) => {
  await page.goto('/game');
  await signIn(page);
  await page.goto('/');
  const footer = await page.locator('footer.site-footer').innerHTML();
  // The header has one way into the game, a phone included: to the cossack.
  await expect(page.getByRole('banner').getByRole('link', { name: 'Грати' })).toHaveAttribute('href', '/game');

  // The footer leads into the game too. The history and the settings are sections of the game, so the
  // game itself leads there (§24.1).
  await page.getByRole('contentinfo').getByRole('link', { name: 'Гра', exact: true }).click();

  await expect(page).toHaveURL('/game');
  await expect(page.getByRole('heading', { level: 1, name: /Звання: Джура$/ })).toBeVisible();
  expect(await page.locator('footer.site-footer').innerHTML()).toBe(footer);
  // Inside the game the header tells the energy of the cossack and repeats none of its sections.
  const banner = page.getByRole('banner');
  await expect(banner.getByRole('link', { name: 'Енергія боїв: 10 з 10' })).toBeVisible();
  await expect(banner.getByRole('link', { name: 'Енергія походу: 6 з 6' })).toBeVisible();
  await expect(banner.getByRole('link', { name: 'Грати' })).toHaveCount(0);
  await expectAccessible(page);

  await banner.getByRole('link', { name: 'Енергія боїв: 10 з 10' }).click();
  await expect(page).toHaveURL('/game/fight');
  // The cossack is a section of the game, and the logo leads home as on every page.
  await page.getByRole('navigation', { name: 'Розділи гри' }).getByRole('link', { name: 'Козак' }).click();
  await expect(page).toHaveURL('/game');
  // The header of the game is the band of the site, so its logo and its divider stay in place from page
  // to page, a phone included.
  const logo = banner.getByRole('link', { name: 'Self-Fighter' });
  const band = async () => ({
    logo: await logo.boundingBox(),
    divider: await banner.evaluate((header) => header.getBoundingClientRect().bottom),
  });
  const inGame = await band();
  await logo.click();
  await expect(page).toHaveURL('/');
  await expect(banner.getByRole('link', { name: 'Грати' })).toBeVisible();
  expect(await band()).toEqual(inGame);
});
