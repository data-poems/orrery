import { describe, expect, it } from 'vitest';
import { getMoonsForPlanet, moonPositionAt } from './moons';
import { ALL_BODIES } from './planets';
import { moonOrbitPath } from '../lib/kepler';

// Moons whose orbital angular momentum points south of the ecliptic in
// JPL Horizons state vectors (2026-12-27): the Uranian five, Triton and
// Pluto's five. The other nineteen run anticlockwise seen from the north.
const CLOCKWISE = new Set(['Miranda', 'Ariel', 'Umbriel', 'Titania', 'Oberon', 'Triton',
  'Charon', 'Styx', 'Nix', 'Kerberos', 'Hydra']);
const moons = ALL_BODIES.flatMap((_, i) => getMoonsForPlanet(i));

describe('moon motion', () => {
  it('covers all thirty moons', () => {
    expect(moons).toHaveLength(30);
  });

  it.each(moons.map(m => [m.name, m] as const))('%s orbits in the right direction', (name, m) => {
    const a = moonPositionAt(m, [0, 0, 0], 2461401.5);
    const b = moonPositionAt(m, [0, 0, 0], 2461401.5 + m.period / 50);
    // Scene axes are [x, north, -y], so this is the north component of a × b.
    const north = a[2] * b[0] - a[0] * b[2];
    expect(north > 0).toBe(!CLOCKWISE.has(name));
  });

  // Geocentric ecliptic longitude of the Moon, JPL Horizons. A circular orbit
  // cannot do better than the Moon's equation of centre, about 6 degrees.
  it.each([[2451545, 223.32], [2461401.5, 136.21], [2474033.5, 254.64]])('the Moon on JD %f', (jd, lon) => {
    const p = moonPositionAt(moons[0], [0, 0, 0], jd);
    const app = Math.atan2(-p[2], p[0]) * 180 / Math.PI;
    expect(Math.abs(((app - lon + 540) % 360 + 360) % 360 - 180)).toBeLessThan(8);
  });

  it.each(['Iapetus', 'Triton', 'Miranda'])('%s stays on its drawn orbit line', (name) => {
    const m = moons.find(x => x.name === name)!;
    const p = moonPositionAt(m, [0, 0, 0], 2451545 + m.period / 8);
    const q = moonOrbitPath(m.a, m.i)[8];
    expect(Math.hypot(p[0] - q.x, p[1] - q.y, p[2] - q.z)).toBeLessThan(1e-9);
  });
});
