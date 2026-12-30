/*
 * Camera controller — three regimes (interactive, cinematic, observe) + aim-at-sphere.
 * Sole writer of camera.position and OrbitControls.target during automated moves.
 */

import { useEffect, useRef, useCallback, useState, type ElementRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { getMoonsForPlanet, moonPositionAt } from '../data/moons';
import {
  CINEMATIC_DURATION,
  CINEMATIC_PHASES,
  FOCUS_AZIMUTH,
  FOCUS_ELEVATION,
  cameraToPose,
  cinematicEntryFrom,
  cinematicFlight,
  cinematicPhaseAt,
  cinematicPose,
  cinematicViewFor,
  orbitOffset,
  planetFocusDistance,
  portraitFit,
  poseToCamera,
  sunlitAzimuth,
  type CinematicEntry,
  type OrbitPose,
} from '../lib/cinematicPath';
import type { CamPreset, FocusTarget } from '../lib/kepler';
import { OBSERVATORY_MODE } from '../lib/mode';
import { PREFERS_REDUCED_MOTION } from '../lib/motion';
import {
  getPositionsUpdatesPerSec,
  isOrreryDiagEnabled,
  publishOrreryDiag,
} from '../lib/orreryDiag';

const HOME_POS: [number, number, number] = [0, 30, 40];
const HOME_TGT: [number, number, number] = [0, 0, 0];

type CamPhase = 'idle' | 'settling' | 'tracking' | 'cinematic' | 'observing' | 'aiming';

export interface CamCtrlProps {
  focusTarget: FocusTarget | null;
  positions: Map<number, [number, number, number]>;
  /** The cinematic tour owns the camera. */
  cinematic: boolean;
  /** The tour's clock runs. False while the scene is still loading, so the
   *  flight starts when there is something to see, not behind the title card. */
  cinematicPlaying: boolean;
  /** Changes each time the tour is started, including a replay mid-tour. */
  cinematicRunId: number;
  /** Width over height of the scene. The app steadies it against small changes
   *  (a phone's address bar), so a new value here is a real one, a rotation or
   *  a fold, and the current view is re-framed for it. */
  viewAspect: number;
  /** A new phase of the tour began (index into CINEMATIC_PHASES). */
  onCinematicPhase?: (phaseIdx: number) => void;
  /** The flight reached its last frame, on Earth. */
  onCinematicDone?: () => void;
  camPreset?: CamPreset | null;
  onCameraDistance?: (d: number) => void;
  aimAtSphere?: [number, number, number] | null;
  /** Turn to a sky aim as one eased pan lasting this long, instead of cutting
   *  to it. Used by the Observatory tour. Ignored under reduced motion. */
  aimGlideMs?: number;
  onUserGrabDuringCinematic?: () => void;
  jd: number;
  /** Fly-to-any-point focus for non-planet bodies (spacecraft, comets,
   *  asteroids). `pos` is a heliocentric world position; `dist` is how far the
   *  camera should sit from it. Treated as a static target — the settling lerp
   *  frames it like a preset, no per-frame tracking. Lower precedence than a
   *  planet focusTarget, so callers clear focusTarget when setting this. */
  pointFocus?: { pos: [number, number, number]; dist: number } | null;
}

export default function CamCtrl({
  focusTarget,
  positions,
  cinematic,
  cinematicPlaying,
  cinematicRunId,
  onCinematicPhase,
  onCinematicDone,
  viewAspect,
  camPreset,
  onCameraDistance,
  aimAtSphere,
  aimGlideMs,
  onUserGrabDuringCinematic,
  jd,
  pointFocus,
}: CamCtrlProps) {
  const { camera, gl } = useThree();
  // During an immersive WebXR session the headset is the sole driver of the
  // camera. Yield to it: stop writing camera.position and disable OrbitControls.
  // Detected via three's own WebXRManager events — no @react-three/xr import, so
  // this controller stays in the bundle everyone downloads while the XR runtime
  // does not (see scene/XRProvider).
  const [inXR, setInXR] = useState(false);
  useEffect(() => {
    const xr = gl.xr;
    const start = () => setInXR(true);
    const end = () => setInXR(false);
    xr.addEventListener('sessionstart', start);
    xr.addEventListener('sessionend', end);
    return () => {
      xr.removeEventListener('sessionstart', start);
      xr.removeEventListener('sessionend', end);
    };
  }, [gl]);
  const ctrlRef = useRef<ElementRef<typeof OrbitControls> | null>(null);
  const interactiveFreePreset = camPreset?.label === 'Stargazer';
  const tPos = useRef(new THREE.Vector3(...HOME_POS));
  const tLook = useRef(new THREE.Vector3(...HOME_TGT));
  const settling = useRef(true);
  const observeUserTook = useRef(false);
  const prevTrackPos = useRef(new THREE.Vector3());
  const lastDistanceReportRef = useRef(0);
  const lastDistanceValueRef = useRef(0);
  const presetTrackPos = useRef(new THREE.Vector3());
  const newTargetRef = useRef(new THREE.Vector3());
  const lastTargetChange = useRef(0);
  const phaseRef = useRef<CamPhase>('idle');
  const frameSinceTargetRef = useRef(0);
  const diagFramesRef = useRef(0);
  const diagLastTRef = useRef(0);
  const diagFpsRef = useRef(0);
  // Cinematic tour state: seconds since the tour was started, the pose the
  // camera had then (a replay pulls back from there), the phase last
  // announced, and whether the landing was reported.
  // An eased pan toward a sky aim (see aimGlideMs): pan and tilt angles at the
  // start and end, seconds elapsed and seconds in all. `glidedAim` remembers
  // that the last aim was reached this way, so dropping it leaves the view
  // where the pan ended.
  const glide = useRef<{ theta0: number; dTheta: number; phi0: number; dPhi: number; radius: number; t: number; dur: number } | null>(null);
  const glidedAim = useRef(false);
  const aimGlideMsRef = useRef(aimGlideMs);
  aimGlideMsRef.current = aimGlideMs;
  const tourElapsed = useRef(0);
  const tourEntry = useRef<CinematicEntry | null>(null);
  const tourPhase = useRef(-1);
  const tourDone = useRef(false);
  // A headset owns the camera, so the flight cannot play in a VR session. If
  // a tour is started there (F on a paired keyboard), skip it at once; left
  // running, its clock would never advance and it would never end.
  useEffect(() => {
    if (inXR && cinematic) onUserGrabDuringCinematic?.();
  }, [inXR, cinematic, onUserGrabDuringCinematic]);
  useEffect(() => {
    tourElapsed.current = 0;
    tourEntry.current = null;
    tourPhase.current = -1;
    tourDone.current = false;
  }, [cinematic, cinematicRunId]);

  // Live Julian date, mirrored into a ref so computeFocusOffset can read the
  // current moon position WITHOUT taking jd as a callback dependency — that would
  // give computeFocusOffset a new identity every frame and re-fire the
  // target-change effect each tick (the same hazard the `positions` dep note warns
  // about below).
  const jdRef = useRef(jd);
  jdRef.current = jd;

  const offsetFromAngle = useCallback(
    (dist: number, angle: number, elevation: number) => orbitOffset(dist, angle, elevation),
    [],
  );

  const computeFocusOffset = useCallback((pp: [number, number, number]) => {
    if (focusTarget === null) return;
    if (focusTarget.moonIdx !== undefined) {
      const moons = getMoonsForPlanet(focusTarget.planetIdx);
      const moon = moons[focusTarget.moonIdx];
      if (moon) {
        // Frame the moon on its ACTUAL position, not the parent's center —
        // otherwise the parent planet sits between camera and moon and you see
        // only the orbit line (the moon hides behind the planet). Sit the camera
        // just outside the moon's orbit, looking inward, so the planet falls
        // beyond the moon and never occludes it.
        const mp = moonPositionAt(moon, pp, jdRef.current);
        let ux = mp[0] - pp[0], uy = mp[1] - pp[1], uz = mp[2] - pp[2];
        const len = Math.hypot(ux, uy, uz);
        if (len > 1e-6) { ux /= len; uy /= len; uz /= len; } else { ux = 1; uy = 0; uz = 0; }
        const d = Math.max(moon.radius * 15, 0.015);
        return {
          pos: [mp[0] + ux * d, mp[1] + uy * d + d * 0.4, mp[2] + uz * d] as [number, number, number],
          look: mp,
        };
      }
    } else {
      // Viewed from its sunlit side, wherever it is in its orbit. The
      // cinematic tour lands on this exact pose (see lib/cinematicPath).
      const d = planetFocusDistance(focusTarget.planetIdx, viewAspect);
      const [ox, oy, oz] = offsetFromAngle(d, sunlitAzimuth(pp), FOCUS_ELEVATION);
      return { pos: [pp[0] + ox, pp[1] + oy, pp[2] + oz] as [number, number, number], look: pp };
    }
    return undefined;
  }, [focusTarget, offsetFromAngle, viewAspect]);

  const computePresetFollowOffset = useCallback((pp: [number, number, number], preset: CamPreset) => {
    if (preset.observe) {
      return {
        pos: [pp[0] + 0.1, pp[1], pp[2]] as [number, number, number],
        look: pp,
      };
    }
    return {
      pos: [pp[0] + preset.pos[0], pp[1] + preset.pos[1], pp[2] + preset.pos[2]] as [number, number, number],
      look: pp,
    };
  }, []);

  const planAimAtSphere = useCallback((target: [number, number, number]) => {
    const [tx, ty, tz] = target;
    const len = Math.hypot(tx, ty, tz);
    if (len < 1e-6) return false;
    const back = 8;
    tLook.current.set(tx, ty, tz);
    if (focusTarget || camPreset?.follow !== undefined) {
      // The sky follows the camera. Turn in place so aiming from Earth
      // doesn't carry the observer out to the edge of the sky sphere.
      tPos.current.copy(camera.position);
      tLook.current.multiplyScalar(back / len).add(camera.position);
    } else {
      const k = Math.max(0, (len - back) / len);
      tPos.current.set(tx * k, ty * k, tz * k);
    }
    phaseRef.current = 'aiming';
    return true;
  }, [camera, camPreset, focusTarget]);

  useEffect(() => {
    settling.current = true;
    lastTargetChange.current = performance.now();
    frameSinceTargetRef.current = 0;

    const hadGlidedAim = glidedAim.current;
    glidedAim.current = false;
    glide.current = null;

    // The tour writes the camera itself every frame (see useFrame).
    if (cinematic) return;

    if (aimAtSphere && planAimAtSphere(aimAtSphere)) {
      observeUserTook.current = false;
      const ctrl = ctrlRef.current;
      const glideMs = aimGlideMsRef.current ?? 0;
      const turnsInPlace = Boolean(focusTarget) || camPreset?.follow !== undefined;
      if (ctrl && glideMs > 0 && turnsInPlace && !PREFERS_REDUCED_MOTION) {
        // One slow pan: ease the pan and tilt angles from where the camera
        // looks now to the aim, the short way round. The frame loop moves the
        // look-at point; nothing is cut.
        const from = new THREE.Spherical().setFromVector3(ctrl.target.clone().sub(camera.position));
        const to = new THREE.Spherical().setFromVector3(tLook.current.clone().sub(camera.position));
        const dTheta = THREE.MathUtils.euclideanModulo(to.theta - from.theta + Math.PI, Math.PI * 2) - Math.PI;
        glide.current = { theta0: from.theta, dTheta, phi0: from.phi, dPhi: to.phi - from.phi, radius: to.radius, t: 0, dur: glideMs / 1000 };
        glidedAim.current = true;
        return;
      }
      // Snap orientation: camera looks at the celestial-sphere target instantly,
      // then drifts into position. This is the "pan first, travel second" rule.
      if (ctrl) ctrl.target.copy(tLook.current);
      return;
    }

    if (hadGlidedAim && !aimAtSphere && !focusTarget && !pointFocus && camPreset?.follow !== undefined) {
      // The tour let go of its aim: leave the view where the pan left it
      // instead of cutting back to the preset's own look-at point.
      const ctrl = ctrlRef.current;
      tPos.current.copy(camera.position);
      if (ctrl) tLook.current.copy(ctrl.target);
      settling.current = false;
      observeUserTook.current = true;
      return;
    }

    if (focusTarget !== null) {
      const pp = positions.get(focusTarget.planetIdx);
      if (pp) {
        const ctrl = ctrlRef.current;
        const off = computeFocusOffset(pp);
        if (off) {
          tLook.current.set(...off.look);
          tPos.current.set(...off.pos);
          prevTrackPos.current.set(...pp);
          if (ctrl) ctrl.target.copy(tLook.current);
        }
      }
      phaseRef.current = 'settling';
    } else if (pointFocus) {
      const [ox, oy, oz] = offsetFromAngle(pointFocus.dist, FOCUS_AZIMUTH, FOCUS_ELEVATION);
      tPos.current.set(pointFocus.pos[0] + ox, pointFocus.pos[1] + oy, pointFocus.pos[2] + oz);
      tLook.current.set(...pointFocus.pos);
      phaseRef.current = 'settling';
      const ctrl = ctrlRef.current;
      if (ctrl) ctrl.target.copy(tLook.current);
    } else if (camPreset?.follow !== undefined) {
      const pp = positions.get(camPreset.follow);
      if (pp) {
        const followView = computePresetFollowOffset(pp, camPreset);
        tLook.current.set(...followView.look);
        tPos.current.set(...followView.pos);
        presetTrackPos.current.set(...pp);
        phaseRef.current = camPreset.observe ? 'observing' : 'settling';
        const ctrl = ctrlRef.current;
        if (ctrl) ctrl.target.copy(tLook.current);
      } else {
        tPos.current.set(...camPreset.pos);
        tLook.current.set(...camPreset.tgt);
        phaseRef.current = 'settling';
        const ctrl = ctrlRef.current;
        if (ctrl) ctrl.target.copy(tLook.current);
      }
    } else if (camPreset) {
      // An overview stands further back on a narrow screen (see portraitFit).
      const fit = camPreset.fitWidth ? portraitFit(viewAspect) : 1;
      tLook.current.set(...camPreset.tgt);
      tPos.current.set(...camPreset.pos).sub(tLook.current).multiplyScalar(fit).add(tLook.current);
      phaseRef.current = 'settling';
      const ctrl = ctrlRef.current;
      if (ctrl) ctrl.target.copy(tLook.current);
    } else {
      // Nothing to fly to: stay put. This is where the camera lands when the
      // tour is skipped and when a body's card is closed, and both promise to
      // leave the view where it is.
      const ctrl = ctrlRef.current;
      tPos.current.copy(camera.position);
      if (ctrl) tLook.current.copy(ctrl.target);
      settling.current = false;
      phaseRef.current = 'idle';
    }
    // `positions` is intentionally NOT a dep: it's a new Map every sim tick, so
    // including it re-fired this effect every frame and kept resetting settling.
    // We only need the body's position at the moment the target changes; the
    // per-frame loop tracks the live position thereafter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusTarget, camPreset, cinematic, computeFocusOffset, computePresetFollowOffset, aimAtSphere, planAimAtSphere, pointFocus, offsetFromAngle, camera, viewAspect]);

  useEffect(() => {
    const ctrl = ctrlRef.current;
    if (!ctrl) return;
    const stop = () => {
      if (cinematic) {
        observeUserTook.current = true;
        onUserGrabDuringCinematic?.();
        return;
      }
      settling.current = false;
      observeUserTook.current = true;
      glide.current = null;
    };
    ctrl.addEventListener('start', stop);
    return () => ctrl.removeEventListener('start', stop);
  }, [cinematic, onUserGrabDuringCinematic]);

  useEffect(() => {
    observeUserTook.current = false;
  }, [camPreset]);

  useFrame((_, dt) => {
    const ctrl = ctrlRef.current;
    if (!ctrl) return;
    // In XR the headset owns the camera; don't fight it.
    if (inXR) return;

    frameSinceTargetRef.current += 1;
    diagFramesRef.current += 1;
    const diagNow = performance.now();
    if (diagNow - diagLastTRef.current >= 1000) {
      diagFpsRef.current = diagFramesRef.current;
      diagFramesRef.current = 0;
      diagLastTRef.current = diagNow;
    }

    const trackIdx = interactiveFreePreset && !cinematic
      ? focusTarget?.planetIdx ?? null
      : focusTarget?.planetIdx ?? camPreset?.follow ?? null;

    const remainDist = camera.position.distanceTo(tPos.current);
    const observeMode = camPreset?.observe ?? false;

    let phase: CamPhase = phaseRef.current;
    if (cinematic) phase = 'cinematic';
    else if (aimAtSphere) phase = 'aiming';
    else if (observeMode) phase = observeUserTook.current ? 'tracking' : 'observing';
    else if (trackIdx !== null) phase = settling.current ? 'settling' : 'tracking';
    else if (settling.current) phase = 'settling';
    else phase = 'idle';
    phaseRef.current = phase;

    const smoothBase = observeMode ? 0.5 : 1.0;

    const smoothBoost = observeMode
      ? 0
      : (remainDist > 10000 ? 0.8 : remainDist > 1000 ? 0.5 : remainDist > 100 ? 0.2 : 0);
    // Reduced motion: snap to the destination instead of easing toward it.
    const posAlpha = PREFERS_REDUCED_MOTION ? 1 : 1 - Math.exp(-(smoothBase + smoothBoost) * dt);
    // Look-at converges ~5x faster than position so the camera always faces
    // its destination during the travel — pan/tilt finishes long before the
    // dolly does. Without this the camera arrives "from the side" of the target.
    const lookAlpha = PREFERS_REDUCED_MOTION ? 1 : 1 - Math.exp(-(smoothBase + smoothBoost) * 5 * dt);
    const settleThreshold = remainDist > 10000 ? 120 : remainDist > 1000 ? 32 : remainDist > 100 ? 3 : 0.035;

    const dampingWhileSettling = settling.current || cinematic || (observeMode && !observeUserTook.current);
    ctrl.dampingFactor = dampingWhileSettling ? 0.04 : 0.08;

    if (cinematic) {
      const earth = positions.get(2) ?? [1, 0, 0];
      const view = cinematicViewFor(viewAspect);
      let pose: OrbitPose;
      if (!cinematicPlaying) {
        // Still loading: wait on the opening frame, out in deep space.
        tourElapsed.current = 0;
        tourEntry.current = null;
        pose = cinematicPose(0, earth, view);
      } else {
        if (!tourEntry.current) {
          tourEntry.current = cinematicEntryFrom(
            cameraToPose(
              camera.position.toArray() as [number, number, number],
              ctrl.target.toArray() as [number, number, number],
            ),
            earth,
            view,
          );
          // Reduced motion shows stills, so there is no pull-back to wait for.
          if (PREFERS_REDUCED_MOTION) tourEntry.current.seconds = 0;
        }
        // A long frame (tab switch, GC pause) must not skip the flight ahead.
        tourElapsed.current += Math.min(dt, 0.1);
        // A replay starts wherever the camera was: it pulls back to the opening
        // frame first, and the path's clock waits until it is there.
        const flight = cinematicFlight(tourElapsed.current, tourEntry.current, earth, view);
        const t = flight.t;
        const phaseIdx = cinematicPhaseAt(t);
        if (phaseIdx !== tourPhase.current) {
          tourPhase.current = phaseIdx;
          onCinematicPhase?.(phaseIdx);
        }
        // Reduced motion: no flight, one still per phase.
        pose = PREFERS_REDUCED_MOTION
          ? cinematicPose(CINEMATIC_PHASES[phaseIdx].still, earth, view)
          : flight.pose;
        if (t >= CINEMATIC_DURATION && !tourDone.current) {
          tourDone.current = true;
          onCinematicDone?.();
        }
      }
      const { pos, look } = poseToCamera(pose);
      camera.position.set(...pos);
      ctrl.target.set(...look);
      tPos.current.copy(camera.position);
      tLook.current.copy(ctrl.target);
    } else if (settling.current && (phase === 'aiming' || trackIdx === null)) {
      camera.position.lerp(tPos.current, posAlpha);
      const g = glide.current;
      if (g) {
        // A long frame must not skip the pan ahead.
        g.t = Math.min(g.dur, g.t + Math.min(dt, 0.05));
        const k = g.t / g.dur;
        const e = k * k * k * (k * (k * 6 - 15) + 10);
        const phi = THREE.MathUtils.clamp(g.phi0 + g.dPhi * e, 0.02, Math.PI - 0.02);
        ctrl.target.setFromSphericalCoords(g.radius, phi, g.theta0 + g.dTheta * e).add(camera.position);
        if (k >= 1) glide.current = null;
      } else {
        ctrl.target.lerp(tLook.current, lookAlpha);
      }
      if (!glide.current && camera.position.distanceTo(tPos.current) < settleThreshold) {
        settling.current = false;
      }
    } else if (trackIdx !== null && phase !== 'aiming') {
      const pp = positions.get(trackIdx);
      if (pp) {
        const newTarget = newTargetRef.current.set(...pp);

        if (settling.current || (observeMode && !observeUserTook.current)) {
          const off = focusTarget !== null ? computeFocusOffset(pp) : camPreset ? computePresetFollowOffset(pp, camPreset) : null;
          if (off) {
            tPos.current.set(...off.pos);
            tLook.current.set(...off.look);
          } else {
            tLook.current.copy(newTarget);
          }

          camera.position.lerp(tPos.current, posAlpha);
          ctrl.target.lerp(tLook.current, lookAlpha);
          if (!observeMode && camera.position.distanceTo(tPos.current) < settleThreshold) {
            settling.current = false;
            prevTrackPos.current.copy(newTarget);
            presetTrackPos.current.copy(newTarget);
          }
        } else {
          const prevTrackedPos = focusTarget !== null ? prevTrackPos.current : presetTrackPos.current;
          const delta = newTarget.clone().sub(prevTrackedPos);
          if (delta.length() > 0.00001) {
            camera.position.add(delta);
            ctrl.target.add(delta);
          }
        }
        if (focusTarget !== null) prevTrackPos.current.copy(newTarget);
        else presetTrackPos.current.copy(newTarget);
      }
    }

    if (onCameraDistance) {
      const distance = camera.position.length();
      const now = performance.now();
      if (
        now - lastDistanceReportRef.current > 120 &&
        Math.abs(distance - lastDistanceValueRef.current) > Math.max(0.05, distance * 0.01)
      ) {
        lastDistanceReportRef.current = now;
        lastDistanceValueRef.current = distance;
        onCameraDistance(distance);
      }
    }

    if (isOrreryDiagEnabled()) {
      publishOrreryDiag({
        fps: diagFpsRef.current,
        rendersPerSec: diagFpsRef.current,
        cameraDistance: camera.position.length(),
        remainDist,
        settling: settling.current,
        tPosMag: tPos.current.length(),
        framesSinceTargetChange: frameSinceTargetRef.current,
        positionsUpdatesPerSec: getPositionsUpdatesPerSec(),
        phase: phaseRef.current,
        cinematic,
        lookDir: ctrl.target.clone().sub(camera.position).normalize().toArray() as [number, number, number],
      });
    }

    ctrl.update();
  });

  return (
    <OrbitControls
      ref={ctrlRef}
      enabled={!inXR}
      enableDamping
      dampingFactor={0.08}
      minDistance={0.05}
      // On a phone the tour opens further out than anyone can zoom by hand.
      // The limit would pull that frame in, and the tour would then take the
      // camera for one that still has to pull back.
      maxDistance={cinematic ? Infinity : 200000}
      autoRotate={!inXR && !PREFERS_REDUCED_MOTION && !cinematic && !aimAtSphere && (camPreset?.autoRotate || false)}
      autoRotateSpeed={camPreset?.autoRotate ? 0.1 : 0}
      rotateSpeed={OBSERVATORY_MODE ? -1 : 1}
    />
  );
}
