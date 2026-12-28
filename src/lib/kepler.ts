/*
 * Orbital mechanics — JPL Keplerian elements
 *
 * All angles in degrees unless suffixed with _rad.
 * Distances in AU (1 AU = 1 scene unit).
 * Coordinate output: [x, y_up, z] where y is ecliptic normal.
 */

import * as THREE from 'three';
import { calendarToJD } from './julianDate';

// ─── Types ──────────────────────────────────────────────────────────────────────

export type TexKey = 'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune';

export interface PlanetDef {
  name: string;
  a: number; e: number; I: number; L: number; wBar: number; omega: number;
  aR: number; eR: number; IR: number; LR: number; wR: number; oR: number;
  radius: number; tex: TexKey; color: string; period: number;
  hasRings?: boolean;
  isDwarf?: boolean;
  distAU: string; moons: number; type: string;
  surfaceTemp: string; gravity: string;
}

export interface NEO {
  id: string; name: string; dMin: number; dMax: number; hazardous: boolean;
  missLunar: number; missAU: number; missKm: number;
  velKms: number; date: string; url: string;
  orbit?: {
    a: number; e: number; i: number; om: number; w: number;
    ma: number; epoch: number;
    loaded: boolean;
    /** True when JPL SBDB was unavailable and a placeholder orbit is shown. */
    synthetic?: boolean;
  };
}

export interface CamPreset {
  key: string; label: string;
  pos: [number, number, number];
  tgt: [number, number, number];
  follow?: number;
  autoRotate?: boolean;
  /** An overview of the system: stands further back on a narrow screen so the
   *  same width of the system shows (see portraitFit). */
  fitWidth?: boolean;
  /** When true with `follow`, camera position equals followed body's position
   *  (with a tiny epsilon offset for OrbitControls). Used for Earth Observer mode. */
  observe?: boolean;
}

export interface FocusTarget {
  planetIdx: number;
  pos: [number, number, number];
  moonIdx?: number;
}

// ─── Constants ──────────────────────────────────────────────────────────────────

export const DEG = Math.PI / 180;
const norm = (d: number) => ((d % 360) + 360) % 360;

// ─── Julian date ────────────────────────────────────────────────────────────────

export function julianDate(date: Date): number {
  const y = date.getUTCFullYear(), m = date.getUTCMonth() + 1;
  const d = date.getUTCDate() + date.getUTCHours() / 24 + date.getUTCMinutes() / 1440 + date.getUTCSeconds() / 86400;
  return calendarToJD(y, m, d);
}

/**
 * Astronomical Julian Date → UTC Date (Fliegel/Richards). Expects a true
 * astronomical JD (noon-based, e.g. catalog `tp_jd` / `epoch_jd` values), so a
 * perihelion time converts to its real calendar date.
 */
export function jdToDate(jd: number): Date {
  const J = jd + 0.5;
  const Z = Math.floor(J);
  const F = J - Z;
  let A = Z;
  if (Z >= 2299161) {
    const alpha = Math.floor((Z - 1867216.25) / 36524.25);
    A = Z + 1 + alpha - Math.floor(alpha / 4);
  }
  const B = A + 1524;
  const C = Math.floor((B - 122.1) / 365.25);
  const D = Math.floor(365.25 * C);
  const E = Math.floor((B - D) / 30.6001);
  const dayF = B - D - Math.floor(30.6001 * E) + F;
  const day = Math.floor(dayF);
  const month = E < 14 ? E - 1 : E - 13;
  const year = month > 2 ? C - 4716 : C - 4715;
  const frac = dayF - day;
  const ms = Math.round(frac * 86400000);
  return new Date(Date.UTC(year, month - 1, day) + ms);
}

// ─── Kepler's equation (Newton-Raphson) ─────────────────────────────────────────

function solveKepler(M_deg: number, e: number): number {
  const M = norm(M_deg) * DEG;
  let E = M;
  for (let i = 0; i < 30; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-10) break;
  }
  return E;
}

// ─── Heliocentric XYZ from Keplerian elements ──────────────────────────────────

