import type { MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { kozakPaths } from './paths';

// §14: a result opened from the history knows its way back: the address of the history with its
// filters.
interface FromHistory {
  readonly history: string;
}

export function fromHistory(address: string): FromHistory {
  return { history: address };
}

// The state of the history of the browser outlives a version of the game, so it is read with care.
function historyOf(state: unknown): string | null {
  return typeof state === 'object' &&
    state !== null &&
    'history' in state &&
    typeof state.history === 'string' &&
    state.history.startsWith(kozakPaths.history)
    ? state.history
    : null;
}

/**
 * The way from a result to the history. A result opened from the history goes back to it as the
 * player left it, as the back button of the browser does: the same filters, the same attempts shown
 * and the same place in the list (HistoryScreen.tsx), and says so: `back`. A result opened
 * otherwise opens the history afresh: `label`. So does a click that opens a new tab.
 */
export function HistoryLink({ className, label, back: backLabel }: { className: string; label: string; back: string }) {
  const navigate = useNavigate();
  const state: unknown = useLocation().state;
  const back = historyOf(state);

  const goBack = (event: MouseEvent<HTMLAnchorElement>) => {
    if (back === null || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    void navigate(-1);
  };

  return (
    <Link className={className} to={back ?? kozakPaths.history} onClick={goBack}>
      {back === null ? label : backLabel}
    </Link>
  );
}
