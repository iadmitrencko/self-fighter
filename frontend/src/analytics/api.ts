import type { Analytics } from './events';

export type Fetch = (path: string, init: RequestInit) => Promise<Response>;

export interface ApiAnalyticsOptions {
  readonly fetch: Fetch;
}

// The events go to the API of this site, never to another service.
export function createApiAnalytics({ fetch }: ApiAnalyticsOptions): Analytics {
  return {
    track(event) {
      const send = async () => {
        // The device cookie names the user, and the server takes nothing from a browser without an
        // account (§22). keepalive lets the last event of a page arrive after it closes.
        await fetch('/api/v1/events', {
          method: 'POST',
          credentials: 'same-origin',
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(event),
        });
      };

      // A lost event does not touch the game.
      send().catch(() => undefined);
    },
  };
}
