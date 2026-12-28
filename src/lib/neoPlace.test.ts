import { expect, it } from 'vitest';
import { ALL_BODIES } from '../data/planets';
import { planetXYZ } from './kepler';
import { NEO_MAX_SCREEN_PX, NEO_MIN_DRAWN_AU, neoDotScale, neoFallbackPosition } from './neoPlace';

const jd = 2461401.5;
const earth = planetXYZ(ALL_BODIES[2], (jd - 2451545) / 36525);
const fromEarth = (p: number[]) => Math.hypot(p[0] - earth[0], p[1] - earth[1], p[2] - earth[2]);

// Three objects from NASA's feed for 2026-12-27: id, miss distance in AU.
it.each([['3486476', 0.387], ['3612847', 0.248], ['3976579', 0.115]])(
  'object %s is drawn at its miss distance from Earth', (id, missAU) => {
    expect(fromEarth(neoFallbackPosition({ id, missAU }, jd))).toBeCloseTo(missAU, 9);
  });

it('keeps a very close pass clear of the enlarged Earth', () => {
  expect(fromEarth(neoFallbackPosition({ id: '54321', missAU: 0.002 }, jd))).toBeCloseTo(NEO_MIN_DRAWN_AU, 9);
  expect(NEO_MIN_DRAWN_AU).toBeGreaterThan(ALL_BODIES[2].radius);
});

it('follows Earth round the Sun', () => {
  const later = jd + 180;
  const earthLater = planetXYZ(ALL_BODIES[2], (later - 2451545) / 36525);
  const p = neoFallbackPosition({ id: '3486476', missAU: 0.387 }, later);
  expect(Math.hypot(p[0] - earthLater[0], p[2] - earthLater[2])).toBeCloseTo(0.387, 9);
});

it('caps a dot near the camera and leaves a far one alone', () => {
  const pxRadius = (r: number, d: number) =>
    (r * neoDotScale(r, d, 55, 720) * 720) / (2 * d * Math.tan((55 / 2) * Math.PI / 180));
  expect(pxRadius(0.022, 0.3)).toBeCloseTo(NEO_MAX_SCREEN_PX, 6);
  expect(pxRadius(0.006, 0.1)).toBeCloseTo(NEO_MAX_SCREEN_PX, 6);
  expect(neoDotScale(0.022, 40, 55, 720)).toBe(1);
  expect(neoDotScale(0.022, 0, 55, 720)).toBe(1);
});
