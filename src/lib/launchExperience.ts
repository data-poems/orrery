const OPENED_AT_STORAGE_ID = 'orrery.opened-at.v1';

/** The opening tour plays again once it has been this long. */
export const TOUR_AGAIN_AFTER_MS = 60 * 60 * 1000;

type LaunchStorage = Pick<Storage, 'getItem' | 'setItem'>;

export interface LaunchTourOptions {
  observatoryMode: boolean;
  prefersReducedMotion: boolean;
  now: number;
}

/** Remembers when the app was opened, or came back after a long absence. */
export function rememberOpened(storage: LaunchStorage | null, now: number): void {
  try {
    storage?.setItem(OPENED_AT_STORAGE_ID, String(now));
  } catch {
    // Private browsing and managed devices can reject persistent storage.
  }
}

/**
 * Decides, once per load and before React mounts, whether the opening tour
 * plays: on a first visit, and whenever the last load was over an hour ago. A
 * reload within the hour opens straight into the interactive view, so an
 * interrupted tour does not start over.
 *
 * If storage is unavailable, skip the tour. Nothing could tell a reload from a
 * new visit, and it would play on every load.
 */
export function claimLaunchTour(
  storage: LaunchStorage | null,
  { observatoryMode, prefersReducedMotion, now }: LaunchTourOptions,
): boolean {
  if (observatoryMode || !storage) return false;
  try {
    const openedAt = Number(storage.getItem(OPENED_AT_STORAGE_ID) ?? NaN);
    storage.setItem(OPENED_AT_STORAGE_ID, String(now));
    // A missing, damaged or future time (the clock was set back) is not recent.
    const recent = openedAt <= now && now - openedAt < TOUR_AGAIN_AFTER_MS;
    return !recent && !prefersReducedMotion;
  } catch {
    return false;
  }
}

type PageVisibility = Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'>;

/**
 * Calls back when the page is shown again after an hour or more out of sight.
 * A phone keeps the app in memory, so coming back to it is often not a load.
 * Time spent looking at the app never counts: nobody is interrupted.
 */
export function watchLongAbsence(
  page: PageVisibility,
  onReturn: () => void,
  now: () => number = Date.now,
): () => void {
  let hiddenAt = page.visibilityState === 'hidden' ? now() : null;
  const onChange = () => {
    if (page.visibilityState === 'hidden') {
      hiddenAt ??= now();
      return;
    }
    const since = hiddenAt;
    hiddenAt = null;
    if (since !== null && now() - since >= TOUR_AGAIN_AFTER_MS) onReturn();
  };
  page.addEventListener('visibilitychange', onChange);
  return () => page.removeEventListener('visibilitychange', onChange);
}
