/*
 * Where to draw a near-Earth object whose orbit is not known.
 *
 * NASA's feed gives how far the object passes from Earth, not where it is.
 * Without orbital elements the honest picture is a dot that far from Earth,
 * in a direction that is arbitrary but stable for the object.
 */
import { ALL_BODIES } from '../data/planets';
import { DEG, planetXYZ, type NEO } from './kepler';

const EARTH = ALL_BODIES.find(b => b.name === 'Earth')!;

/**
 * Earth is drawn far larger than life (see its `radius`), so a pass closer
 * than this would put the dot inside the globe. Such a dot sits just clear of
 * the surface instead.
 */
export const NEO_MIN_DRAWN_AU = EARTH.radius + 0.02;

export function neoFallbackPosition(neo: Pick<NEO, 'id' | 'missAU'>, jd: number): [number, number, number] {
  const earth = planetXYZ(EARTH, (jd - 2451545) / 36525);
  const angle = ((parseInt(neo.id.slice(-4), 16) || 0) % 360) * DEG;
  const dist = Math.max(neo.missAU, NEO_MIN_DRAWN_AU);
  return [earth[0] + dist * Math.cos(angle), earth[1], earth[2] + dist * Math.sin(angle)];
}
