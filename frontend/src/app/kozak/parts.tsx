import type { CSSProperties, ReactNode } from 'react';
import type { Energy, EnergyPool } from '../../domain/kozak/energy';
import { foeOfRank } from '../../domain/kozak/foes';
import type { Status } from '../../domain/kozak/progress';
import { energyStatus, energyTexts, foeTexts, formatWait, kozakTexts, statusNames, victoryTexts } from '../../i18n/kozak';
import { historyTexts } from '../../i18n/uk';
import { Screen } from '../components/Screen';
import { ErrorNotice } from '../components/notices';
import type { CurrentUser } from '../../storage/contract';
import { useCossack, type Cossack } from './record';

// Line icons of the game. They are decoration: a text next to them says the same.
const ICONS = {
  cossack: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM5 21v-2a7 7 0 0 1 14 0v2',
  fight: 'M4 4l11 11M20 4 9 15M14 17l3 3M10 17l-3 3M17 14l3 3M7 14l-3 3',
  journey: 'M5 21V4M5 4h11l-2 4 2 4H5',
  ranks: 'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
  settings: 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M17 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM11 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM19 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  lock: 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z',
  check: 'M5 12l5 5 9-10',
  back: 'M15 18l-6-6 6-6',
  // The way on: the next rank leads to the page of the ranks.
  forward: 'M9 6l6 6-6 6',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  play: 'M8 5v14l11-7z',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  // §24.12: the days in a row with a battle.
  flame: 'M12 2c.6 3.6 6 6.2 6 11.6a6 6 0 0 1-12 0c0-2.6 1.3-4.4 2.7-5.8.2 2 1.3 3.3 2.8 3.9-.9-3.3-.2-6.5.5-9.7z',
  // §24.10: the chart of the last days.
  chart: 'M4 20h16M7 16v-4M12 16V7M17 16v-7',
  glory: 'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  // A dumbbell: the repetitions of the exercises (§24.10).
  strength: 'M6 5v14M18 5v14M2.5 9v6M21.5 9v6M6 12h12',
  // §24.13: the goals of the player.
  target: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM12.5 12a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0Z',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  // The menu of the player: «Ще» of a phone, the arrow beside the avatar, signing out.
  more: 'M6.5 12a1.75 1.75 0 1 1-3.5 0 1.75 1.75 0 0 1 3.5 0ZM13.75 12a1.75 1.75 0 1 1-3.5 0 1.75 1.75 0 0 1 3.5 0ZM21 12a1.75 1.75 0 1 1-3.5 0 1.75 1.75 0 0 1 3.5 0Z',
  chevron: 'M6 9l6 6 6-6',
  leave: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
} as const;

export type KozakIconName = keyof typeof ICONS;

const FILLED: ReadonlySet<KozakIconName> = new Set(['pause', 'play', 'bolt', 'glory', 'flame', 'more']);

