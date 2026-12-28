import { describe, it, expect } from 'vitest';
import { planetXYZ } from '../lib/kepler';
import { MYTHOLOGY } from './mythology';
import {
  ALL_BODIES,
  buildTextureUrls,
  CAMS,
  CAM_LABEL_ORDER,
  camIndex,
  CAM_PRESET_LAYER_EFFECTS,
} from './planets';

describe('CAMS label integrity', () => {
  it('CAM_LABEL_ORDER matches CAMS array order', () => {
    expect(CAM_LABEL_ORDER).toEqual(CAMS.map(c => c.label));
  });

  it('keyboard presets 1-9 map to indices 0-8', () => {
    for (let i = 0; i < 9; i++) {
      expect(CAMS[i].key).toBe(String(i + 1));
    }
  });

  it('cinematic tour presets resolve by label', () => {
    expect(camIndex('Oort')).toBeGreaterThanOrEqual(0);
    expect(camIndex('System')).toBeGreaterThanOrEqual(0);
    expect(camIndex('Inner')).toBeGreaterThanOrEqual(0);
    expect(camIndex('Earth Observer')).toBeGreaterThanOrEqual(0);
  });

  it('Earth Observer uses observe mode', () => {
    const earthObs = CAMS.find(c => c.label === 'Earth Observer');
    expect(earthObs?.observe).toBe(true);
    expect(earthObs?.follow).toBe(2);
  });

  it('declarative layer effects cover tour presets', () => {
    expect(CAM_PRESET_LAYER_EFFECTS.Oort?.deepSpace).toBe(true);
    expect(CAM_PRESET_LAYER_EFFECTS.Stargazer?.constellationFocus).toBe(true);
  });
});

describe('planet texture URLs', () => {
  it('uses bundled textures for Uranus and Neptune', () => {
    const textures = buildTextureUrls(false);

    expect(textures.uranus).toMatch(/textures\/uranus_2k\.jpg$/);
    expect(textures.neptune).toMatch(/textures\/neptune_2k\.jpg$/);
    expect(Object.values(textures).some(url => url.includes('cloudfront.net'))).toBe(false);
  });
});

describe('dwarf planet positions', () => {
  const DEG = Math.PI / 180;
  // Julian date, then heliocentric ecliptic J2000 longitude and latitude from
  // JPL Horizons, from 1900 to 2100.
  const HORIZONS: [string, number, number, number][] = [
    ['Ceres', 2415020.5, 269.2829, -1.3677],
    ['Ceres', 2431149.5, 107.9932, 4.7761],
    ['Ceres', 2451545, 161.5136, 10.4565],
    ['Ceres', 2461401.5, 104.0335, 4.3108],
    ['Ceres', 2488069.5, 52.0304, -4.8531],
    ['Eris', 2415020.5, 353.6742, -33.0136],
    ['Eris', 2431149.5, 6.2212, -25.6056],
    ['Eris', 2451545, 19.1904, -15.5786],
    ['Eris', 2461401.5, 25.0641, -10.3596],
    ['Eris', 2488069.5, 42.3697, 6.1334],
  ];

  // Fixed elements drift from the perturbed orbit: Ceres by up to 5 degrees
  // a century from J2000, Eris by a fraction of a degree.
  it.each(HORIZONS)('%s on JD %f', (name, jd, lon, lat) => {
    const [x, z, negY] = planetXYZ(ALL_BODIES.find(b => b.name === name)!, (jd - 2451545) / 36525);
    const r = Math.hypot(x, negY, z);
    const dot = (x * Math.cos(lat * DEG) * Math.cos(lon * DEG)
      - negY * Math.cos(lat * DEG) * Math.sin(lon * DEG) + z * Math.sin(lat * DEG)) / r;
    expect(Math.acos(Math.min(1, dot)) / DEG).toBeLessThan(name === 'Ceres' ? 5.5 : 0.5);
  });
});

// Counts in JPL's satellite discovery table (ssd.jpl.nasa.gov/sats/discovery.html), read 2026-12-27.
it.each([['Mars', 2], ['Jupiter', 115], ['Saturn', 293], ['Uranus', 29], ['Neptune', 16]])('%s has %i known moons', (name, n) => {
  expect(ALL_BODIES.find(b => b.name === name)!.moons).toBe(n);
});

// Seasons are northern ones, for southern constellations too. Apus crosses the
// meridian at 21h in July, like its neighbours.
it.each(['Aps', 'TrA', 'Ara', 'Nor', 'Tel'])('%s is a summer constellation', (id) => {
  expect(MYTHOLOGY[id].season).toBe('Summer (S)');
});