export function planetXYZ(p: PlanetDef, T: number): [number, number, number] {
  const a = p.a + p.aR * T, e = p.e + p.eR * T;
  const I = (p.I + p.IR * T) * DEG;
  const Om = norm(p.omega + p.oR * T) * DEG;
  const wBar = norm(p.wBar + p.wR * T);
  const E = solveKepler(p.L + p.LR * T - wBar, e);
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const w = (wBar - (p.omega + p.oR * T)) * DEG;
  const cw = Math.cos(w), sw = Math.sin(w), co = Math.cos(Om), so = Math.sin(Om), ci = Math.cos(I), si = Math.sin(I);
  const x = (cw * co - sw * so * ci) * xp + (-sw * co - cw * so * ci) * yp;
  const y = (cw * so + sw * co * ci) * xp + (-sw * so + cw * co * ci) * yp;
  const z = (sw * si) * xp + (cw * si) * yp;
  return [x, z, -y];
}

// ─── Full orbit path (closed ellipse) ───────────────────────────────────────────

/**
 * Orbit-path epoch for a simulation time, held to whole days (T is in Julian
 * centuries). Orbital elements drift by a few parts per billion per day, so
 * the drawn ellipse is visually unchanged. Without this, every change of T
 * gave each orbit line new points, and the line rebuilt its GPU geometry and
 * disposed its material (forcing a shader relink) about once per second.
 */
export function orbitPathEpoch(T: number): number {
  return Math.floor(T * 36525) / 36525;
}

/**
 * A moon's circular orbit centred on the origin. Callers translate it to the
 * parent's position, so the points stay identical while the parent moves.
 */
export function moonOrbitPath(a: number, incDeg = 0, n = 64): THREE.Vector3[] {
  const inc = incDeg * DEG;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const theta = (i / n) * Math.PI * 2;
    pts.push(new THREE.Vector3(
      a * Math.cos(theta),
      a * Math.sin(inc) * Math.sin(theta),
      -a * Math.sin(theta) * Math.cos(inc),
    ));
  }
  return pts;
}

export function orbitPath(p: PlanetDef, T: number, n = 180): THREE.Vector3[] {
  const a = p.a + p.aR * T, e = p.e + p.eR * T;
  const I = (p.I + p.IR * T) * DEG;
  const Om = norm(p.omega + p.oR * T) * DEG;
  const wBar = norm(p.wBar + p.wR * T);
  const w = (wBar - (p.omega + p.oR * T)) * DEG;
  const cw = Math.cos(w), sw = Math.sin(w), co = Math.cos(Om), so = Math.sin(Om), ci = Math.cos(I), si = Math.sin(I);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * Math.PI * 2;
    const r = a * (1 - e * e) / (1 + e * Math.cos(th));
    const xp = r * Math.cos(th), yp = r * Math.sin(th);
    const x = (cw * co - sw * so * ci) * xp + (-sw * co - cw * so * ci) * yp;
    const y = (cw * so + sw * co * ci) * xp + (-sw * so + cw * co * ci) * yp;
    const z = (sw * si) * xp + (cw * si) * yp;
    pts.push(new THREE.Vector3(x, z, -y));
  }
  return pts;
}

// ─── Asteroid/NEO orbit from raw elements ───────────────────────────────────────

export function asteroidOrbitPath(a: number, e: number, I_deg: number, Om_deg: number, w_deg: number, n = 180): THREE.Vector3[] {
  if (!isFinite(a) || !isFinite(e) || a <= 0 || e < 0) return [];
  // Clamp eccentricity to avoid hyperbolic/parabolic infinities
  const ec = Math.min(e, 0.99);
  const I = I_deg * DEG, Om = Om_deg * DEG, w = w_deg * DEG;
  const cw = Math.cos(w), sw = Math.sin(w), co = Math.cos(Om), so = Math.sin(Om), ci = Math.cos(I), si = Math.sin(I);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * Math.PI * 2;
    const denom = 1 + ec * Math.cos(th);
    if (Math.abs(denom) < 1e-6) continue;
    const r = a * (1 - ec * ec) / denom;
    if (!isFinite(r) || Math.abs(r) > 200) continue;
    const xp = r * Math.cos(th), yp = r * Math.sin(th);
    const x = (cw * co - sw * so * ci) * xp + (-sw * co - cw * so * ci) * yp;
    const y = (cw * so + sw * co * ci) * xp + (-sw * so + cw * co * ci) * yp;
    const z = (sw * si) * xp + (cw * si) * yp;
    pts.push(new THREE.Vector3(x, z, -y));
  }
  return pts;
}

// ─── Single-point NEO position from Keplerian elements + epoch ──────────────────

