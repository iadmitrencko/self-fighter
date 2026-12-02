import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { CampaignId } from '../../../domain/kozak/journey';
import { CampaignSketch, TALL, WIDE } from './CampaignMap';
import { StageSketch } from './StageMap';

/*
 * The maps of the journey are pictures `make journey` paints (e2e/journey/maps.mjs) from the sketches
 * of their land in flat colours (art/sketch): the forests, waters, roads and camps the code of the
 * maps draws. This test keeps the sketches the same as the code. When the land of a map changes,
 * `npx vitest run -u` writes its sketch anew, and `make journey` paints the picture again.
 */
const SKETCHES = './sketch';
const BANDS: readonly CampaignId[] = ['forest-ravens', 'black-flag', 'steppe-wolves'];

const sketches: readonly (readonly [string, ReactElement])[] = [
  ...BANDS.flatMap((campaign) => [
    [`${campaign}-wide`, <CampaignSketch campaign={campaign} layout={WIDE} />] as const,
    [`${campaign}-tall`, <CampaignSketch campaign={campaign} layout={TALL} />] as const,
  ]),
  ...BANDS.flatMap((campaign) =>
    Array.from({ length: 10 }, (_, index) => [`${campaign}-${index + 1}`, <StageSketch campaign={campaign} stage={index + 1} />] as const),
  ),
];

describe('the sketches of the maps', () => {
  it.each(sketches)('keeps the sketch of %s', async (name, sketch) => {
    // A prefix of its own keeps the patterns of a sketch apart.
    const markup = renderToStaticMarkup(sketch, { identifierPrefix: `${name}-` });

    await expect(`${markup}\n`).toMatchFileSnapshot(`${SKETCHES}/${name}.svg`);
  });
});
