/// <reference types="node" />
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { cometXYZ, moonPhase, solarLongitude, ringQuaternion, jdToDate, julianDate, planetXYZ, raDecTo3D, orbitPath, orbitPathEpoch, moonOrbitPath } from './kepler';
import { heliocentricXYZ, NEARBY_STARS, raDecToSphere } from '../data/deepspace';
import type { PlanetDef } from './kepler';

/** Minimal Earth/Mars/Jupiter defs (J2000 epoch) for golden-vector tests. */
const EARTH: PlanetDef = {
  name: 'Earth', a: 1, e: 0.01671, I: 0, L: 100.465, wBar: 102.938, omega: 0,
  aR: 0.0000056, eR: -0.00004, IR: -0.013, LR: 35999.372, wR: 0.323, oR: 0,
  radius: 0.06, tex: 'earth', color: '#4488cc', period: 365.25,
  distAU: '1', moons: 1, type: 'Terrestrial', surfaceTemp: '', gravity: '',
};
const MARS: PlanetDef = {
  name: 'Mars', a: 1.52371, e: 0.09339, I: 1.85, L: -4.553, wBar: -23.944, omega: 49.56,
  aR: 0.0000185, eR: 0.00008, IR: -0.008, LR: 19140.303, wR: 0.444, oR: -0.293,
  radius: 0.045, tex: 'mars', color: '#cc6644', period: 686.98,
  distAU: '1.52', moons: 2, type: 'Terrestrial', surfaceTemp: '', gravity: '',
};
const JUPITER: PlanetDef = {
  name: 'Jupiter', a: 5.20289, e: 0.04839, I: 1.304, L: 34.396, wBar: 14.728, omega: 100.474,
  aR: -0.0001161, eR: -0.00013, IR: -0.002, LR: 3034.746, wR: 0.213, oR: 0.205,
  radius: 0.16, tex: 'jupiter', color: '#cc9966', period: 4332.59,
  distAU: '5.2', moons: 115, type: 'Gas Giant', surfaceTemp: '', gravity: '',
};

const TOL = 0.005;

/** JPL Horizons–style samples (heliocentric ecliptic, AU). T = centuries from J2000. */
const GOLDEN: Array<{ label: string; T: number; body: PlanetDef; expected: [number, number, number] }> = [
  { label: 'Earth J2000', T: 0, body: EARTH, expected: [-0.1772, 0.0000, -0.9672] },
  { label: 'Mars J2000', T: 0, body: MARS, expected: [1.3907, -0.0345, 0.0134] },
  { label: 'Jupiter J2000', T: 0, body: JUPITER, expected: [3.9983, -0.1017, -2.9457] },
  { label: 'Earth 2024-01-01', T: 0.24013, body: EARTH, expected: [-0.2555, -0.0001, -0.9495] },
];

function dist(a: [number, number, number], b: [number, number, number]) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

describe('planetXYZ golden vectors', () => {
  for (const { label, T, body, expected } of GOLDEN) {
    it(`${label} within ${TOL} AU`, () => {
      const pos = planetXYZ(body, T) as [number, number, number];
      expect(dist(pos, expected)).toBeLessThan(TOL);
    });
  }
});

describe('raDecTo3D round-trip', () => {
  it('aligns star and deep-space directions in the ecliptic frame', () => {
    const star = raDecTo3D(101.287215, -16.716116, 1); // Sirius in stars.hyg-8.json
    const { ra, dec } = NEARBY_STARS.find(s => s.name === 'Sirius A/B')!;
    const marker = heliocentricXYZ(ra, dec, 1);
    expect(dist(star, marker)).toBeLessThan(0.001); // rounded marker coordinates
    expect(dist(raDecToSphere(ra, dec, 1), marker)).toBeLessThan(1e-12);
    expect(raDecTo3D(90, 23.4, 1)[1]).toBeCloseTo(0, 12);
  });

  it('places points on sphere radius', () => {
    const p = raDecTo3D(83.8, -5.4, 300, false);
    const r = Math.hypot(p[0], p[1], p[2]);
    expect(r).toBeCloseTo(300, 3);
  });
});

describe('julianDate', () => {
  it('starts the Julian day at noon UTC', () => {
    expect(julianDate(new Date('2000-01-01T00:00:00Z'))).toBe(2451544.5);
    expect(julianDate(new Date('2000-01-01T12:00:00Z'))).toBe(2451545);
  });

  it('round-trips UTC dates at whole-second resolution', () => {
    for (const iso of ['2000-01-01T00:00:00Z', '2000-01-01T12:00:00Z', '2024-02-29T23:59:59Z']) {
      const date = new Date(iso);
      expect(jdToDate(julianDate(date))).toEqual(date);
    }
  });
});

describe('jdToDate in early years', () => {
  it.each(['0001-01-01T00:00:00.000Z', '0050-06-01T00:00:00.000Z', '1500-03-01T00:00:00.000Z', '1582-10-10T00:00:00.000Z'])(
    '%s survives the trip to a Julian date and back', (iso) => {
      expect(jdToDate(julianDate(new Date(iso))).toISOString()).toBe(iso);
    });
});

