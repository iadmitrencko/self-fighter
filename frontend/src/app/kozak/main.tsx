import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { createApiAnalytics } from '../../analytics/api';
import { createBrowserStorage } from '../../storage/api';
import { newId } from '../../storage/ids';
import { readPage } from '../game';
import { KozakApp } from './KozakApp';
import { KOZAK_BASE } from './paths';
import './kozak.css';

// §24: the cossack game under /game.
const root = document.getElementById('root');

if (root === null) {
  throw new Error('The #root element is missing.');
}

const storage = createBrowserStorage();
// Battles finished without the network go to the server as soon as the game opens again (§15.4).
void storage.attempts.flush();

// §22: the analytics count the battles of every player who signed in.
const analytics = createApiAnalytics({ fetch: (path, init) => globalThis.fetch(path, init) });

createRoot(root).render(
  <StrictMode>
    <BrowserRouter basename={KOZAK_BASE}>
      <KozakApp
        game={{
          storage,
          analytics,
          ...readPage(root),
          deps: { now: () => new Date(), newId },
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }}
      />
    </BrowserRouter>
  </StrictMode>,
);
