import { describe, expect, it } from 'vitest';
import { parseSolarWindSpeed } from './solarWind';

describe('parseSolarWindSpeed', () => {
  it('reads the current list format', () => {
    expect(parseSolarWindSpeed([{ proton_speed: 429, time_tag: '2026-11-12T17:42:00Z' }])).toBe('429 km/s');
  });

  it('reads the older object format', () => {
    expect(parseSolarWindSpeed({ WindSpeed: '512.4', TimeStamp: '2025-01-01 00:00:00.000' })).toBe('512 km/s');
  });

  it('shows nothing when the speed is missing or not a number', () => {
    expect(parseSolarWindSpeed([])).toBeNull();
    expect(parseSolarWindSpeed([{ proton_speed: null }])).toBeNull();
    expect(parseSolarWindSpeed({ WindSpeed: 'n/a' })).toBeNull();
    expect(parseSolarWindSpeed(null)).toBeNull();
    expect(parseSolarWindSpeed('error')).toBeNull();
  });

  it('with the current time, shows a fresh reading and hides a stale one', () => {
    const now = Date.parse('2026-12-28T01:00:00Z');
    expect(parseSolarWindSpeed([{ proton_speed: 403, time_tag: '2026-12-28T00:56:00Z' }], now)).toBe('403 km/s');
    expect(parseSolarWindSpeed([{ proton_speed: 399, time_tag: '2026-12-25T00:56:00Z' }], now)).toBeNull();
    expect(parseSolarWindSpeed({ WindSpeed: '512.4', TimeStamp: '2026-12-28 00:30:00.000' }, now)).toBe('512 km/s');
    expect(parseSolarWindSpeed({ WindSpeed: '512.4', TimeStamp: '2026-12-27 00:30:00.000' }, now)).toBeNull();
  });

  it('with the current time, hides a reading that carries no readable time', () => {
    expect(parseSolarWindSpeed([{ proton_speed: 403 }], Date.now())).toBeNull();
    expect(parseSolarWindSpeed([{ proton_speed: 403, time_tag: 'soon' }], Date.now())).toBeNull();
  });
});
