import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { createMemoryAnalytics } from '../../analytics/memory';
import { pullUps, pushUps, squats, STARTED_AT } from '../../domain/testing/fixtures';
import type { GameStorage } from '../../storage/contract';
import { newId } from '../../storage/ids';
import { createMemoryStorage } from '../../storage/memory';
import { KozakApp } from '../kozak/KozakApp';
import type { Game } from '../game';

export const READY_MADE = [pushUps, squats, pullUps];

// A clock that moves a second per call, so attempts get distinct times.
export function testClock(start = STARTED_AT): () => Date {
  let now = start.getTime();

  return () => new Date((now += 1000));
}

// Renders the cossack game at a path under /game (§24), with storage and events in memory and a
// clock that moves. The server offers signing in with Google unless `signIn` says otherwise, and
// the days of the game go by UTC unless `timeZone` says otherwise.
export function renderKozak(
  // A path, or a path with the state of the history a screen came with, such as the fresh result of a battle.
  path: string | { readonly pathname: string; readonly state: unknown },
  options: { storage?: GameStorage; now?: () => Date; signIn?: readonly string[]; timeZone?: string } = {},
) {
  const storage = options.storage ?? createMemoryStorage();
  const analytics = createMemoryAnalytics();
  const game: Game = {
    storage,
    analytics,
    exercises: READY_MADE,
    signIn: options.signIn ?? ['google'],
    deps: { now: options.now ?? testClock(), newId },
    timeZone: options.timeZone ?? 'UTC',
  };
  const user = userEvent.setup();
  const view = render(
    <MemoryRouter initialEntries={[path]}>
      <KozakApp game={game} />
    </MemoryRouter>,
  );

  return { ...view, storage, analytics, user };
}
