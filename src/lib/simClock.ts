/*
 * Sim clock cadence. At real-time speed nothing reads the clock more finely
 * than once a second: julianDate() drops milliseconds and the on-screen clock
 * shows minutes. Accelerated time needs the fast tick so motion stays smooth.
 */
export const REALTIME_TICK_MS = 1000;
export const ACCELERATED_TICK_MS = 16;

export function simClockTickMs(speed: number): number {
  return speed === 1 ? REALTIME_TICK_MS : ACCELERATED_TICK_MS;
}

/**
 * Wall-clock time since the previous call, for advancing the sim clock by
 * what really passed. Timers are throttled or skipped in a hidden tab, so
 * adding a fixed step per tick left the clock behind for good.
 */
export function createElapsedTimer(now: () => number = Date.now): () => number {
  let last = now();
  return () => {
    const current = now();
    const elapsed = Math.max(0, current - last);
    last = current;
    return elapsed;
  };
}
