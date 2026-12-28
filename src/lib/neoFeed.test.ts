import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasNeoList, timeoutSignal } from './neoFeed';

describe('hasNeoList', () => {
  it('accepts a reply with objects listed by day, including an empty day', () => {
    expect(hasNeoList({ near_earth_objects: { '2026-12-27': [{ id: '3486476' }] } })).toBe(true);
    expect(hasNeoList({ near_earth_objects: { '2026-12-27': [] } })).toBe(true);
  });

  it('rejects a reply with no list, so it is not kept as a day with no asteroids', () => {
    expect(hasNeoList({})).toBe(false);
    expect(hasNeoList({ error: { code: 'OVER_RATE_LIMIT' } })).toBe(false);
    expect(hasNeoList({ near_earth_objects: null })).toBe(false);
    expect(hasNeoList({ near_earth_objects: { '2026-12-27': 'none' } })).toBe(false);
    expect(hasNeoList(null)).toBe(false);
  });
});

describe('timeoutSignal', () => {
  afterEach(() => vi.useRealTimers());

  it('aborts once the time is up', () => {
    vi.useFakeTimers();
    const signal = timeoutSignal(15000)!;
    vi.advanceTimersByTime(14999);
    expect(signal.aborted).toBe(false);
    vi.advanceTimersByTime(1);
    expect(signal.aborted).toBe(true);
  });
});
