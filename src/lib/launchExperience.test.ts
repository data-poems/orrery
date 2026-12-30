import { describe, expect, it, vi } from 'vitest';
import { TOUR_AGAIN_AFTER_MS, claimLaunchTour, rememberOpened, watchLongAbsence } from './launchExperience';

class MemoryStorage {
  readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

const NOON = Date.UTC(2026, 11, 30, 12);
const MINUTE = 60_000;
const open = (storage: MemoryStorage, now: number, more = {}) =>
  claimLaunchTour(storage, { observatoryMode: false, prefersReducedMotion: false, now, ...more });

describe('opening tour on load', () => {
  it('plays on a first visit, and not on a reload within the hour', () => {
    const storage = new MemoryStorage();
    expect(open(storage, NOON)).toBe(true);
    expect(open(storage, NOON + 1000)).toBe(false);
    expect(open(storage, NOON + 50 * MINUTE)).toBe(false);
  });

  it('plays again once the last load was an hour ago', () => {
    const storage = new MemoryStorage();
    open(storage, NOON);
    expect(open(storage, NOON + TOUR_AGAIN_AFTER_MS)).toBe(true);
    // The hour runs from the latest load, not from the first.
    expect(open(storage, NOON + TOUR_AGAIN_AFTER_MS + 59 * MINUTE)).toBe(false);
  });

  it('plays for someone updating from a version that only noted the first visit', () => {
    const storage = new MemoryStorage();
    storage.setItem('orrery.cinematic-seen.v1', '1');
    expect(open(storage, NOON)).toBe(true);
  });

  it('does not get stuck on a damaged time or a clock that was set back', () => {
    const storage = new MemoryStorage();
    open(storage, NOON + 24 * 60 * MINUTE);
    expect(open(storage, NOON)).toBe(true);
    expect(open(storage, NOON + MINUTE)).toBe(false);
    for (const key of storage.values.keys()) storage.setItem(key, 'noon');
    expect(open(storage, NOON + 2 * MINUTE)).toBe(true);
  });

  it('never plays by itself under reduced motion', () => {
    const storage = new MemoryStorage();
    expect(open(storage, NOON, { prefersReducedMotion: true })).toBe(false);
    expect(open(storage, NOON + 2 * TOUR_AGAIN_AFTER_MS, { prefersReducedMotion: true })).toBe(false);
  });

  it('is not used up by a visit to the Observatory', () => {
    const storage = new MemoryStorage();
    expect(open(storage, NOON, { observatoryMode: true })).toBe(false);
    expect(open(storage, NOON + MINUTE)).toBe(true);
  });

  it('counts a return after a long absence as an opening', () => {
    const storage = new MemoryStorage();
    open(storage, NOON);
    rememberOpened(storage, NOON + 3 * TOUR_AGAIN_AFTER_MS);
    expect(open(storage, NOON + 3 * TOUR_AGAIN_AFTER_MS + 10 * MINUTE)).toBe(false);
  });

  it('is skipped when the time cannot be stored', () => {
    const storage = {
      getItem: () => { throw new Error('unavailable'); },
      setItem: () => { throw new Error('unavailable'); },
    };
    expect(claimLaunchTour(storage, { observatoryMode: false, prefersReducedMotion: false, now: NOON })).toBe(false);
    expect(claimLaunchTour(null, { observatoryMode: false, prefersReducedMotion: false, now: NOON })).toBe(false);
    expect(() => rememberOpened(storage, NOON)).not.toThrow();
    expect(() => rememberOpened(null, NOON)).not.toThrow();
  });
});

describe('coming back to an open page', () => {
  function page(visibilityState: DocumentVisibilityState = 'visible') {
    const target = new EventTarget();
    const doc = {
      visibilityState,
      addEventListener: target.addEventListener.bind(target),
      removeEventListener: target.removeEventListener.bind(target),
    };
    const show = (state: DocumentVisibilityState) => {
      doc.visibilityState = state;
      target.dispatchEvent(new Event('visibilitychange'));
    };
    return { doc: doc as unknown as Document, show };
  }

  it('calls back after an hour out of sight, not after a short one', () => {
    const { doc, show } = page();
    const onReturn = vi.fn();
    let now = NOON;
    watchLongAbsence(doc, onReturn, () => now);
    show('hidden');
    now += 59 * MINUTE;
    show('visible');
    expect(onReturn).not.toHaveBeenCalled();
    show('hidden');
    now += TOUR_AGAIN_AFTER_MS;
    show('visible');
    expect(onReturn).toHaveBeenCalledTimes(1);
  });

  it('does not count the time the page was being looked at', () => {
    const { doc, show } = page();
    const onReturn = vi.fn();
    let now = NOON;
    watchLongAbsence(doc, onReturn, () => now);
    now += 5 * TOUR_AGAIN_AFTER_MS;
    show('hidden');
    now += MINUTE;
    show('visible');
    expect(onReturn).not.toHaveBeenCalled();
  });

  it('counts from the load for a page opened in the background', () => {
    const { doc, show } = page('hidden');
    const onReturn = vi.fn();
    let now = NOON;
    watchLongAbsence(doc, onReturn, () => now);
    now += TOUR_AGAIN_AFTER_MS;
    show('visible');
    expect(onReturn).toHaveBeenCalledTimes(1);
  });

  it('stops when told to', () => {
    const { doc, show } = page('hidden');
    const onReturn = vi.fn();
    let now = NOON;
    const stop = watchLongAbsence(doc, onReturn, () => now);
    stop();
    now += TOUR_AGAIN_AFTER_MS;
    show('visible');
    expect(onReturn).not.toHaveBeenCalled();
  });
});
