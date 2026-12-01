import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import type { ExerciseRef } from '../../domain/catalog/exercise';
import type { Attempt } from '../../domain/history/attempt';
import type { Statistics } from '../../domain/history/statistics';
import type { EnergyPool } from '../../domain/kozak/energy';
import { levelPlace } from '../../domain/kozak/place';
import { roundScore, type Outcome } from '../../domain/results/results';
import { formatShortDateTime } from '../../i18n/format';
import { gameHistoryTexts, kozakTexts } from '../../i18n/kozak';
import { campaignName, levelName } from '../../i18n/kozak-names';
import { commonTexts, historyTexts, outcomeTexts } from '../../i18n/uk';
import type { AttemptFilter, StoredAttempt } from '../../storage/contract';
import type { StorageErrorCode } from '../../storage/errors';
import { Title } from '../components/Screen';
import { ErrorNotice, StatusBadge } from '../components/notices';
import { useGame } from '../game';
import { errorCode, useLoad } from '../useLoad';
import { fromHistory } from './historyReturn';
import { kozakPaths } from './paths';
import { KozakScreen } from './parts';
import { useCossack } from './record';

// §14.3: the fights and the journey, the duel with the King among its battles: the two pools of
// energy of the game (§24.4).
const POOLS: readonly EnergyPool[] = ['fight', 'campaign'];
const POOL_LABELS: Readonly<Record<EnergyPool, string>> = {
  fight: gameHistoryTexts.kinds.fight,
  campaign: gameHistoryTexts.journey,
};
const OUTCOMES: readonly Outcome[] = ['win', 'draw', 'loss'];

// §14.3: the filters live in the address of the history, so the way back from a result finds them:
// ?mode=fight|journey&outcome=win|draw|loss&exercise=push-ups.
const MODE_PARAMS: Readonly<Record<EnergyPool, string>> = { fight: 'fight', campaign: 'journey' };
// The id of an exercise, as an attempt names it (backend/schema/attempt.schema.json).
const EXERCISE_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// The longest page the server gives (AttemptController): the way back shows no more than that.
const PAGE_MAX = 100;

/**
 * §14: where the player left the list for a result, by the entry of the history of the browser it
 * was: how many attempts it showed and whether that was more than its first page, which attempt was
 * opened and how far from the top of the window it stood. The way back finds it there.
 */
interface Place {
  readonly shown: number;
  readonly more: boolean;
  readonly id: string;
  readonly top: number;
}

const places = new Map<string, Place>();

interface Filters {
  readonly pool: EnergyPool | null;
  readonly outcome: Outcome | null;
  readonly exercise: string | null;
}

// The filters in the address of the history, the empty ones left out.
function paramsOf({ pool, outcome, exercise }: Filters): URLSearchParams {
  const params = new URLSearchParams();

  if (pool !== null) {
    params.set('mode', MODE_PARAMS[pool]);
  }
  if (outcome !== null) {
    params.set('outcome', outcome);
  }
  if (exercise !== null) {
    params.set('exercise', exercise);
  }

  return params;
}

// §14.3: the filters as the address of the history has them; what it cannot read is no filter.
function filtersOf(params: URLSearchParams): Filters {
  const exercise = params.get('exercise');

  return {
    pool: POOLS.find((item) => MODE_PARAMS[item] === params.get('mode')) ?? null,
    outcome: OUTCOMES.find((item) => item === params.get('outcome')) ?? null,
    exercise: exercise !== null && EXERCISE_ID.test(exercise) ? exercise : null,
  };
}

// Pages loaded with «Показати ще» belong to the filter they were loaded for.
interface MorePages {
  readonly filter: AttemptFilter;
  readonly items: readonly StoredAttempt[];
  readonly cursor: string | null;
}

/**
 * §14, §24.1: the one history of every attempt as a section of the game: the fights of the game,
 * the levels of the journey and the battles of the duel, with the statistics and the filters
 * beside the list on a wide screen and above it on a phone.
 */
