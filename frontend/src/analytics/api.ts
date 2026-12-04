import type { Analytics } from './events';

export type Fetch = (path: string, init: RequestInit) => Promise<Response>;

export interface ApiAnalyticsOptions {
  // Asked before every event, so turning the analytics off counts at once (§22).
  readonly allowed: () => Promise<boolean>;
  readonly fetch: Fetch;
}

// The events go to the API of this site, never to another service.
export function createApiAnalytics({ allowed, fetch }: ApiAnalyticsOptions): Analytics {
  return {
    track(event) {
      const send = async () => {
        if (!(await allowed())) {
          return;
        }
        // The device cookie names the user. keepalive lets the last event of a page arrive after it closes.
        await fetch('/api/v1/events', {
          method: 'POST',
          credentials: 'same-origin',
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(event),
        });
      };

      // A question that failed counts nothing, and a lost event does not touch the game.
      send().catch(() => undefined);
    },
  };
}
