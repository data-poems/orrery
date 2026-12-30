/*
 * The cinematic tour as one continuous camera flight.
 *
 * The tour used to be four fixed camera targets chased with an exponential
 * ease: the camera lunged at each target, coasted to a stop, waited for a
 * timer and lunged again. Here the whole flight is a function of time, so the
 * camera never stops and never cuts: it spirals in from deep space, circling
 * as it descends, and lands on the same pose the interactive Earth focus uses.
 *
 * Everything in this file is pure so the path can be tested without WebGL.
 */

import { ALL_BODIES } from '../data/planets';
import { getMoonsForPlanet } from '../data/moons';

export type Vec3 = [number, number, number];

/** A camera pose as an orbit around a point: where it looks and from where. */
export interface OrbitPose {
  center: Vec3;
  /** Camera distance from `center`. */
  dist: number;
  /** Azimuth around the ecliptic pole, radians. */
  az: number;
  /** Elevation above the ecliptic, radians. */
  el: number;
}

/** Angles a point focus (spacecraft, comet, asteroid) is viewed from. */
export const FOCUS_AZIMUTH = 0.7;
/** Elevation every focused body is viewed from. */
export const FOCUS_ELEVATION = 0.4;
/** Radians between the Sun-body line and the view of a focused body (about 43 degrees). */
const SUNLIT_PHASE_ANGLE = 0.75;

/**
 * Azimuth to view a body from so its lit face shows: on the sunward side, a
 * little off the line to the Sun. A fixed world angle showed some planets'
 * night side, depending on where they were in their orbits.
 */
export function sunlitAzimuth(body: Vec3): number {
  return Math.atan2(-body[2], -body[0]) + SUNLIT_PHASE_ANGLE;
}

/** tan of half the scene camera's 55 degree vertical field of view. */
const TAN_HALF_FOV = Math.tan((55 * Math.PI) / 360);

/**
 * How much further back the camera stands on a narrow screen so an overview
 * shows the same width of the system as it does on a wide one. Presets and the
 * tour were framed for landscape; in portrait the System view stopped at
 * Saturn and the Outer view cut off Neptune. 1 on anything wider than 5:4.
 */
export function portraitFit(aspect: number): number {
  if (!(aspect > 0)) return 1;
  return Math.max(1, Math.min(3, 1.25 / aspect));
}

/**
 * How far the camera sits from a focused planet: clear of its outermost moon.
 * On a narrow screen that also means far enough back that the moons' orbits
 * fit across it, but never so far that the planet is under a fifth of the
 * screen's width.
 */
export function planetFocusDistance(planetIdx: number, aspect: number = Infinity): number {
  const planet = ALL_BODIES[planetIdx];
  const moons = getMoonsForPlanet(planetIdx);
  const maxMoonA = moons.length > 0 ? Math.max(...moons.map(m => m.a)) : 0;
  const base = Math.max(planet.radius * 8, maxMoonA * 2.5);
  if (!(aspect < 1) || maxMoonA === 0) return base;
  const halfWidthPerUnit = TAN_HALF_FOV * aspect;
  const fitsMoons = (maxMoonA * 1.35) / halfWidthPerUnit;
  const keepsPlanet = planet.radius / (0.2 * halfWidthPerUnit);
  return Math.max(base, Math.min(fitsMoons, keepsPlanet));
}

export function orbitOffset(dist: number, az: number, el: number): Vec3 {
  return [
    dist * Math.cos(el) * Math.cos(az),
    dist * Math.sin(el),
    dist * Math.cos(el) * Math.sin(az),
  ];
}

export function poseToCamera(pose: OrbitPose): { pos: Vec3; look: Vec3 } {
  const [ox, oy, oz] = orbitOffset(pose.dist, pose.az, pose.el);
  const [cx, cy, cz] = pose.center;
  return { pos: [cx + ox, cy + oy, cz + oz], look: pose.center };
}

/** The orbit pose of a camera at `pos` looking at `look`. */
export function cameraToPose(pos: Vec3, look: Vec3): OrbitPose {
  const dx = pos[0] - look[0], dy = pos[1] - look[1], dz = pos[2] - look[2];
  const dist = Math.max(1e-6, Math.hypot(dx, dy, dz));
  return {
    center: look,
    dist,
    az: Math.atan2(dz, dx),
    el: Math.asin(Math.max(-1, Math.min(1, dy / dist))),
  };
}

const EARTH = 2;

/** Seconds from the first frame to the landing at Earth. */
export const CINEMATIC_DURATION = 22;

/**
 * Where the flight begins: outside the Oort cloud (drawn out to 50,000), far
 * enough back that the whole shell fits the view. The system starts as a point
 * of light inside it.
 */
export const CINEMATIC_START_DISTANCE = 150000;

/** Seconds the flight spends outside the cloud before it dives. */
export const CINEMATIC_OPENING_SECONDS = 3;