export function HistoryScreen() {
  const { storage } = useGame();
  const done = useDoneExercises();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  // The radios answer at once and the address follows them, as the router updates it a moment later.
  // The filters follow the address in turn when the player opens the history again or steps through
  // the history of the browser.
  const [filters, setFilters] = useState(() => filtersOf(params));
  const [address, setAddress] = useState(location.key);

  if (address !== location.key) {
    setAddress(location.key);
    setFilters(filtersOf(params));
  }
  const { pool, outcome, exercise } = filters;
  const filter = useMemo<AttemptFilter>(
    () => ({ pool: pool ?? undefined, outcome: outcome ?? undefined, exercise: exercise ?? undefined }),
    [pool, outcome, exercise],
  );
  // Back from a result, the list starts as the player left it, as long as the filter is the same.
  const [place] = useState(() => places.get(location.key) ?? null);
  const [firstFilter] = useState(filter);
  const restoring = place !== null && place.more && filter === firstFilter;
  const shownBefore = restoring ? Math.min(PAGE_MAX, place.shown) : null;
  const loadStats = useCallback(() => storage.attempts.stats(filter), [storage, filter]);
  const [stats, reloadStats] = useLoad(loadStats);
  const loadPage = useCallback(
    () => storage.attempts.list(shownBefore === null ? filter : { ...filter, limit: shownBefore }),
    [storage, filter, shownBefore],
  );
  const [page, reloadPage] = useLoad(loadPage);
  const [more, setMore] = useState<MorePages | null>(null);
  const [moreError, setMoreError] = useState<StorageErrorCode | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const extra = more?.filter === filter ? more : null;
  const filtered = pool !== null || outcome !== null || exercise !== null;
  const restored = useRef(false);

  // A filter changes the address in place, so the back button of the browser does not step through
  // every choice. The address is built of all the filters, so quick choices in a row keep each other.
  const choose = (change: Partial<Filters>) => {
    const next = { ...filters, ...change };

    setFilters(next);
    void setParams(paramsOf(next), { replace: true });
  };

  // The attempt opened for its result, remembered for the way back.
  const remember = (id: string, link: HTMLElement) => {
    places.set(location.key, {
      shown: page.status === 'ready' ? page.value.items.length + (extra?.items.length ?? 0) : 0,
      more: extra !== null || restoring,
      id,
      top: link.getBoundingClientRect().top,
    });
  };

  // Back from a result, the attempt it opened stands where it stood and has the focus, once the list
  // and the statistics, above it on a phone, are there.
  useEffect(() => {
    if (place === null || restored.current || page.status !== 'ready' || stats.status === 'loading') {
      return;
    }
    restored.current = true;
    const link = document.querySelector<HTMLElement>(`[data-attempt="${place.id}"]`);

    if (link !== null) {
      window.scrollTo(0, window.scrollY + link.getBoundingClientRect().top - place.top);
      link.focus({ preventScroll: true });
    }
  }, [place, page.status, stats.status]);

  async function showMore(cursor: string) {
    setLoadingMore(true);
    setMoreError(null);

    try {
      const next = await storage.attempts.list({ ...filter, cursor });
      setMore({ filter, items: [...(extra?.items ?? []), ...next.items], cursor: next.nextCursor });
    } catch (error) {
      setMoreError(errorCode(error));
    } finally {
      setLoadingMore(false);
    }
  }

  const retry = () => {
    reloadStats();
    reloadPage();
  };
  const failure = stats.status === 'failed' ? stats.error : page.status === 'failed' ? page.error : null;
  const cursor = extra === null ? (page.status === 'ready' ? page.value.nextCursor : null) : extra.cursor;

  return (
    <KozakScreen title={gameHistoryTexts.title} className="k-history-screen">
      <header className="k-head">
        <Title className="k-title">{gameHistoryTexts.title}</Title>
        <p className="k-lead">{gameHistoryTexts.lead}</p>
      </header>
      {failure !== null && <ErrorNotice error={failure} onRetry={retry} />}
      <div className="k-history-layout">
        {stats.status === 'ready' && <Tally stats={stats.value} />}
        <div className="k-card k-filters">
          <FilterGroup
            legend={historyTexts.modeFilter}
            name="mode"
            value={pool}
            options={POOLS.map((item) => ({ value: item, label: POOL_LABELS[item] }))}
            onChange={(value) => choose({ pool: value })}
          />
          <FilterGroup
            legend={historyTexts.outcomeFilter}
            name="outcome"
            value={outcome}
            options={OUTCOMES.map((item) => ({ value: item, label: outcomeTexts[item].plural }))}
            onChange={(value) => choose({ outcome: value })}
          />
          {done.length > 0 && (
            <FilterGroup
              legend={historyTexts.exerciseFilter}
              name="exercise"
              value={exercise}
              options={done.map(({ id, name }) => ({ value: id, label: name }))}
              onChange={(value) => choose({ exercise: value })}
            />
          )}
        </div>
        <div className="k-history">
          {page.status === 'loading' && (
            <p className="k-loading" role="status">
              {commonTexts.loading}
            </p>
          )}
          {page.status === 'ready' && (
            <>
              {page.value.items.length === 0 ? (
                <Empty filtered={filtered} />
              ) : (
                // list-style: none takes the list away from VoiceOver in Safari; the role brings it back.
                <ul className="k-history__list" role="list">
                  {[...page.value.items, ...(extra?.items ?? [])].map((stored) => (
                    <HistoryEntry key={stored.attempt.id} stored={stored} address={`${location.pathname}${location.search}`} onOpen={remember} />
                  ))}
                </ul>
              )}
              {moreError !== null && <ErrorNotice error={moreError} />}
              {cursor !== null && (
                <button
                  type="button"
                  className="k-button k-button--secondary"
                  disabled={loadingMore}
                  onClick={() => void showMore(cursor)}
                >
                  {historyTexts.more}
                </button>
              )}
            </>
          )}
        </div>
        <div className="k-history-aside">
          <p className="k-history-aside__note">
            {historyTexts.note} <Link to={kozakPaths.settings}>{kozakTexts.nav.settings}</Link>
          </p>
        </div>
      </div>
    </KozakScreen>
  );
}

