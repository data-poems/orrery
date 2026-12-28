/**
 * Comet data types and notable comet metadata.
 */

export interface CometDef {
  name: string;
  designation: string;
  q: number;       // perihelion distance (AU)
  e: number;       // eccentricity
  i: number;       // inclination (deg)
  om: number;      // longitude of ascending node (deg)
  w: number;       // argument of perihelion (deg)
  tp_jd: number;   // perihelion time (JD)
  epoch_jd: number;
  H: number;       // absolute magnitude
  type: string;    // designation prefix: P = periodic, C = not designated periodic
  notable: boolean;
}

/**
 * Periodic means a period under 200 years (the JPL and Minor Planet Center
 * convention). A few comets keep a C/ designation on such an orbit, so the
 * period from q and e decides alongside the prefix.
 */
export function isPeriodicComet(c: Pick<CometDef, 'type' | 'q' | 'e'>): boolean {
  return c.type === 'P' || (c.e < 1 && (c.q / (1 - c.e)) ** 1.5 < 200);
}

/** Curated descriptions for notable comets */
