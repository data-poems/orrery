/*
 * Celestial bodies — Sun, Planet, Moon, orbit rings, Saturn rings
 */

import { useCallback, useMemo, useRef } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { buildTextureUrls } from '../data/planets';
import { useIsMobile } from '../ui/styles';
import { BODY_SYMBOLS } from '../data/body-symbols';
import type { PlanetDef } from '../lib/kepler';
import { planetXYZ, orbitPath, orbitPathEpoch, moonOrbitPath } from '../lib/kepler';
import type { MoonDef } from '../data/moons';
import {
  PICK_BODY, PICK_PARENT, PICK_RADIUS, PICK_RANK, PICK_SELECT,
  RANK_DWARF, RANK_MOON, RANK_PLANET, RANK_SUN,
  labelCap, observeLabelFocus, selectPicked,
} from '../lib/pick';

/** Largest a body's name is drawn on screen, in CSS pixels of font size. */
const MAX_PLANET_LABEL_PX = 40;
const MAX_MOON_LABEL_PX = 22;
/** Smallest on-screen radius of a body's pick sphere. */
const MIN_HIT_SCREEN_PX = 18;
/**
 * A moon can be picked once its orbit is at least this wide on screen. From
 * further away it sits within a few pixels of its planet, and a tap there
 * means the planet: a click on Uranus from the outer system used to select
 * whichever of its moons the ray grazed first.
 */
const MIN_MOON_ORBIT_SCREEN_PX = 24;
const noRaycast = () => {};

function useTextures() {
  const isMobile = useIsMobile();
  return useMemo(() => buildTextureUrls(isMobile), [isMobile]);
}

function useBodyLabel() {
  const labelRef = useRef<HTMLButtonElement>(null);
  const attachLabel = useCallback((button: HTMLButtonElement | null) => {
    labelRef.current = button;
    const unobserve = observeLabelFocus(button);
    return () => {
      unobserve?.();
      labelRef.current = null;
    };
  }, []);
  return { labelRef, attachLabel };
}

// ─── Sun ────────────────────────────────────────────────────────────────────────

