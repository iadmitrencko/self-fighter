import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Ajv from 'ajv';
import { describe, expect, it, vi, type Mock } from 'vitest';
import { createApiAnalytics, type Fetch } from './api';
import type { AnalyticsEvent } from './events';

// The server keeps only the events this file allows (stage 8 of the plan).
const ajv = new Ajv({ allErrors: true });
// Vitest runs in frontend/, and Docker Compose mounts the schema next to it.
const validate = ajv.compile(JSON.parse(readFileSync(resolve('../backend/schema/event.schema.json'), 'utf8')) as object);

const EVENTS: readonly AnalyticsEvent[] = [
  { name: 'workout_started', mode: 'fight' },
  { name: 'workout_repeated', mode: 'fight' },
  { name: 'workout_completed', mode: 'fight', outcome: 'win' },
  { name: 'workout_completed', mode: 'fight', outcome: 'draw' },
  { name: 'workout_completed', mode: 'fight', outcome: 'loss' },
];

function sent(fetch: Mock<Fetch>): unknown[] {
  return fetch.mock.calls.map(([, init]) => (typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : init.body));
}

describe('the events of the game', () => {
  it.each(EVENTS)('fit the format of the server: $name', (event) => {
    expect(validate(event)).toBe(true);
  });

  // §19: the difficulties of setting a fight up, though the grid of the hall lets no wrong fight be put together.
  it('take a code of a setup error', () => {
    expect(validate({ name: 'setup_error', mode: 'fight', error: 'exercises-required' })).toBe(true);
  });

  it.each([
    { name: 'workout_started', mode: 'fight', outcome: 'win' },
    { name: 'workout_completed', mode: 'fight' },
    { name: 'workout_started', mode: 'boxing' },
    // The modes of the site before a fight was put together freely (§6) are gone.
    { name: 'workout_started', mode: 'target' },
    { name: 'page_viewed', mode: 'fight' },
    { name: 'workout_started', mode: 'fight', userId: '019a3b2c-1d2e-7f30-8a41-b52c63d74e85' },
    { name: 'setup_error', mode: 'fight', error: 'Add an exercise' },
  ])('carry nothing the server refuses: %o', (event) => {
    expect(validate(event)).toBe(false);
  });
});

// The question and the request run after track() returns, so the tests wait for them.
const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('sending the events', () => {
  // §22: a player who turned the analytics off sends nothing.
  it('sends nothing once the player turned the analytics off', async () => {
    const fetch = vi.fn<Fetch>(() => Promise.resolve(new Response(null, { status: 204 })));
    const analytics = createApiAnalytics({ allowed: () => Promise.resolve(false), fetch });

    analytics.track({ name: 'workout_started', mode: 'fight' });
    await settled();

    expect(fetch).not.toHaveBeenCalled();
  });

  it('sends each event to the API of the site while the analytics count the player', async () => {
    const fetch = vi.fn<Fetch>(() => Promise.resolve(new Response(null, { status: 204 })));
    const analytics = createApiAnalytics({ allowed: () => Promise.resolve(true), fetch });

    analytics.track({ name: 'workout_completed', mode: 'fight', outcome: 'loss' });
    await settled();

    expect(fetch).toHaveBeenCalledWith('/api/v1/events', expect.objectContaining({
      method: 'POST',
      credentials: 'same-origin',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
    }));
    expect(sent(fetch)).toEqual([{ name: 'workout_completed', mode: 'fight', outcome: 'loss' }]);
  });

  it('asks before every event, so turning the analytics off counts at once', async () => {
    const fetch = vi.fn<Fetch>(() => Promise.resolve(new Response(null, { status: 204 })));
    let allowed = true;
    const analytics = createApiAnalytics({ allowed: () => Promise.resolve(allowed), fetch });

    analytics.track({ name: 'workout_started', mode: 'fight' });
    await settled();
    allowed = false;
    analytics.track({ name: 'workout_repeated', mode: 'fight' });
    await settled();

    expect(sent(fetch)).toEqual([{ name: 'workout_started', mode: 'fight' }]);
  });

  // Without an answer about the analytics nothing is counted.
  it('sends nothing when the question fails', async () => {
    const fetch = vi.fn<Fetch>(() => Promise.resolve(new Response(null, { status: 204 })));
    const analytics = createApiAnalytics({ allowed: () => Promise.reject(new TypeError('Failed to fetch')), fetch });

    expect(() => analytics.track({ name: 'workout_started', mode: 'fight' })).not.toThrow();
    await settled();

    expect(fetch).not.toHaveBeenCalled();
  });

  // A lost event must not touch the game.
  it('ignores a failed request', async () => {
    const fetch = vi.fn<Fetch>(() => Promise.reject(new TypeError('Failed to fetch')));
    const analytics = createApiAnalytics({ allowed: () => Promise.resolve(true), fetch });

    expect(() => analytics.track({ name: 'workout_started', mode: 'fight' })).not.toThrow();
    await settled();

    expect(fetch).toHaveBeenCalledOnce();
  });
});