export function neoXYZ(
  a: number, e: number, I_deg: number, Om_deg: number, w_deg: number,
  ma_deg: number, epoch_jd: number, current_jd: number,
): [number, number, number] {
  if (!isFinite(a) || a <= 0 || !isFinite(e) || e < 0 || e >= 1) return [0, 0, 0];
  // Propagate mean anomaly: n = 0.9856076686 / sqrt(a^3) deg/day
  const n = 0.9856076686 / Math.sqrt(a * a * a);
  const dt = current_jd - epoch_jd;
  const M = ma_deg + n * dt;

  const I = I_deg * DEG, Om = Om_deg * DEG, w = w_deg * DEG;
  const E = solveKepler(M, Math.min(e, 0.99));
  const ec = Math.min(e, 0.99);
  const xp = a * (Math.cos(E) - ec);
  const yp = a * Math.sqrt(1 - ec * ec) * Math.sin(E);
  const cw = Math.cos(w), sw = Math.sin(w), co = Math.cos(Om), so = Math.sin(Om), ci = Math.cos(I), si = Math.sin(I);
  const x = (cw * co - sw * so * ci) * xp + (-sw * co - cw * so * ci) * yp;
  const y = (cw * so + sw * co * ci) * xp + (-sw * so + cw * co * ci) * yp;
  const z = (sw * si) * xp + (cw * si) * yp;
  if (!isFinite(x) || !isFinite(y) || !isFinite(z)) return [0, 0, 0];
  return [x, z, -y];
}

// ─── Comet position from perihelion-based elements ──────────────────────────────

/**
 * Compute heliocentric position of a comet using perihelion time Tp.
 * Handles elliptical (e<1), parabolic (e≈1), and hyperbolic (e>1) orbits.
 */
export function cometXYZ(
  q: number, e: number, I_deg: number, Om_deg: number, w_deg: number,
  tp_jd: number, current_jd: number,
): [number, number, number] {
  const dt = current_jd - tp_jd; // days since perihelion
  const I = I_deg * DEG, Om = Om_deg * DEG, w = w_deg * DEG;

  let r: number, nu: number; // heliocentric distance, true anomaly

  if (Math.abs(e - 1) < 0.001) {
    // Parabolic: Barker's equation
    // W = (3/sqrt(2)) * (dt * k / sqrt(q^3)), k = 0.01720209895
    const k = 0.01720209895;
    const W = (3 / Math.SQRT2) * (dt * k / Math.sqrt(q * q * q));
    // Solve s^3 + 3s - W = 0 (Barker)
    const s = Math.cbrt(W / 2 + Math.sqrt(W * W / 4 + 1)) +
              Math.cbrt(W / 2 - Math.sqrt(W * W / 4 + 1));
    nu = 2 * Math.atan(s);
    r = q * (1 + s * s); // r = q(1 + tan²(ν/2)) = q/cos²(ν/2)
  } else if (e < 1) {
    // Elliptical
    const a = q / (1 - e);
    const n = 0.9856076686 / Math.sqrt(a * a * a); // mean motion deg/day
    const M = n * dt;
    const E = solveKepler(M, e);
    nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
    r = a * (1 - e * Math.cos(E));
  } else {
    // Hyperbolic
    const a = q / (e - 1); // a is negative for hyperbolic, but q/(e-1) is positive
    const n_hyp = 0.9856076686 / Math.sqrt(a * a * a); // mean motion
    const M = n_hyp * DEG * dt; // radians, as the hyperbolic equation needs
    // Solve hyperbolic Kepler: M = e*sinh(H) - H
    let H = M;
    for (let i = 0; i < 30; i++) {
      const dH = (e * Math.sinh(H) - H - M) / (e * Math.cosh(H) - 1);
      H -= dH;
      if (Math.abs(dH) < 1e-10) break;
    }
    nu = 2 * Math.atan2(Math.sqrt(e + 1) * Math.sinh(H / 2), Math.sqrt(e - 1) * Math.cosh(H / 2));
    r = a * (1 - e * Math.cosh(H));
    if (r < 0) r = -r; // ensure positive
  }

  const xp = r * Math.cos(nu);
  const yp = r * Math.sin(nu);
  const cw = Math.cos(w), sw = Math.sin(w), co = Math.cos(Om), so = Math.sin(Om), ci = Math.cos(I), si = Math.sin(I);
  const x = (cw * co - sw * so * ci) * xp + (-sw * co - cw * so * ci) * yp;
  const y = (cw * so + sw * co * ci) * xp + (-sw * so + cw * co * ci) * yp;
  const z = (sw * si) * xp + (cw * si) * yp;
  return [x, z, -y];
}

/**
 * Generate orbit path for a comet (samples true anomaly).
 * For parabolic/hyperbolic, only shows ±120° around perihelion.
 */
