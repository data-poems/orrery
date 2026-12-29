import { describe, it, expect } from 'vitest';
import { bakeHaze, oortStandoff, oortVisibility } from './oortCloud';
import { OORT_CLOUD } from '../data/deepspace';
import { CINEMATIC_START_DISTANCE, cinematicPose } from './cinematicPath';
import { CAMS } from '../data/planets';

describe('Oort cloud', () => {
  it('is not drawn among the planets and is fully drawn from its inner edge out', () => {
    expect(oortVisibility(0.5)).toBe(0);
    expect(oortVisibility(30)).toBe(0);
    expect(oortVisibility(OORT_CLOUD.innerRadius * 1.5)).toBe(1);
    expect(oortVisibility(CINEMATIC_START_DISTANCE)).toBe(1);
  });

  it('shows in the Oort and Stellar views', () => {
    for (const label of ['Oort', 'Stellar']) {
      const cam = CAMS.find((c) => c.label === label)!;
      expect(oortVisibility(Math.hypot(...cam.pos))).toBeGreaterThan(0.3);
    }
  });

  it('still surrounds the orbits as the tour brings them in, then goes', () => {
    let last = 1;
    for (let t = 0; t <= 22; t += 0.1) {
      const d = cinematicPose(t, [1, 0, 0]).dist;
      const k = oortVisibility(d);
      expect(k).toBeLessThanOrEqual(last);
      last = k;
      if (d < 600 && d > 200) expect(k).toBeGreaterThan(0.3);
      if (d < 30) expect(k).toBe(0);
    }
  });

  it('opens steadily around the camera the whole way in, on any screen', () => {
    // Distance to the Sun in the shell's radii, as drawn. Under 1, haze is all around.
    const drawn = (d: number, aspect: number) => Math.hypot(oortStandoff(d, aspect), d / OORT_CLOUD.outerRadius);
    for (const aspect of [16 / 9, 1, 390 / 844]) {
      let last = Infinity;
      for (let d = CINEMATIC_START_DISTANCE; d > 40; d *= 0.8) {
        const now = drawn(d, aspect);
        expect(now).toBeLessThan(last * 0.995);
        expect(now).toBeGreaterThan(last === Infinity ? 1 : last * 0.7);
        last = now;
      }
    }
    // Within a fifth of its true size from outside, and around the camera among the orbits.
    expect(drawn(CINEMATIC_START_DISTANCE, 16 / 9)).toBeLessThan(1.2 * CINEMATIC_START_DISTANCE / OORT_CLOUD.outerRadius);
    expect(drawn(300, 16 / 9)).toBeLessThan(1);
  });

  it('bakes haze that repeats without a seam and has thick and thin places', () => {
    const n = 24;
    const v = bakeHaze(n);
    expect(v).toHaveLength(n ** 3);
    expect(Math.max(...v) - Math.min(...v)).toBeGreaterThan(100);
    // Across the seam the change is no bigger than the biggest one inside.
    let inside = 0, seam = 0;
    for (let i = 0; i < n * n; i++) {
      for (let x = 1; x < n; x++) inside = Math.max(inside, Math.abs(v[i * n + x] - v[i * n + x - 1]));
      seam = Math.max(seam, Math.abs(v[i * n] - v[i * n + n - 1]));
    }
    expect(seam).toBeLessThanOrEqual(inside);
    expect(bakeHaze(n)).toEqual(v);
  });

  it('the whole cloud fits the opening frame on a wide screen', () => {
    const halfFov = (55 * Math.PI) / 360;
    expect(Math.asin(OORT_CLOUD.outerRadius / CINEMATIC_START_DISTANCE)).toBeLessThan(halfFov);
  });
});
