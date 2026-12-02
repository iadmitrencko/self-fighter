import type { KingStage } from '../../../domain/kozak/duel';

/*
 * §24.9: the King of robbers as the duel leaves him, on the rock of his stronghold in the glow of its
 * fires: the quarters of his health gone darken the sky, put the fires out and bring him down, until
 * only his crown is left in the dust. The pictures `make journey` draws (e2e/journey/battles.mjs).
 */
const KINGS = import.meta.glob<string>('./battle/king-*.webp', { eager: true, import: 'default' });

function king(stage: KingStage, width: number): string {
  const url = KINGS[`./battle/king-${stage}-${width}.webp`];

  if (url === undefined) {
    throw new Error(`battle/king-${stage}-${width}.webp is missing: make journey draws it.`);
  }

  return url;
}

export function KingPortrait({ stage, label, className = 'k-portrait' }: { stage: KingStage; label: string; className?: string }) {
  return (
    <img
      className={className}
      src={king(stage, 1200)}
      srcSet={`${king(stage, 600)} 600w, ${king(stage, 1200)} 1200w`}
      sizes="(min-width: 48rem) 40rem, 100vw"
      width="1200"
      height="800"
      alt={label}
      decoding="async"
    />
  );
}

const GOLD = '#C9A24A';

// The legendary trophy of the one who defeated the King: his curved saber with a golden hilt.
export function SaberTrophy({ label, className = 'k-trophy' }: { label: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" role="img" aria-label={label}>
      <path d="M14 50 C26 46 44 30 52 10 C48 30 34 46 18 54Z" fill="#D8D2C4" stroke="#8A8478" strokeWidth="1.5" />
      <path d="M10 46 L22 58" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
      <path d="M8 56 L14 50" stroke="#6B4A2A" strokeWidth="5" strokeLinecap="round" />
      <circle cx="7" cy="57" r="2.5" fill={GOLD} />
    </svg>
  );
}
