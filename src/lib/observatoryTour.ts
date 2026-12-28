/*
 * The Observatory's opening tour: a short lead line, then a few constellations
 * the camera pans to, one caption each. It plays once per browser, never
 * under reduced motion, and can be replayed from the Tour button.
 */

export interface ObservatoryTourStop {
  /** Constellation id to aim at, or null to leave the sky where it is. */
  id: string | null;
  title: string;
  line: string;
}

export const OBSERVATORY_TOUR_LEAD = 'The whole sky, seen from Earth';

export const OBSERVATORY_TOUR_STOPS: ObservatoryTourStop[] = [
  { id: 'Ori', title: 'Orion', line: 'the hunter and his belt' },
  { id: 'UMa', title: 'Ursa Major', line: 'the Great Bear holds the Big Dipper' },
  { id: 'Cru', title: 'Crux', line: 'the Southern Cross' },
  { id: null, title: 'Drag to turn the sky', line: 'tap a name for its best season' },
];

export const OBSERVATORY_TOUR_LEAD_MS = 3200;
/** One slow pan from a constellation to the next. */
export const OBSERVATORY_TOUR_GLIDE_MS = 4000;
/** How long a caption stays once the pan has arrived. */
export const OBSERVATORY_TOUR_HOLD_MS = 2600;

const SEEN_STORAGE_ID = 'orrery.observatory-tour-seen.v1';

type TourStorage = Pick<Storage, 'getItem' | 'setItem'>;

/**
 * Claims the one automatic tour. `?notour` in the address always skips it and
 * `?tour` always plays it; otherwise it plays on the first visit only, and
 * not at all when storage is unavailable or reduced motion is set.
 */
export function claimObservatoryTour(
  storage: TourStorage | null,
  options: { prefersReducedMotion: boolean; search: string },
): boolean {
  if (options.prefersReducedMotion) return false;
  if (/[?&]notour\b/.test(options.search)) return false;
  if (/[?&]tour\b/.test(options.search)) return true;
  if (!storage) return false;
  try {
    if (storage.getItem(SEEN_STORAGE_ID) === '1') return false;
    storage.setItem(SEEN_STORAGE_ID, '1');
    return true;
  } catch {
    return false;
  }
}