describe('orbit line geometry stays stable while time runs', () => {
  const DAY = 1 / 36525;

  it('keeps one orbit epoch for the whole simulated day', () => {
    const start = julianDate(new Date('2026-09-05T17:10:53Z'));
    const later = julianDate(new Date('2026-09-05T18:10:54Z'));
    const tStart = (start - 2451545) / 36525;
    const tLater = (later - 2451545) / 36525;
    expect(tLater).not.toBe(tStart);
    expect(orbitPathEpoch(tLater)).toBe(orbitPathEpoch(tStart));
    expect(orbitPathEpoch(tStart + DAY)).toBeGreaterThan(orbitPathEpoch(tStart));
  });

  it('draws the same ellipse as the exact epoch to within a micro-AU', () => {
    const T = 0.2678912345;
    const exact = orbitPath(JUPITER, T);
    const held = orbitPath(JUPITER, orbitPathEpoch(T));
    const worst = Math.max(...exact.map((p, i) => p.distanceTo(held[i])));
    expect(worst).toBeLessThan(1e-6);
  });

  it('matches the world-space moon orbit once translated to the parent', () => {
    const parent: [number, number, number] = [-4.81, 0.11, 1.37];
    const a = 0.09, incDeg = 1.8;
    const inc = incDeg * (Math.PI / 180);
    const local = moonOrbitPath(a, incDeg);
    expect(local).toHaveLength(65);
    local.forEach((p, i) => {
      const theta = (i / 64) * Math.PI * 2;
      expect(p.x + parent[0]).toBeCloseTo(parent[0] + a * Math.cos(theta), 12);
      expect(p.y + parent[1]).toBeCloseTo(parent[1] + a * Math.sin(inc) * Math.sin(theta), 12);
      expect(p.z + parent[2]).toBeCloseTo(parent[2] - a * Math.sin(theta) * Math.cos(inc), 12);
    });
  });
});

describe('comets on hyperbolic orbits', () => {
  const comets = JSON.parse(readFileSync('public/data/comets.json', 'utf8')) as {
    name: string; q: number; e: number; i: number; om: number; w: number; tp_jd: number;
  }[];
  // Distance from the Sun on 2026-12-27 00:00 UT, JPL Horizons (centre 500@10), in AU.
  const HORIZONS_AU: [string, number][] = [
    ['C/2019 L3', 13.70], ['C/2022 N2', 5.78], ['C/2025 M3', 6.56],
    ['C/2020 V2', 11.49], ['C/2014 UN271', 13.32], ['C/2022 R6', 7.32],
  ];

  it.each(HORIZONS_AU)('%s is at its Horizons distance', (name, au) => {
    const c = comets.find(x => x.name.startsWith(name))!;
    expect(c.e).toBeGreaterThan(1.001);
    const r = Math.hypot(...cometXYZ(c.q, c.e, c.i, c.om, c.w, c.tp_jd, 2461401.5));
    expect(Math.abs(r - au)).toBeLessThan(0.1);
  });
});

describe("Saturn's rings", () => {
  // IAU pole of Saturn at J2000 (Archinal et al. 2018).
  const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(ringQuaternion(40.589, 83.537));

  it('lie square to the pole', () => {
    const pole = new THREE.Vector3(...raDecTo3D(40.589, 83.537, 1));
    expect(normal.angleTo(pole)).toBeLessThan(1e-9);
  });

  it('are tipped 28 degrees from the ecliptic, toward ecliptic longitude 80', () => {
    // Scene axes are [x, north, -y].
    expect(Math.acos(normal.y) * 180 / Math.PI).toBeCloseTo(28.05, 1);
    expect(Math.atan2(-normal.z, normal.x) * 180 / Math.PI).toBeCloseTo(79.5, 0);
  });
});

describe('moon phase name', () => {
  // Moon minus Sun in geocentric ecliptic longitude, JPL Horizons. Each name
  // covers 45 degrees centred on its phase, so Full Moon runs 157.5 to 202.5.
  it.each([
    [2461401.5, 221.4, 'Waning Gibbous'],
    [2474033.5, 130.0, 'Waxing Gibbous'],
    [2451545.0, 302.9, 'Waning Crescent'],
  ])('JD %f, elongation %f, is %s', (jd, _elongation, name) => {
    expect(moonPhase(jd).name).toBe(name);
  });

  it('is New Moon either side of conjunction', () => {
    expect(moonPhase(2451550.1 - 1).name).toBe('New Moon');
    expect(moonPhase(2451550.1 + 1).name).toBe('New Moon');
  });
});

describe('solarLongitude', () => {
  // Sun seen from Earth, ecliptic longitude on the J2000 equinox, JPL Horizons.
  it.each([
    [2451545.0, 280.372],
    [2461401.5, 274.845],
    [2461588.5, 99.540],
    [2470000.5, 110.128],
  ])('matches Horizons at JD %f', (jd, lon) => {
    expect(Math.abs(solarLongitude(jd) - lon)).toBeLessThan(0.02);
  });
});