export function KozakIcon({ name, className = 'kozak-icon' }: { name: KozakIconName; className?: string }) {
  const filled = FILLED.has(name);

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

// §24.11: the name the player gave the cossack, or else the one Google gave.
export function cossackName(user: CurrentUser | null): string | null {
  return user === null ? null : (user.nickname ?? user.name);
}

// §24.4: what a start takes, a unit of energy, with the bolt that counts the energy in the header of the game.
export function EnergyCost() {
  return (
    <span className="k-cost">
      <KozakIcon name="bolt" className="k-cost__icon" />
      <span aria-hidden="true">{energyStatus.cost}</span>
      <span className="visually-hidden">{energyStatus.costSpoken}</span>
    </span>
  );
}

// An icon after a text keeps to its last word, so it never starts a line alone where the text breaks:
// the arrow of the way to the ranks, the small chart of an exercise.
export function WithIcon({ text, className, children }: { text: string; className: string; children: ReactNode }) {
  const last = text.lastIndexOf(' ') + 1;

  return (
    <>
      {text.slice(0, last)}
      <span className={className}>
        {text.slice(last)}
        {children}
      </span>
    </>
  );
}

// The raven of the bosses: on their markers, cards and badges.
export function Raven({ className, color = 'currentColor' }: { className?: string; color?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M6 30c6-2 10-8 14-14 2-3 6-5 10-4l4-4 2 5c3 1 5 4 5 7l-7-1c-2 6-7 11-14 13l-6 8-1-6c-3 0-5-1-7-4z" fill={color} />
      <circle cx="31" cy="15" r="1.6" fill="var(--k-blood)" />
    </svg>
  );
}

// A screen of the game: the frame of the site, the colors of the game.
export function KozakScreen({ title, className, children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <Screen title={title}>
      <div className={className === undefined ? 'k-screen' : `k-screen ${className}`}>{children}</div>
    </Screen>
  );
}

/**
 * A filter of a list as a row of chips that wrap: «Усі» and an option for each value, one of them
 * chosen. The history (§14.3) and the goals (§24.13) keep theirs in the address of the screen.
 */
export function FilterGroup<TValue extends string>({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  value: TValue | null;
  options: readonly { value: TValue; label: string }[];
  onChange: (value: TValue | null) => void;
}) {
  return (
    <fieldset className="k-filter">
      <legend className="k-filter__legend">{legend}</legend>
      <div className="k-filter__options">
        {[{ value: null, label: historyTexts.all }, ...options].map((option) => (
          <label key={option.value ?? 'all'} className="k-chip">
            <input
              type="radio"
              name={name}
              className="k-chip__input"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export type BadgeTone = 'done' | 'open' | 'locked' | 'boss';

export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span className={`k-badge k-badge--${tone}`}>
      {tone === 'done' && <KozakIcon name="check" className="k-badge__icon" />}
      {tone === 'locked' && <KozakIcon name="lock" className="k-badge__icon" />}
      {children}
    </span>
  );
}

const TONES: Readonly<Record<Status, BadgeTone>> = { done: 'done', current: 'open', locked: 'locked' };

export function StatusBadge({ status }: { status: Status }) {
  return <Badge tone={TONES[status]}>{statusNames[status]}</Badge>;
}

export function Bar({
  value,
  min = 0,
  max,
  label,
  thin = false,
}: {
  value: number;
  // Where the bar starts: the way to the next rank starts at the rank the cossack holds.
  min?: number;
  max: number;
  label: string;
  thin?: boolean;
}) {
  return (
    <div
      className={thin ? 'k-bar k-bar--thin' : 'k-bar'}
      role="progressbar"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <span className="k-bar__fill" style={{ '--share': `${max === min ? 0 : ((value - min) / (max - min)) * 100}%` } as CSSProperties} />
    </div>
  );
}

// §24.4: how much energy a pool holds and when the next unit comes back.
export function EnergyMeter({ pool, energy, now, compact = false }: { pool: EnergyPool; energy: Energy; now: Date; compact?: boolean }) {
  const { name, every } = energyTexts[pool];
  const wait = energy.nextAt === null ? null : formatWait(Date.parse(energy.nextAt) - now.getTime());

  return (
    <div className={`k-energy k-energy--${pool}${compact ? ' k-energy--compact' : ''}${energy.value === 0 ? ' k-energy--empty' : ''}`}>
      <p className="k-energy__head">
        <span className="k-energy__name">
          <KozakIcon name="bolt" className="k-energy__icon" />
          {name}
        </span>
        <b className="k-energy__value">
          <span aria-hidden="true">{energyStatus.value(energy.value, energy.max)}</span>
          <span className="visually-hidden">{energyStatus.spoken(energy.value, energy.max)}</span>
        </b>
      </p>
      <EnergyCells energy={energy} />
      <p className="k-energy__note">{wait === null ? `${energyStatus.full} · ${every}` : energyStatus.next(wait)}</p>
    </div>
  );
}

// A cell for every unit of a pool, the full ones in gold. The number beside it speaks for it.
function EnergyCells({ energy }: { energy: Energy }) {
  return (
    <div className="k-energy__cells" aria-hidden="true">
      {Array.from({ length: energy.max }, (_, index) => (
        <span key={index} className={index < energy.value ? 'k-energy__cell k-energy__cell--full' : 'k-energy__cell'} />
      ))}
    </div>
  );
}

// While the record of the game loads or fails, a screen says so instead of guessing.
/** §24.6: the foe a new rank brings into the fights, told with the rank on the screen of a result. */
export function NewFoe({ rank }: { rank: number }) {
  return (
    <span className="k-outcome__foe">
      {victoryTexts.newFoe}: <b>{foeTexts[foeOfRank(rank)].name}</b>
    </span>
  );
}

export function WithCossack({ children }: { children: (cossack: Cossack) => ReactNode }) {
  const { cossack, reload } = useCossack();

  if (cossack.status === 'loading') {
    return (
      <p className="k-loading" role="status">
        {kozakTexts.loading}
      </p>
    );
  }
  if (cossack.status === 'failed') {
    return <ErrorNotice error={cossack.error} onRetry={reload} />;
  }

  return children(cossack.value);
}