function BodyGlyph({
  symbolKey,
  color,
  distanceFactor,
  size,
}: {
  symbolKey: string;
  color: string;
  distanceFactor: number;
  size: number;
}) {
  const symbol = BODY_SYMBOLS[symbolKey];
  if (!symbol) return null;

  return (
    <Html className="scene-label" center distanceFactor={distanceFactor} style={{ pointerEvents: 'none' }} zIndexRange={[1, 0]}>
      <svg
        viewBox={symbol.viewBox}
        width={size}
        height={size}
        aria-hidden="true"
        style={{
          overflow: 'visible',
          opacity: 0.94,
          filter: `drop-shadow(0 0 8px rgba(255,255,255,0.1)) drop-shadow(0 0 18px ${color})`,
        }}
      >
        <g opacity={0.1}>
          {symbol.paths.map((path, idx) => (
            <path
              key={`${symbolKey}-glow-${idx}`}
              d={path}
              fill="none"
              stroke={color}
              strokeWidth={8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </g>
        <g opacity={0.96}>
          {symbol.paths.map((path, idx) => (
            <path
              key={`${symbolKey}-line-${idx}`}
              d={path}
              fill="none"
              stroke="rgba(255,247,232,0.96)"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </g>
      </svg>
    </Html>
  );
}

export function Sun({
  showGlyphOverlay = false,
  onSelect,
}: {
  showGlyphOverlay?: boolean;
  onSelect?: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const hitRef = useRef<THREE.Mesh>(null);
  const whiteLight = useRef<THREE.PointLight>(null);
  const warmLight = useRef<THREE.PointLight>(null);
  const TEX = useTextures();
  const tex = useLoader(THREE.TextureLoader, TEX.sun);
  useFrame(({ camera, size }, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.02;
    const distanceToCamera = camera.position.length();
    // A little more light when the camera is right at the Sun. Read from the
    // camera, in scene units: the distance the app passes around is scaled for
    // narrow screens and would switch this by the shape of the screen.
    const near = distanceToCamera <= 2;
    if (whiteLight.current) whiteLight.current.intensity = near ? 3.6 : 3.3;
    if (warmLight.current) warmLight.current.intensity = near ? 1.65 : 1.5;
    if (!hitRef.current) return;
    // Like the planets: at least 18 px on screen, never enclosing the camera.
    const fov = (camera as THREE.PerspectiveCamera).fov;
    const worldUnitsPerPixel = Number.isFinite(fov) && size.height > 0
      ? (2 * distanceToCamera * Math.tan(THREE.MathUtils.degToRad(fov / 2))) / size.height
      : 0;
    const desired = Math.max(0.5, MIN_HIT_SCREEN_PX * worldUnitsPerPixel);
    hitRef.current.scale.setScalar(Math.min(desired, Math.max(0.16, distanceToCamera * 0.85)));
  });
  return (
    <group>
      {/* Larger invisible tap target so Sol is selectable like planets. */}
      <mesh
        ref={hitRef}
        userData={{ [PICK_BODY]: 'Sun', [PICK_SELECT]: onSelect, [PICK_RADIUS]: 0.15, [PICK_RANK]: RANK_SUN }}
        onClick={onSelect ? selectPicked : undefined}
      >
        <sphereGeometry args={[1, 16, 16]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      {/* Main textured photosphere */}
      <mesh ref={ref}>
        <sphereGeometry args={[0.15, 48, 48]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {showGlyphOverlay && (
        <BodyGlyph symbolKey="Sol" color="rgba(255,196,108,0.95)" distanceFactor={0.86} size={92} />
      )}
      {/* decay 0: sunlight that does not fall off with distance. With the
          physical inverse-square default Mercury got about 55 times the light
          Earth does and rendered as a blank white disc, while Neptune was
          nearly black. Distances here are compressed for viewing, so the
          lighting is too: every body is lit like Earth. */}
      <pointLight ref={whiteLight} intensity={3.3} color="#fff3d2" distance={0} decay={0} />
      <pointLight ref={warmLight} intensity={1.5} color="#ffb25c" distance={0} decay={0} />
      <Html className="scene-label"
        position={[0, 0.25, 0]}
        center
        distanceFactor={3}
        style={{ pointerEvents: 'none' }}
        zIndexRange={[1, 0]}
      >
        <button type="button" ref={observeLabelFocus} aria-label="Sol (Sun)" disabled={!onSelect}
          onClick={e => { e.stopPropagation(); onSelect?.(); }} style={{
          color: 'rgba(255,220,160,0.9)',
          fontSize: 9,
          fontFamily: "'Cormorant Garamond', serif",
          fontWeight: 400,
          letterSpacing: 1.5,
          whiteSpace: 'nowrap',
          userSelect: 'none',
          textShadow: '0 0 12px rgba(255,180,60,0.5)',
        }}>
          Sol
        </button>
      </Html>
    </group>
  );
}

function planetLabelScale(radius: number) {
  return THREE.MathUtils.clamp(Math.sqrt(radius / 0.06), 0.34, 1.5);
}

function moonLabelScale(radius: number) {
  return THREE.MathUtils.clamp(Math.sqrt(radius / 0.015), 0.2, 1.05);
}

// ─── Earth cloud layer (separate component to avoid conditional hook) ────────────

function EarthClouds({ radius }: { radius: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const TEX = useTextures();
  const cloudTex = useLoader(THREE.TextureLoader, TEX.earthClouds);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.18; });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[radius * 1.012, 32, 32]} />
      <meshStandardMaterial map={cloudTex} transparent opacity={0.35} depthWrite={false} />
    </mesh>
  );
}

// ─── Saturn rings (procedural shader) ───────────────────────────────────────────

const ringVertexShader = `
  varying float vT; // 0 = inner edge, 1 = outer edge
  uniform float innerRadius;
  uniform float outerRadius;
  void main() {
    // Compute radial parameter from vertex position (ring lies in XY plane)
    float r = length(position.xy);
    vT = (r - innerRadius) / (outerRadius - innerRadius);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ringFragmentShader = `
  varying float vT;
  void main() {
    float t = clamp(vT, 0.0, 1.0);

    // C Ring (innermost, faint)
    float cRing = smoothstep(0.0, 0.04, t) * smoothstep(0.18, 0.15, t) * 0.35;
    // B Ring (bright, dense)
    float bRing = smoothstep(0.18, 0.22, t) * smoothstep(0.48, 0.45, t) * 0.9;
    // Cassini Division (dark gap)
    float cassini = 1.0 - smoothstep(0.46, 0.49, t) * smoothstep(0.54, 0.51, t);
    // A Ring (moderate)
    float aRing = smoothstep(0.54, 0.58, t) * smoothstep(0.92, 0.88, t) * 0.65;
    // Encke Gap
    float encke = 1.0 - smoothstep(0.76, 0.765, t) * smoothstep(0.775, 0.77, t) * 0.7;

    float alpha = max(max(cRing, bRing), aRing) * cassini * encke;

    // Color gradient: inner warm amber, outer pale gold
    vec3 color = mix(vec3(0.78, 0.66, 0.43), vec3(0.88, 0.82, 0.65), t);

    // Subtle radial variation
    float noise = fract(sin(t * 347.3 + 43.1) * 43758.5453);
    alpha += noise * 0.04 * alpha;

    gl_FragColor = vec4(color, alpha * 0.42);
  }
`;

function SaturnRings({ radius }: { radius: number }) {
  const inner = radius * 1.2;
  const outer = radius * 2.6;
  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: ringVertexShader,
    fragmentShader: ringFragmentShader,
    uniforms: {
      innerRadius: { value: inner },
      outerRadius: { value: outer },
    },
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  }), [inner, outer]);

  return (
    <mesh rotation={[Math.PI / 2 + 0.47, 0, 0]} material={material}>
      <ringGeometry args={[inner, outer, 128]} />
    </mesh>
  );
}

// ─── Planet ─────────────────────────────────────────────────────────────────────

export function Planet({ planet, T, selected, onSelect, hovered, onHover, moonFocused, showGlyphOverlay = false, innerMoonA }: {
  planet: PlanetDef; T: number; selected: boolean; onSelect: () => void;
  hovered: boolean; onHover: (h: boolean) => void; moonFocused?: boolean;
  showGlyphOverlay?: boolean;
  /** Orbital distance (AU) of this planet's innermost moon, if any. The invisible
   *  click sphere is capped just inside this so it never swallows the moons —
   *  otherwise the planet's hit proxy intercepts every moon tap (stopPropagation)
   *  and you can't select a moon by clicking it. */
  innerMoonA?: number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const hitRef = useRef<THREE.Mesh>(null);
  const worldPosRef = useRef(new THREE.Vector3());
  const { camera, size } = useThree();
  const pos = useMemo(() => planetXYZ(planet, T), [planet, T]);
  const TEX = useTextures();
  const tex = useLoader(THREE.TextureLoader, TEX[planet.tex]);
  const r = planet.radius;
  const labelScale = planetLabelScale(r);
  const labelDistanceFactor = THREE.MathUtils.lerp(1.2, 3, labelScale / 1.5);
  const labelFontSize = THREE.MathUtils.lerp(5.2, 9.4, labelScale / 1.5);
  const labelOffset = r + THREE.MathUtils.lerp(0.01, 0.024, labelScale / 1.5);
  const glyphDistanceFactor = Math.max(0.68, labelDistanceFactor * 0.72);
  const glyphSize = THREE.MathUtils.lerp(32, 96, labelScale / 1.5);
  // Invisible click target: larger sphere for easier selection
  const baseHitRadius = Math.max(r * 5, 0.25);
  // Keep far-away planets clickable even when user is zoomed in on another body
  // (e.g., from Ceres trying to pick Jupiter). This is a minimum on-screen
  // radius converted into world units each frame.
  const MIN_PLANET_HIT_SCREEN_PX = MIN_HIT_SCREEN_PX;
  const { labelRef, attachLabel } = useBodyLabel();
  const labelCapRef = useRef(1);
  const effectiveLabelFactor = planet.isDwarf ? Math.min(labelDistanceFactor, 1.9) : labelDistanceFactor;

  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.12;
    if (!hitRef.current) return;

    const perspectiveCamera = camera as THREE.PerspectiveCamera;
    if (!Number.isFinite(perspectiveCamera.fov) || size.height <= 0) {
      hitRef.current.scale.setScalar(baseHitRadius);
      return;
    }

    hitRef.current.getWorldPosition(worldPosRef.current);
    const distanceToCamera = camera.position.distanceTo(worldPosRef.current);
    // Hold the name at a readable size when the camera is very close (a moon
    // of this planet is in focus); written to the DOM only when it changes.
    const cap = labelCap(labelFontSize, effectiveLabelFactor, distanceToCamera, perspectiveCamera.fov, MAX_PLANET_LABEL_PX);
    if (labelRef.current && Math.abs(cap - labelCapRef.current) > 0.01) {
      labelCapRef.current = cap;
      labelRef.current.style.transform = cap < 1 ? `scale(${cap.toFixed(3)})` : '';
    }
    const worldUnitsPerPixel =
      (2 * distanceToCamera * Math.tan(THREE.MathUtils.degToRad(perspectiveCamera.fov / 2))) /
      size.height;
    const distanceAwareRadius = MIN_PLANET_HIT_SCREEN_PX * worldUnitsPerPixel;
    const desiredRadius = Math.max(baseHitRadius, distanceAwareRadius);

    // Prevent "can't click anything while zoomed in" failures: if the camera
    // ends up inside a planet's invisible hit sphere, every ray hits that same
    // sphere first. Clamp radius so the pick proxy can never envelop camera.
    const minPhysicalRadius = Math.max(r * 1.05, 0.035);
    const cameraSafeMax = Math.max(minPhysicalRadius, distanceToCamera * 0.85);
    // Never let the hit sphere reach this planet's innermost moon — otherwise the
    // planet's pick proxy is hit first and its stopPropagation eats the moon tap.
    // Only once that moon is far enough from the planet on screen to be picked
    // itself; from further out the cap shrank the planet's own target to a
    // pixel or two, far below the 18 px minimum.
    const moonsPickable = innerMoonA !== undefined
      && innerMoonA / worldUnitsPerPixel >= MIN_MOON_ORBIT_SCREEN_PX;
    const moonClearance = moonsPickable ? innerMoonA! * 0.85 : Infinity;
    hitRef.current.scale.setScalar(Math.min(desiredRadius, cameraSafeMax, moonClearance));
  });

  return (
    <group position={pos}>
      {/* Invisible larger click target */}
      <mesh
        ref={hitRef}
        renderOrder={9}
        userData={{ [PICK_BODY]: planet.name, [PICK_SELECT]: onSelect, [PICK_RADIUS]: r, [PICK_RANK]: planet.isDwarf ? RANK_DWARF : RANK_PLANET }}
        onClick={selectPicked}
        onPointerEnter={() => onHover(true)}
        onPointerLeave={() => onHover(false)}
      >
        <sphereGeometry args={[1, 16, 16]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      <mesh
        ref={ref}
        renderOrder={10}
      >
        <sphereGeometry args={[r, 48, 48]} />
        <meshStandardMaterial map={tex} roughness={0.8} metalness={0.0} transparent={!!moonFocused} opacity={moonFocused ? 0.3 : 1} depthWrite={!moonFocused} />
      </mesh>
      {planet.tex === 'earth' && <EarthClouds radius={r} />}
      {planet.hasRings && <SaturnRings radius={r} />}
      {showGlyphOverlay && BODY_SYMBOLS[planet.name] && (
        <BodyGlyph
          symbolKey={planet.name}
          color={planet.color}
          distanceFactor={glyphDistanceFactor}
          size={glyphSize}
        />
      )}
      {/* Always-visible label */}
      <Html className="scene-label"
        position={[0, labelOffset, 0]}
        center
        distanceFactor={effectiveLabelFactor}
        style={{ pointerEvents: 'none' }}
        zIndexRange={[1, 0]}
      >
        <button type="button" ref={attachLabel} onClick={e => { e.stopPropagation(); onSelect(); }} style={{
          color: hovered || selected ? '#fff' : 'rgba(255,255,255,0.85)',
          fontSize: labelFontSize,
          fontFamily: "'Cormorant Garamond', serif",
          fontWeight: selected ? 600 : 400,
          letterSpacing: 0.35 + labelScale * 0.55,
          whiteSpace: 'nowrap',
          userSelect: 'none',
          textShadow: '0 0 6px rgba(0,0,0,0.9)',
          transition: 'color 0.2s',
        }}>
          {planet.name}
        </button>
      </Html>
    </group>
  );
}

// ─── Satellite (generic moon) ──────────────────────────────────────────────────

export function Satellite({ moon, parentName, parentPos, jd, selected, onSelect, hovered, onHover }: {
  moon: MoonDef; parentName: string; parentPos: [number, number, number]; jd: number;
  selected?: boolean; onSelect?: () => void;
  hovered?: boolean; onHover?: (h: boolean) => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const angle = ((jd - 2451545) / moon.period) * Math.PI * 2;
  const inc = (moon.i || 0) * (Math.PI / 180);

  const isEarthMoon = moon.name === 'Moon' && moon.parent === 2;
  // Titan's surface is hidden under haze: a smooth ball is the true picture.
  const hasHaze = moon.name === 'Titan';
  // The surface map is mid-gray; lift the tint so the moon keeps its brightness.
  const surfaceTint = useMemo(() => new THREE.Color(moon.color).multiplyScalar(1.7), [moon.color]);
  const TEX = useTextures();
  const tex = useLoader(THREE.TextureLoader, isEarthMoon ? TEX.moon : TEX.mercury);

  const pos: [number, number, number] = [
    parentPos[0] + moon.a * Math.cos(angle),
    parentPos[1] + moon.a * Math.sin(inc) * Math.sin(angle),
    parentPos[2] + moon.a * Math.sin(angle) * Math.cos(inc),
  ];
  const labelScale = moonLabelScale(moon.radius);
  const labelDistanceFactor = THREE.MathUtils.lerp(0.7, 1.5, labelScale / 1.05);
  const labelFontSize = THREE.MathUtils.lerp(3.4, 8.2, labelScale / 1.05);
  const labelOffset = moon.radius + THREE.MathUtils.lerp(0.004, 0.012, labelScale / 1.05);

  const { labelRef, attachLabel } = useBodyLabel();
  const labelCapRef = useRef(1);
  const worldPos = useRef(new THREE.Vector3());
  const hitRef = useRef<THREE.Mesh>(null);
  const pickableRef = useRef(true);
  useFrame(({ camera, size }, dt) => {
    if (!ref.current) return;
    ref.current.rotation.y += dt * 0.05;
    const distanceToCamera = camera.position.distanceTo(ref.current.getWorldPosition(worldPos.current));
    const fov = (camera as THREE.PerspectiveCamera).fov;
    if (hitRef.current && Number.isFinite(fov) && size.height > 0) {
      const worldUnitsPerPixel = (2 * distanceToCamera * Math.tan(THREE.MathUtils.degToRad(fov / 2))) / size.height;
      const pickable = moon.a / worldUnitsPerPixel >= MIN_MOON_ORBIT_SCREEN_PX;
      if (pickable !== pickableRef.current) {
        pickableRef.current = pickable;
        hitRef.current.raycast = pickable ? THREE.Mesh.prototype.raycast : noRaycast;
        // The pointer can no longer leave a sphere it cannot hit, so a moon
        // hovered while zooming out would stay highlighted.
        if (!pickable) onHover?.(false);
      }
    }
    // Close to a small moon its name grew several times taller than the planet.
    const cap = labelCap(labelFontSize, labelDistanceFactor, distanceToCamera, fov, MAX_MOON_LABEL_PX);
    if (labelRef.current && Math.abs(cap - labelCapRef.current) > 0.01) {
      labelCapRef.current = cap;
      labelRef.current.style.transform = cap < 1 ? `scale(${cap.toFixed(3)})` : '';
    }
  });

  const moonHitRadius = Math.max(moon.radius * 8, 0.04);

  return (
    <group>
      {/* Invisible larger click target for moons */}
      <mesh
        ref={hitRef}
        position={pos}
        renderOrder={10}
        userData={{ [PICK_BODY]: moon.name, [PICK_PARENT]: parentName, [PICK_SELECT]: onSelect, [PICK_RADIUS]: moon.radius, [PICK_RANK]: RANK_MOON }}
        onClick={onSelect ? selectPicked : undefined}
        onPointerEnter={onHover ? () => onHover(true) : undefined}
        onPointerLeave={onHover ? () => onHover(false) : undefined}
      >
        <sphereGeometry args={[moonHitRadius, 12, 12]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      <mesh
        ref={ref}
        position={pos}
        renderOrder={11}
      >
        <sphereGeometry args={[moon.radius, 24, 24]} />
        {isEarthMoon ? (
          <meshStandardMaterial map={tex} roughness={0.9} depthWrite={true} />
        ) : hasHaze ? (
          <meshStandardMaterial color={moon.color} roughness={0.9} depthWrite={true} />
        ) : (
          // No map of its own is bundled, so it wears the generic cratered
          // surface the dwarf planets use, tinted its own color. Flat color
          // read as an unfinished placeholder next to the textured planets.
          <meshStandardMaterial map={tex} color={surfaceTint} roughness={0.9} depthWrite={true} />
        )}
      </mesh>
      {/* Always-visible label */}
      <group position={pos}>
        <Html className="scene-label"
          position={[0, labelOffset, 0]}
          center
          distanceFactor={labelDistanceFactor}
          style={{ pointerEvents: 'none' }}
          zIndexRange={[1, 0]}
        >
          <button type="button" ref={attachLabel} disabled={!onSelect}
            onClick={e => { e.stopPropagation(); onSelect?.(); }} style={{
            color: hovered || selected ? '#fff' : 'rgba(255,255,255,0.75)',
            fontSize: labelFontSize,
            fontFamily: "'Cormorant Garamond', serif",
            fontWeight: 400,
            fontStyle: 'italic',
            letterSpacing: 0.2 + labelScale * 0.45,
            whiteSpace: 'nowrap',
            userSelect: 'none',
            textShadow: '0 0 6px rgba(0,0,0,0.9)',
            transition: 'color 0.2s',
          }}>
            {moon.name}
          </button>
        </Html>
      </group>
    </group>
  );
}

/** Orbit ring for a satellite around its parent */
export function SatelliteOrbit({ moon, parentPos }: { moon: MoonDef; parentPos: [number, number, number] }) {
  // Points are relative to the parent and the group follows it, so the line's
  // geometry is built once instead of every time the parent moves.
  const pts = useMemo(() => moonOrbitPath(moon.a, moon.i || 0), [moon.a, moon.i]);

  return (
    <group position={parentPos}>
      <Line
        points={pts}
        color="#ffffff"
        lineWidth={0.4}
        transparent
        opacity={0.15}
      />
    </group>
  );
}

// ─── Orbit ring ─────────────────────────────────────────────────────────────────

export function OrbitRing({ planet, T, dim, highlighted, cameraDistance = 0 }: {
  planet: PlanetDef; T: number; dim: boolean; highlighted: boolean; cameraDistance?: number;
}) {
  const orbitT = orbitPathEpoch(T);
  const pts = useMemo(() => orbitPath(planet, orbitT), [planet, orbitT]);
  // Fade out orbit rings — invisible from deep space (Oort/tour start)
  const farFade = cameraDistance > 200 ? Math.max(0, 1 - (cameraDistance - 200) / 400) : 1;
  if (farFade <= 0) return null;
  const baseWidth = highlighted ? 1.4 : dim ? 0.5 : 0.8;
  const baseOpacity = (highlighted ? 0.75 : dim ? 0.35 : 0.45) * farFade;
  const color = highlighted ? '#ffffff' : '#cccccc';
  return (
    <Line
      points={pts}
      color={color}
      lineWidth={baseWidth}
      transparent
      opacity={baseOpacity}
    />
  );
}