/**
 * §14.3, §24.10: the exercises the cossack has done, as his statistics shows them: in the order of
 * the catalog, the ready-made ones and then those of the player.
 */
function useDoneExercises(): readonly ExerciseRef[] {
  const { storage, exercises: readyMade } = useGame();
  const { cossack } = useCossack();
  const listCustom = useCallback(() => storage.exercises.list(), [storage]);
  const [custom] = useLoad(listCustom);

  if (cossack.status !== 'ready') {
    return [];
  }
  const { exercises } = cossack.value.record;

  return [...readyMade, ...(custom.status === 'ready' ? custom.value : [])].filter(({ id }) => exercises[id] !== undefined);
}

// §14.2: the total always equals wins, draws and losses together.
function Tally({ stats }: { stats: Statistics }) {
  const titleId = useId();
  const parts = [
    { outcome: 'win', count: stats.wins },
    { outcome: 'draw', count: stats.draws },
    { outcome: 'loss', count: stats.losses },
  ] as const;

  return (
    <section className="k-card k-tally" aria-labelledby={titleId}>
      <h2 id={titleId} className="k-card__label">
        {historyTexts.stats}
      </h2>
      <p className="k-tally__total">
        <b>{stats.total}</b> <span>{gameHistoryTexts.total(stats.total)}</span>
      </p>
      {stats.total > 0 && (
        <div className="k-tally__bar" aria-hidden="true">
          {parts.map(({ outcome, count }) =>
            count > 0 ? (
              <span key={outcome} className={`k-tally__part k-tally__part--${outcome}`} style={{ flexGrow: count }} />
            ) : null,
          )}
        </div>
      )}
      <dl className="k-tally__counts">
        {parts.map(({ outcome, count }) => (
          <div key={outcome} className={`k-tally__count k-tally__count--${outcome}`}>
            <dt>{outcomeTexts[outcome].plural}</dt>
            <dd>{count}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function FilterGroup<TValue extends string>({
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

function Empty({ filtered }: { filtered: boolean }) {
  return (
    <div className="k-history__empty">
      <p>{filtered ? historyTexts.emptyFiltered : gameHistoryTexts.empty}</p>
      {!filtered && (
        <div className="k-actions">
          <Link className="k-button k-button--primary" to={kozakPaths.fight}>
            {gameHistoryTexts.toFight}
          </Link>
          <Link className="k-button k-button--secondary" to={kozakPaths.journey}>
            {gameHistoryTexts.toJourney}
          </Link>
        </div>
      )}
    </div>
  );
}

// A fight of the game, a level of the journey or a battle of the duel.
function kindOf(attempt: Attempt): keyof typeof gameHistoryTexts.kinds {
  return attempt.mode === 'campaign' ? 'journey' : attempt.mode;
}

// A level or a round of the duel by its name, a fight by its exercises.
function nameOf(attempt: Attempt): string {
  switch (attempt.mode) {
    case 'campaign':
      return levelName(attempt.config.level);
    case 'duel':
      return levelName(attempt.config.round);
    case 'fight':
      return attempt.config.exercises.map(({ name }) => name).join(', ');
  }
}

function details(attempt: Attempt): string {
  if (attempt.mode === 'campaign') {
    const place = levelPlace(attempt.config.level);
    const { sets } = attempt.result;

    return gameHistoryTexts.level(
      campaignName(place?.campaign ?? '') ?? '',
      place?.stage ?? 0,
      sets.filter(({ done }) => done).length,
      sets.length,
    );
  }
  if (attempt.mode === 'duel') {
    const { sets } = attempt.result;

    return gameHistoryTexts.round(levelPlace(attempt.config.round)?.number ?? 0, sets.filter(({ done }) => done).length, sets.length);
  }
  // §6.4: a fight by its rounds won, lost and drawn.
  return historyTexts.fightDetails(attempt.config.exercises.length, roundScore(attempt.result.exercises));
}

// What an entry of the list knows of the list: its address with the filters, for the way back from
// the result, and how to remember the place the player left it at.
interface EntryPlace {
  readonly address: string;
  readonly onOpen: (id: string, link: HTMLElement) => void;
}

// The whole card opens the result: a level and a battle of the duel have their own, a fight the
// result of a fight.
function EntryLink({ attempt, className, address, onOpen, children }: EntryPlace & { attempt: Attempt; className: string; children: ReactNode }) {
  return (
    <Link
      className={className}
      to={attempt.mode === 'campaign' || attempt.mode === 'duel' ? kozakPaths.outcome(attempt.id) : kozakPaths.fightResult(attempt.id)}
      state={fromHistory(address)}
      data-attempt={attempt.id}
      onClick={(event) => onOpen(attempt.id, event.currentTarget)}
    >
      {children}
    </Link>
  );
}

function HistoryEntry({ stored: { attempt, status }, address, onOpen }: EntryPlace & { stored: StoredAttempt }) {
  const { outcome } = attempt.result;
  const { symbol, name } = outcomeTexts[outcome];

  return (
    <li>
      <EntryLink attempt={attempt} className={`k-entry k-entry--${outcome}`} address={address} onOpen={onOpen}>
        <span className="k-entry__marker" aria-hidden="true">
          {symbol}
        </span>
        {/* The spaces keep the words apart for a screen reader; the grid does not show them. */}
        <span className="k-entry__body">
          <span className={attempt.mode === 'campaign' || attempt.mode === 'duel' ? 'k-entry__name k-entry__name--level' : 'k-entry__name'}>
            {nameOf(attempt)}
          </span>{' '}
          <span className="k-entry__outcome">{name}</span>{' '}
          <span className="k-entry__details">
            {gameHistoryTexts.kinds[kindOf(attempt)]} · {details(attempt)}
          </span>{' '}
          <span className="k-entry__meta">
            <time dateTime={attempt.finishedAt}>{formatShortDateTime(attempt.finishedAt)}</time>{' '}
            <StatusBadge status={status} />
          </span>
        </span>
      </EntryLink>
    </li>
  );
}
