import type { CSSProperties } from 'react';
import type { CampaignId } from '../../../domain/kozak/journey';

/*
 * The pictures of the journey (§24.5) by the names `make journey` gives them (e2e/journey.mjs): the
 * cards of the campaigns and the scenes of their battles. The landing shows the cards as well.
 */
const CAMPAIGNS = import.meta.glob<string>('./campaign/*.webp', { eager: true, import: 'default' });
const BATTLES = import.meta.glob<string>('./battle/*.webp', { eager: true, import: 'default' });

function file(files: Readonly<Record<string, string>>, path: string): string {
  const url = files[`./${path}.webp`];

  if (url === undefined) {
    throw new Error(`${path}.webp is missing: make journey draws it.`);
  }

  return url;
}

interface PictureProps {
  readonly files: Readonly<Record<string, string>>;
  readonly path: string;
  // The two widths it is drawn in and its height at the larger one.
  readonly widths: readonly [number, number];
  readonly height: number;
  readonly sizes: string;
  readonly className: string;
  readonly label: string;
  readonly style?: CSSProperties;
}

// A picture in two widths; its box crops it like a photo (kozak.css).
function Picture({ files, path, widths: [small, large], height, sizes, className, label, style }: PictureProps) {
  return (
    <img
      className={className}
      src={file(files, `${path}-${large}`)}
      srcSet={`${file(files, `${path}-${small}`)} ${small}w, ${file(files, `${path}-${large}`)} ${large}w`}
      sizes={sizes}
      width={large}
      height={height}
      alt={label}
      decoding="async"
      style={style}
    />
  );
}

// Where a small square of a campaign looks: its band, its wolf, its nest, its King.
const FOCUS: Readonly<Record<CampaignId, string>> = {
  'black-flag': '50% 50%',
  'steppe-wolves': '62% 50%',
  'forest-ravens': '73% 50%',
  'final-battle': '50% 50%',
};

/**
 * §24.5: the scene of a campaign on its card, a picture of 3 : 2 the card covers: a band 2 : 1 on a
 * phone, near a square beside the others on a wide screen. `crop` keeps a small square on what the
 * scene is about.
 */
export function CampaignArt({ campaign, label, crop = false }: { campaign: CampaignId; label: string; crop?: boolean }) {
  return (
    <Picture
      files={CAMPAIGNS}
      path={`campaign/${campaign}`}
      widths={[600, 1200]}
      height={800}
      sizes={crop ? '10rem' : '(min-width: 64rem) 24rem, 100vw'}
      className="k-art"
      label={label}
      style={crop ? { objectPosition: FOCUS[campaign] } : undefined}
    />
  );
}

// The band of a campaign its battles show; the final battle is the duel with the King of «Чорний прапор».
type Band = Exclude<CampaignId, 'final-battle'>;

const BANDS: Readonly<Record<CampaignId, Band>> = {
  'black-flag': 'black-flag',
  'steppe-wolves': 'steppe-wolves',
  'forest-ravens': 'forest-ravens',
  'final-battle': 'black-flag',
};

interface SceneProps {
  readonly campaign: CampaignId;
  readonly label: string;
}

// A scene of 3 : 2 of a battle of a campaign.
function Battle({ kind, campaign, label, sizes, className }: SceneProps & { kind: string; sizes: string; className: string }) {
  return <Picture files={BATTLES} path={`battle/${kind}-${BANDS[campaign]}`} widths={[600, 1200]} height={800} sizes={sizes} className={className} label={label} />;
}

// §24.5, screen 5: on the road of its campaign the cossack bars the way of a robber of the band.
export function PrepScene({ campaign, label }: SceneProps) {
  return <Battle kind="prep" campaign={campaign} label={label} sizes="(min-width: 64rem) 45vw, 100vw" className="k-scene" />;
}

// The leader of a stage of the campaign, his eyes burning in the dark of his stronghold.
export function BossPortrait({ campaign, label, className = 'k-portrait' }: SceneProps & { className?: string }) {
  return <Battle kind="boss" campaign={campaign} label={label} sizes="(min-width: 64rem) 45vw, 100vw" className={className} />;
}

// Screen 7: the cossack stands over the robber he took, in the light of the morning.
export function VictoryScene({ campaign, label }: SceneProps) {
  return <Battle kind="victory" campaign={campaign} label={label} sizes="(min-width: 48rem) 34rem, 100vw" className="k-scene" />;
}

// §24.5: the cossack on one knee while the robber gets away down the road into the dusk.
export function DefeatScene({ campaign, label }: SceneProps) {
  return <Battle kind="defeat" campaign={campaign} label={label} sizes="(min-width: 48rem) 34rem, 100vw" className="k-scene" />;
}

// Screen 8: the banner of the Sich over the stronghold taken from the band, a picture of 390 : 844
// behind the text of the result.
export function BossVictoryScene({ campaign, label }: SceneProps) {
  return <Picture files={BATTLES} path={`battle/triumph-${campaign}`} widths={[390, 780]} height={1688} sizes="(min-width: 48rem) 34rem, 100vw" className="k-backdrop" label={label} />;
}
