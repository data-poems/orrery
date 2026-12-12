import { describe, it, expect, vi } from 'vitest';
import { getConstellationCentroid } from '../lib/constellationCentroids';
import { raDecTo3D } from '../lib/kepler';
import { CAMS } from '../data/planets';

/**
 * Regression guard: observatory / Earth Observer must keep `observe: true`
 * so CamCtrl does not fight user OrbitControls drags.
 */
describe('CamCtrl observe preset contract', () => {
  it('aims at constellation lines in the same frame as the rendered sky', async () => {
    const line = { id: 'Ori', geometry: { type: 'LineString', coordinates: [[89, 0], [91, 0]] } };
    vi.stubGlobal('fetch', async () => ({ json: async () => ({ features: [line] }) }));
    try {
      const target = await getConstellationCentroid('Ori');
      const expected = raDecTo3D(90, 0, 300);
      expected.forEach((value, i) => expect(target?.[i]).toBeCloseTo(value, 8));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('Earth Observer preset is observe + follow Earth', () => {
    const preset = CAMS.find(c => c.label === 'Earth Observer');
    expect(preset).toBeDefined();
    expect(preset?.observe).toBe(true);
    expect(preset?.follow).toBe(2);
  });
});
