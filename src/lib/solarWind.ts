/*
 * NOAA SWPC solar wind speed summary.
 * https://services.swpc.noaa.gov/products/summary/solar-wind-speed.json
 *
 * The feed used to be an object, {"WindSpeed": "429", "TimeStamp": "..."}.
 * It is now a one-row list, [{"proton_speed": 429, "time_tag": "..."}].
 * Read either, and return null for anything else so nothing is shown.
 *
 * Pass `now` (ms since 1970) to also drop a reading that is not live: one
 * stamped more than an hour ago, or with no readable time. NOAA keeps serving
 * the last reading when its feed stalls.
 */
export const SOLAR_WIND_MAX_AGE_MS = 3600_000;

function readingTime(fields: Record<string, unknown>): number {
  const stamp = fields.time_tag ?? fields.TimeStamp;
  if (typeof stamp !== 'string') return NaN;
  // Both formats are UTC; the older one has a space and no zone.
  const iso = stamp.trim().replace(' ', 'T');
  return Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`);
}

export function parseSolarWindSpeed(data: unknown, now?: number): string | null {
  const row: unknown = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== 'object') return null;
  const fields = row as Record<string, unknown>;
  if (now !== undefined && !(now - readingTime(fields) <= SOLAR_WIND_MAX_AGE_MS)) return null;
  const raw = fields.proton_speed ?? fields.WindSpeed;
  if (raw === null || raw === undefined || raw === '') return null;
  const speed = Number(raw);
  if (!Number.isFinite(speed) || speed <= 0) return null;
  return `${Math.round(speed)} km/s`;
}
