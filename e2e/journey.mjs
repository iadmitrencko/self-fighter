// Draws the pictures of the journey «Січ» (§24.5): `make journey`. The cards of the campaigns
// (journey/campaigns.mjs), the scenes of its battles (journey/battles.mjs) and the maps of the
// campaigns and their stages (journey/maps.mjs) go to frontend/src/app/kozak/art as WebP, which the
// journey and the landing show. `node journey.mjs maps stage-forest-ravens-1` draws one picture of a
// kind. They are drafts: the pictures in the game are the owner's, painted over them with the same
// names, sizes and places of the roads and things, and this overwrites them. Like portraits.mjs it
// is no test: it only lives next to the end-to-end tests for their browser.
import { chromium } from '@playwright/test';
import { BATTLES } from './journey/battles.mjs';
import { CAMPAIGNS } from './journey/campaigns.mjs';
import { drawScenes } from './journey/kit.mjs';
import { drawMaps } from './journey/maps.mjs';

const root = new URL('../', import.meta.url);
const [kind, only] = process.argv.slice(2);
const pick = (scenes) => scenes.filter(({ name }) => only === undefined || name === only);
const browser = await chromium.launch();

try {
  const page = await browser.newPage({ deviceScaleFactor: 2 });

  if (kind === undefined || kind === 'campaigns') {
    await drawScenes(page, root, 'frontend/src/app/kozak/art/campaign', pick(CAMPAIGNS));
    console.log('Drawn: the campaigns of the journey');
  }
  if (kind === undefined || kind === 'battles') {
    await drawScenes(page, root, 'frontend/src/app/kozak/art/battle', pick(BATTLES));
    console.log('Drawn: the battles of the journey');
  }
  if (kind === undefined || kind === 'maps') {
    await drawMaps(browser, root, only);
    console.log('Drawn: the maps of the journey');
  }
} finally {
  await browser.close();
}
