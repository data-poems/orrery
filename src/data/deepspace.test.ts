import { expect, it } from 'vitest';
import { SPACECRAFT } from './deepspace';

// Distance from the Sun on 2026-01-01 and 2026-12-27, then heliocentric
// J2000 right ascension and declination in mid-2026. JPL Horizons.
it.each([
  ['Voyager 1', 169.26, 172.77, 258.9, 12.2],
  ['Voyager 2', 141.71, 144.84, 303.1, -59.5],
  ['Pioneer 10', 140.06, 142.52, 79.1, 26.1],
  ['Pioneer 11', 116.21, 118.51, 284.4, -8.9],
  ['New Horizons', 63.58, 66.39, 289.7, -20.2],
])('%s is where it was in 2026', (name, from, to, ra, dec) => {
  const craft = SPACECRAFT.find(s => s.name === name)!;
  expect(craft.distAU).toBeGreaterThanOrEqual(from);
  expect(craft.distAU).toBeLessThanOrEqual(to);
  expect(Math.abs(craft.ra - ra)).toBeLessThan(1);
  expect(Math.abs(craft.dec - dec)).toBeLessThan(1);
});
