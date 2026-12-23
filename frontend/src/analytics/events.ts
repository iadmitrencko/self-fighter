import type { ArenaMode } from '../domain/config/types';
import type { Outcome } from '../domain/results/results';

// The events of §19 with nothing but the fields backend/schema/event.schema.json allows. The
// server adds the time and the user, so the browser sends neither. A fight is put together freely,
// in rounds (§6) or as a count (§6.6), so its setup has no errors to report, and in rounds it may end
// in a draw (§6.4).
export type AnalyticsEvent =
  // workout_started comes with every start, a repeated one too.
  | { readonly name: 'workout_started' | 'workout_repeated'; readonly mode: ArenaMode }
  | { readonly name: 'workout_completed'; readonly mode: ArenaMode; readonly outcome: Outcome };

// Screens report what the player did through this interface; main.tsx chooses its implementation.
export interface Analytics {
  // Sends the event: the analytics count every player who signed in (§22). It never fails and
  // never waits: a lost event must not touch the game.
  track(event: AnalyticsEvent): void;
}
