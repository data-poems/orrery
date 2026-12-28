import { describe, it, expect } from 'vitest';
import { oortVisibility } from './oortCloud';
import { OORT_CLOUD } from '../data/deepspace';
import { CINEMATIC_START_DISTANCE, cinematicPose } from './cinematicPath';
import { CAMS } from '../data/planets';

describe('Oort cloud', () => {
  it('is not drawn among the planets and is fully drawn from its inner edge out', () => {
    expect(oortVisibility(0.5)).toBe(0);
    expect(oortVisibility(110)).toBe(0);
    expect(oortVisibility(OORT_CLOUD.innerRadius * 1.5)).toBe(1);
    expect(oortVisibility(CINEMATIC_START_DISTANCE)).toBe(1);
  });

  it('shows in the Oort and Stellar views', () => {
    for (const label of ['Oort', 'Stellar']) {
      const cam = CAMS.find((c) => c.label === label)!;
      expect(oortVisibility(Math.hypot(...cam.pos))).toBeGreaterThan(0.3);
    }
  });

  it('is gone before the tour reaches the planets', () => {
    // Orbit rings start to draw inside 600; the cloud must be out by then.
    for (let t = 0; t <= 22; t += 0.1) {
      const d = cinematicPose(t, [1, 0, 0]).dist;
      if (d < 600) expect(oortVisibility(d)).toBe(0);
    }
  });

  it('the whole outline fits the opening frame on a wide screen', () => {
    const halfFov = (55 * Math.PI) / 360;
    expect(Math.asin(OORT_CLOUD.outerRadius / CINEMATIC_START_DISTANCE)).toBeLessThan(halfFov);
  });
});