export interface CinematicPhase {
  label: string;
  /** Path time at which this phase's title and layers take over. */
  start: number;
  /** Path time shown as a still when reduced motion is requested. */
  still: number;
  deepSpace: boolean;
  dwarf: boolean;
  asteroidBelt: boolean;
  /** Body highlighted (orbit ring, label) during the phase. */
  highlightPlanet?: number;
}

export const CINEMATIC_PHASES: CinematicPhase[] = [
  { label: 'Oort Cloud', start: 0, still: 0, deepSpace: true, dwarf: true, asteroidBelt: false },
  { label: 'Solar System', start: 7.8, still: 13.6, deepSpace: false, dwarf: true, asteroidBelt: true },
  { label: 'Inner Planets', start: 15.6, still: 17.6, deepSpace: false, dwarf: false, asteroidBelt: true },
  { label: 'Earth', start: 18.8, still: CINEMATIC_DURATION, deepSpace: false, dwarf: false, asteroidBelt: false, highlightPlanet: EARTH },
];

export function cinematicPhaseAt(t: number): number {
  let idx = 0;
  for (let i = 0; i < CINEMATIC_PHASES.length; i++) {
    if (t >= CINEMATIC_PHASES[i].start) idx = i;
  }
  return idx;
}

// Keyframes. Distance is keyed in log10 so a dive across four orders of
// magnitude reads as steady motion. The keys are spaced so the zoom rate stays
// within about a factor of three of itself for the whole flight: it eases a
// little where the eye takes in the whole system (around 13 s) and the inner
// planets (around 17 s), and the camera keeps circling through both, so the
// flight breathes without ever stopping.
//
// The opening is slower than the rest on purpose. For the first three seconds
// the camera only drifts in, staying outside the Oort cloud (to 75,000, the
// shell ends at 50,000), so the title is up while the whole shell is still in
// view and names what it is. Then it falls through the cloud to its inner
// edge (2,000) in four seconds, with the planets' orbits coming into view
// just after.
const KEY_T = [0, CINEMATIC_OPENING_SECONDS, 7, 10.6, 13.6, 16.4, 18.4, CINEMATIC_DURATION];
const START_DIST = CINEMATIC_START_DISTANCE;
const KEY_LOG_DIST_HEAD = [Math.log10(START_DIST), Math.log10(75000), Math.log10(1650), Math.log10(110), Math.log10(34), Math.log10(6), Math.log10(2.7)];
/**
 * How much of the narrow-screen fit each of those keys takes. The opening key
 * takes about half: the cloud is a sphere, so a phone has to stand further
 * back to see all of it, but the far plane limits how far.
 */
const KEY_FIT_SHARE = [0.55, 0.55, 1, 1, 1, 0.6, 0.25];
const EL_T = [0, 13.6, 18.4, CINEMATIC_DURATION];
const EL_V = [0.571, 0.62, 0.52, FOCUS_ELEVATION];
/** Radians the camera circles through over the whole flight (about 95 degrees). */
const SWEEP = 1.65;
/** When the look-at point starts sliding from the Sun to Earth. */
const HANDOFF_START = 16.4;

/**
 * Monotone cubic interpolation (Fritsch-Carlson) with flat ends: passes
 * through every key, never overshoots, and starts and ends at rest.
 */
export function monotoneSpline(ts: number[], vs: number[], t: number): number {
  const n = ts.length;
  if (t <= ts[0]) return vs[0];
  if (t >= ts[n - 1]) return vs[n - 1];
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((vs[i + 1] - vs[i]) / (ts[i + 1] - ts[i]));
  const m: number[] = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) { m[i] = 0; continue; }
    const h0 = ts[i] - ts[i - 1], h1 = ts[i + 1] - ts[i];
    const w0 = 2 * h1 + h0, w1 = h1 + 2 * h0;
    m[i] = (w0 + w1) / (w0 / d[i - 1] + w1 / d[i]);
  }
  let i = 0;
  while (i < n - 2 && t > ts[i + 1]) i++;
  const h = ts[i + 1] - ts[i];
  const s = (t - ts[i]) / h;
  const s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * vs[i]
    + (s3 - 2 * s2 + s) * h * m[i]
    + (-2 * s3 + 3 * s2) * vs[i + 1]
    + (s3 - s2) * h * m[i + 1];
}

export function smoothstep(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}

function smootherstep(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c * c * c * (c * (c * 6 - 15) + 10);
}

/**
 * Azimuth the tour views Earth from at the landing: the same sunlit view the
 * interactive focus uses, so the handoff moves nothing. Wherever Earth is on
 * its orbit the landing shows a mostly lit planet with the Sun behind the
 * camera, and the flight in passes beside the Sun rather than over it.
 */
export function cinematicLandingAzimuth(earth: Vec3): number {
  return sunlitAzimuth(earth);
}

/** How the tour is framed for a screen: see portraitFit and planetFocusDistance. */
export interface CinematicView {
  /** Multiplies every distance of the flight except the landing. */
  fit: number;
  /** Camera distance from Earth at the landing. */
  landingDistance: number;
}

const WIDE_VIEW: CinematicView = { fit: 1, landingDistance: planetFocusDistance(EARTH) };

