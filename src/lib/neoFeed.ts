/*
 * NASA NeoWs feed URL — supports optional proxy via VITE_NEO_FEED_URL.
 */

export function neoFeedUrlForDay(isoDay: string): string {
  const proxy = import.meta.env.VITE_NEO_FEED_URL as string | undefined;
  if (proxy) {
    return proxy.replace('{date}', isoDay);
  }
  const key = (import.meta.env.VITE_NASA_API_KEY as string | undefined) ?? 'DEMO_KEY';
  return `https://api.nasa.gov/neo/rest/v1/feed?start_date=${isoDay}&end_date=${isoDay}&api_key=${encodeURIComponent(key)}`;
}

/** Give up on a live source that has not answered by then. */
export const LIVE_TIMEOUT_MS = 15000;

/**
 * A signal that aborts a fetch after `ms`. AbortSignal.timeout() would do, but
 * older Android web views lack it and calling it there throws.
 */
export function timeoutSignal(ms: number): AbortSignal | undefined {
  if (typeof AbortController === 'undefined') return undefined;
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

/**
 * True when a feed reply carries a list of objects by day. A reply without
 * one (an error body sent with status 200, say) is a failure, not a day with
 * no asteroids, and must not be kept as today's list.
 */
export function hasNeoList(data: unknown): data is { near_earth_objects: Record<string, unknown[]> } {
  if (!data || typeof data !== 'object') return false;
  const list = (data as { near_earth_objects?: unknown }).near_earth_objects;
  return !!list && typeof list === 'object' && Object.values(list).every(Array.isArray);
}