export function cometOrbitPath(
  q: number, e: number, I_deg: number, Om_deg: number, w_deg: number,
  n = 180, maxR = 100,
): THREE.Vector3[] {
  const I = I_deg * DEG, Om = Om_deg * DEG, w = w_deg * DEG;
  const cw = Math.cos(w), sw = Math.sin(w), co = Math.cos(Om), so = Math.sin(Om), ci = Math.cos(I), si = Math.sin(I);
  const pts: THREE.Vector3[] = [];

  const nuMax = e >= 1 ? 2.1 : Math.PI; // ±120° for open orbits, full for closed
  for (let i = 0; i <= n; i++) {
    const nu = -nuMax + (i / n) * 2 * nuMax;
    const denom = 1 + e * Math.cos(nu);
    if (denom <= 0.01) continue; // skip asymptote
    const r = q * (1 + e) / denom;
    if (r > maxR) continue; // clip at max distance
    const xp = r * Math.cos(nu), yp = r * Math.sin(nu);
    const x = (cw * co - sw * so * ci) * xp + (-sw * co - cw * so * ci) * yp;
    const y = (cw * so + sw * co * ci) * xp + (-sw * so + cw * co * ci) * yp;
    const z = (sw * si) * xp + (cw * si) * yp;
    pts.push(new THREE.Vector3(x, z, -y));
  }
  return pts;
}

// ─── Solar longitude (for meteor shower timing) ──────────────────────────────

/**
 * Compute the Sun's ecliptic longitude for a given Julian Date.
 * Simplified formula accurate to ~0.01° (sufficient for meteor shower timing).
 */
export function solarLongitude(jd: number): number {
  const T = (jd - 2451545.0) / 36525; // centuries from J2000
  // Mean longitude and anomaly
  const L0 = norm(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M = norm(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
  const Mrad = M * DEG;
  // Equation of center
  const C = (1.914602 - 0.004817 * T) * Math.sin(Mrad)
          + 0.019993 * Math.sin(2 * Mrad)
          + 0.000289 * Math.sin(3 * Mrad);
  return norm(L0 + C);
}

// ─── Celestial coordinates (RA/Dec → Three.js) ──────────────────────────────

export const ECLIPTIC_TILT = 23.4 * DEG;

/**
 * Convert Right Ascension (degrees), Declination (degrees) and Radius
 * to heliocentric Three.js coords [x, y, z].
 * By default includes the 23.4° tilt of the celestial equator relative
 * to the ecliptic plane used by the scene.
 */
export function raDecTo3D(raDeg: number, decDeg: number, r: number, applyTilt = true): [number, number, number] {
  const ra = raDeg * DEG;
  const dec = decDeg * DEG;
  // Equatorial → Three.js (x, y_up, z_back)
  // Standard: x = r cos dec cos ra, y = r sin dec, z = -r cos dec sin ra
  const xEq = r * Math.cos(dec) * Math.cos(ra);
  const yEq = r * Math.sin(dec);
  const zEq = -r * Math.cos(dec) * Math.sin(ra);

  if (!applyTilt) return [xEq, yEq, zEq];

  // Rotate by ecliptic tilt (rotation around X axis)
  // x' = x
  // y' = y cos(T) + z sin(T)
  // z' = -y sin(T) + z cos(T)
  return [
    xEq,
    yEq * Math.cos(ECLIPTIC_TILT) + zEq * Math.sin(ECLIPTIC_TILT),
    -yEq * Math.sin(ECLIPTIC_TILT) + zEq * Math.cos(ECLIPTIC_TILT)
  ];
}

/**
 * Rotation that turns a flat ring (three.js ringGeometry, normal along +z)
 * square to a planet's pole, given the pole's J2000 right ascension and
 * declination in degrees.
 */
export function ringQuaternion(poleRaDeg: number, poleDecDeg: number): THREE.Quaternion {
  const pole = new THREE.Vector3(...raDecTo3D(poleRaDeg, poleDecDeg, 1));
  return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), pole);
}

// ─── Moon phase ─────────────────────────────────────────────────────────────────

export function moonPhase(jd: number) {
  const days = jd - 2451550.1, syn = 29.53059;
  const p = ((days % syn) + syn) % syn / syn;
  const ill = Math.round((1 - Math.cos(p * 2 * Math.PI)) / 2 * 100);
  const names = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];
  const idx = Math.floor(p * 8 + 0.5) % 8;
  return { name: names[idx], ill };
}