/** The framing for a canvas of this aspect ratio (width over height). */
export function cinematicViewFor(aspect: number): CinematicView {
  return { fit: portraitFit(aspect), landingDistance: planetFocusDistance(EARTH, aspect) };
}

/**
 * Camera pose `t` seconds into the tour. `earth` is Earth's current position;
 * the last stretch of the flight slides the look-at point from the Sun onto it
 * and ends at the interactive Earth focus distance and elevation, so the camera
 * controller can keep that pose when the tour hands over.
 */
export function cinematicPose(t: number, earth: Vec3, view: CinematicView = WIDE_VIEW): OrbitPose {
  const tc = Math.max(0, Math.min(CINEMATIC_DURATION, t));
  // The overview keys stand back by the full fit. The last two, flown while
  // the view is already turning toward Earth, take less of it, so the final
  // dive to the close-up is no faster on a phone than on a desktop.
  const fitLog = Math.log10(view.fit);
  const logDist = monotoneSpline(
    KEY_T,
    [...KEY_LOG_DIST_HEAD.map((v, i) => v + fitLog * KEY_FIT_SHARE[i]), Math.log10(view.landingDistance)],
    tc,
  );
  const az = cinematicLandingAzimuth(earth) - SWEEP * (1 - smoothstep(tc / CINEMATIC_DURATION));
  const el = monotoneSpline(EL_T, EL_V, tc);
  const w = smootherstep((tc - HANDOFF_START) / (CINEMATIC_DURATION - HANDOFF_START));
  return {
    center: [earth[0] * w, earth[1] * w, earth[2] * w],
    dist: 10 ** logDist,
    az,
    el,
  };
}

/**
 * Seconds a replay takes to pull back from wherever the camera was to the
 * opening frame. The further in the camera starts, the longer the pull-back,
 * so it stays near one decade of zoom per second instead of snapping out.
 * Zero when the camera is already there: on launch it waits on that frame
 * while the scene loads.
 */
export function cinematicEntrySeconds(entry: OrbitPose, opening: OrbitPose): number {
  const decades = Math.abs(Math.log10(opening.dist) - Math.log10(Math.max(1e-3, entry.dist)));
  const turn = Math.max(Math.abs(opening.az - entry.az), Math.abs(opening.el - entry.el));
  if (decades < 0.01 && turn < 0.01) return 0;
  return Math.max(1.5, Math.min(6, 1 + 0.9 * decades));
}

/** Where a tour started from, and how long it takes to reach the opening frame. */
export interface CinematicEntry {
  pose: OrbitPose;
  seconds: number;
}

/** Capture the camera as a tour starts. Do this once per run: see alignAzimuth. */
export function cinematicEntryFrom(camera: OrbitPose, earth: Vec3, view: CinematicView = WIDE_VIEW): CinematicEntry {
  const opening = cinematicPose(0, earth, view);
  const pose = alignAzimuth(camera, opening.az);
  return { pose, seconds: cinematicEntrySeconds(pose, opening) };
}

/**
 * The tour `elapsed` seconds after it was started. A replay first pulls back
 * to the opening frame, outside the Oort cloud, and only then does the path's
 * own clock `t` run. Both used to run at once, so the path was already inside
 * the cloud before the pull-back reached it and a replay never showed the
 * whole shell.
 */
export function cinematicFlight(
  elapsed: number, entry: CinematicEntry, earth: Vec3, view: CinematicView = WIDE_VIEW,
): { t: number; pose: OrbitPose } {
  if (elapsed < entry.seconds) {
    return { t: 0, pose: blendPose(entry.pose, cinematicPose(0, earth, view), smoothstep(elapsed / entry.seconds)) };
  }
  const t = Math.min(CINEMATIC_DURATION, elapsed - entry.seconds);
  return { t, pose: cinematicPose(t, earth, view) };
}

/**
 * The same pose with its azimuth moved by whole turns to within half a turn of
 * `referenceAz`. Do this once, when a replay captures the camera: blendPose
 * then interpolates azimuth plainly. Picking "the short way round" on every
 * frame instead would flip direction mid-blend whenever the moving path
 * crossed the point opposite the starting view.
 */
export function alignAzimuth(pose: OrbitPose, referenceAz: number): OrbitPose {
  const turns = Math.round((referenceAz - pose.az) / (2 * Math.PI));
  return turns === 0 ? pose : { ...pose, az: pose.az + turns * 2 * Math.PI };
}

/** Blend two orbit poses: distance in log space. See alignAzimuth for the angle. */
export function blendPose(a: OrbitPose, b: OrbitPose, k: number): OrbitPose {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const lerp = (x: number, y: number) => x + (y - x) * k;
  return {
    center: [lerp(a.center[0], b.center[0]), lerp(a.center[1], b.center[1]), lerp(a.center[2], b.center[2])],
    dist: 10 ** lerp(Math.log10(a.dist), Math.log10(b.dist)),
    az: lerp(a.az, b.az),
    el: lerp(a.el, b.el),
  };
}
