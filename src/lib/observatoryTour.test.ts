import { describe, expect, it } from 'vitest';
import { OBSERVATORY_TOUR_STOPS, claimObservatoryTour } from './observatoryTour';

class MemoryStorage {
  private readonly values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
}

describe('observatory tour', () => {
  it('plays automatically on the first visit only', () => {
    const storage = new MemoryStorage();
    const options = { prefersReducedMotion: false, search: '' };
    expect(claimObservatoryTour(storage, options)).toBe(true);
    expect(claimObservatoryTour(storage, options)).toBe(false);
  });

  it('never starts by itself under reduced motion, and does not use up the first visit', () => {
    const storage = new MemoryStorage();
    expect(claimObservatoryTour(storage, { prefersReducedMotion: true, search: '?tour' })).toBe(false);
    expect(claimObservatoryTour(storage, { prefersReducedMotion: false, search: '' })).toBe(true);
  });

  it('honors ?notour and ?tour in the address', () => {
    const storage = new MemoryStorage();
    expect(claimObservatoryTour(storage, { prefersReducedMotion: false, search: '?notour' })).toBe(false);
    expect(claimObservatoryTour(storage, { prefersReducedMotion: false, search: '?tour' })).toBe(true);
    expect(claimObservatoryTour(storage, { prefersReducedMotion: false, search: '?x=1&tour' })).toBe(true);
  });

  it('skips the automatic tour when nothing can be remembered', () => {
    expect(claimObservatoryTour(null, { prefersReducedMotion: false, search: '' })).toBe(false);
  });

  it('keeps every caption to a few words and ends on how to explore', () => {
    for (const stop of OBSERVATORY_TOUR_STOPS) {
      expect(stop.title.split(' ').length).toBeLessThanOrEqual(5);
      expect(stop.line.split(' ').length).toBeLessThanOrEqual(7);
    }
    expect(OBSERVATORY_TOUR_STOPS[OBSERVATORY_TOUR_STOPS.length - 1].id).toBeNull();
  });
});
