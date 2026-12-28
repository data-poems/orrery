/*
 * Deep space layer — Oort Cloud, spacecraft, nearby stars, galaxy markers
 *
 * Observatory mode hides the Oort Cloud (it's a solar-system-scale element
 * that doesn't fit a sky-and-inner-planets framing).
 */

import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import {
  OORT_CLOUD, SPACECRAFT, NEARBY_STARS, LOCAL_GROUP,
  PC_TO_AU, STAR_DISPLAY_CAP_AU,
  heliocentricXYZ, raDecToSphere,
} from '../data/deepspace';
import { OBSERVATORY_MODE } from '../lib/mode';
import { oortVisibility } from '../lib/oortCloud';
import type { Spacecraft, NearStar, GalaxyMarker } from '../data/deepspace';

// Simple additive-blended glow sphere used throughout deep space markers
function GlowSphere({ color, opacity, position, scale }: {
  color: string; opacity: number; position: [number, number, number]; scale: [number, number, number];
}) {
  return (
    <mesh position={position} scale={scale}>
      <sphereGeometry args={[0.5, 8, 8]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

const DEEP_SPACE_SPHERE_RADIUS = 920;

// ─── Oort Cloud (point shell) ───────────────────────────────────────────────

/** A round, soft-edged dot for the Sun point: an unmapped point is a square. */
const DOT_TEXTURE = (() => {
  const n = 32;
  const data = new Uint8Array(n * n * 4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
    data[(y * n + x) * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, (1 - r) * 2.5)));
  }
  const t = new THREE.DataTexture(data, n, n);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
})();

/** A unit circle in the plane facing +z, closed. */
const UNIT_CIRCLE: [number, number, number][] = Array.from({ length: 257 }, (_, i) => {
  const a = (i / 256) * Math.PI * 2;
  return [Math.cos(a), Math.sin(a), 0];
});

/**
 * The Oort cloud as its two boundaries: a hairline circle at the outer edge and
 * one at the inner edge, drawn like the planets' orbits. The real cloud is far
 * too sparse to see, and thousands of dots standing in for it only read as more
 * stars. The circles always face the camera, because the outline of a sphere
 * is a circle from every side. Flying in, each one grows and passes the edges
 * of the frame.
 *
 * With them sits the Sun as a single point: from out here its disc is far
 * below a pixel, and the outlines need their centre.
 */
function OortCloud() {
  const groupRef = useRef<THREE.Group>(null);
  const outer = useRef<ComponentRef<typeof Line>>(null);
  const inner = useRef<ComponentRef<typeof Line>>(null);
  const sunMat = useRef<THREE.PointsMaterial>(null);
  const [sunPosition] = useState(() => new Float32Array(3));

  useFrame(({ camera, gl }) => {
    const k = oortVisibility(camera.position.length());
    if (outer.current) outer.current.material.opacity = 0.42 * k;
    if (inner.current) inner.current.material.opacity = 0.42 * k;
    if (sunMat.current) {
      sunMat.current.opacity = 0.95 * k;
      sunMat.current.size = 4.5 * gl.getPixelRatio();
    }
    if (groupRef.current) groupRef.current.visible = k > 0.004;
  });

  return (
    <group ref={groupRef}>
      <Billboard>
        <Line ref={outer} points={UNIT_CIRCLE} scale={OORT_CLOUD.outerRadius} color="#cdd8ee" lineWidth={1}
          transparent opacity={0} depthWrite={false} toneMapped={false} frustumCulled={false} />
        <Line ref={inner} points={UNIT_CIRCLE} scale={OORT_CLOUD.innerRadius} color="#cdd8ee" lineWidth={1}
          transparent opacity={0} depthWrite={false} toneMapped={false} frustumCulled={false} />
      </Billboard>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[sunPosition, 3]} />
        </bufferGeometry>
        <pointsMaterial ref={sunMat} map={DOT_TEXTURE} color="#ffe9b8" size={4.5} sizeAttenuation={false} transparent opacity={0}
          toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
      </points>
    </group>
  );
}

// ─── Spacecraft markers ─────────────────────────────────────────────────────

function SpacecraftDot({ craft, selected, onSelect }: {
  craft: Spacecraft; selected: boolean; onSelect: () => void;
}) {
  const pos = useMemo(
    () => heliocentricXYZ(craft.ra, craft.dec, craft.distAU),
    [craft.ra, craft.dec, craft.distAU],
  );

  const color = craft.status === 'active' ? '#44ff88' : '#888888';
  const size = selected ? 1.5 : 0.8;

  const DEG = Math.PI / 180;

  return (
    <group>
      {/* Craft marker — 3 crossed planes (starburst) */}
      <group position={pos} onClick={(e) => { e.stopPropagation(); onSelect(); }}>
        {[0, 60, 120].map(angle => (
          <mesh key={angle} rotation={[0, 0, angle * DEG]}>
            <planeGeometry args={[size * 0.4, size * 2]} />
            <meshBasicMaterial color={color} toneMapped={false} side={THREE.DoubleSide} transparent opacity={0.9} depthWrite={false} />
          </mesh>
        ))}
        {/* Billboard proxy keeps spacecraft easy to tap in deep-space views. */}
        <Billboard>
          <mesh onClick={(e) => { e.stopPropagation(); onSelect(); }}>
            <planeGeometry args={[12, 12]} />
            <meshBasicMaterial visible={false} />
          </mesh>
        </Billboard>
      </group>
      {/* Label */}
      <Html className="scene-label" position={[pos[0], pos[1] + 3, pos[2]]} center distanceFactor={50} style={{ pointerEvents: 'none' }} zIndexRange={[1, 0]}>
        <div style={{
          color: selected ? '#fff' : 'rgba(255,255,255,0.7)',
          fontSize: 9,
          fontFamily: "'Cormorant Garamond', serif",
          fontWeight: selected ? 600 : 400,
          letterSpacing: 1,
          whiteSpace: 'nowrap',
          userSelect: 'none',
          textShadow: '0 0 6px rgba(0,0,0,0.9)',
        }}>
          {craft.name}
          <br />
          <span style={{ fontSize: 7, opacity: 0.6 }}>{craft.distAU} AU</span>
        </div>
      </Html>
    </group>
  );
}

function SpacecraftMarkers({ selSpacecraft, setSelSpacecraft }: {
  selSpacecraft: Spacecraft | null;
  setSelSpacecraft: (s: Spacecraft | null) => void;
}) {
  return (
    <group>
      {SPACECRAFT.map(craft => (
        <SpacecraftDot
          key={craft.name}
          craft={craft}
          selected={selSpacecraft?.name === craft.name}
          onSelect={() => setSelSpacecraft(selSpacecraft?.name === craft.name ? null : craft)}
        />
      ))}
    </group>
  );
}

// ─── Nearby star markers ────────────────────────────────────────────────────

function NearStarMarkers({ selNearStar, setSelNearStar }: {
  selNearStar: NearStar | null;
  setSelNearStar: (s: NearStar | null) => void;
}) {
  return (
    <group>
      {NEARBY_STARS.map(star => {
        const distAU = star.distPC * PC_TO_AU;
        const capped = Math.min(distAU, STAR_DISPLAY_CAP_AU);
        const pos = heliocentricXYZ(star.ra, star.dec, capped);

        // Color by spectral type
        const isMDwarf = star.spectral.startsWith('M');
        const isAType = star.spectral.startsWith('A');
        const color = isMDwarf ? '#ff6644' : isAType ? '#aaccff' : '#ffeecc';
        const size = isAType ? 2.5 : isMDwarf ? 1.2 : 1.8;
        const ly = (star.distPC * 3.262).toFixed(1);

        const selected = selNearStar?.name === star.name;
        return (
          <group key={star.name}>
            <mesh position={pos}>
              <sphereGeometry args={[size, 8, 8]} />
              <meshBasicMaterial color={color} toneMapped={false} />
            </mesh>
            {/* Glow sprite */}
            <GlowSphere color={color} opacity={0.45} position={pos} scale={[size * 9, size * 9, 1]} />
            <Billboard position={pos}>
              <mesh onClick={(e) => { e.stopPropagation(); setSelNearStar(selected ? null : star); }}>
                <planeGeometry args={[18, 18]} />
                <meshBasicMaterial visible={false} />
              </mesh>
            </Billboard>
            <Html className="scene-label" position={[pos[0], pos[1] + 4, pos[2]]} center distanceFactor={200} style={{ pointerEvents: 'none' }} zIndexRange={[1, 0]}>
              <div style={{
                color: selected ? '#ffffff' : 'rgba(255,255,255,0.7)',
                fontSize: 8,
                fontFamily: "'Cormorant Garamond', serif",
                fontWeight: selected ? 600 : 400,
                letterSpacing: 0.5,
                whiteSpace: 'nowrap',
                userSelect: 'none',
                textShadow: '0 0 8px rgba(0,0,0,0.9)',
              }}>
                {star.name}
                <br />
                <span style={{ fontSize: 7, opacity: 0.5 }}>{ly} ly</span>
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

// ─── Galaxy markers (on celestial sphere) ───────────────────────────────────

function GalaxyMarkers({ selGalaxy, setSelGalaxy }: {
  selGalaxy: GalaxyMarker | null;
  setSelGalaxy: (g: GalaxyMarker | null) => void;
}) {
  return (
    <group>
      {LOCAL_GROUP.map(gal => {
        const pos = raDecToSphere(gal.ra, gal.dec, DEEP_SPACE_SPHERE_RADIUS - 90);
        const isSpiral = gal.type === 'Spiral';
        const color = isSpiral ? '#ccaaff' : '#88aacc';
        const size = isSpiral ? 3 : 1.8;
        const distLabel = gal.distKpc >= 100
          ? `${(gal.distKpc / 1000).toFixed(1)} Mpc`
          : `${gal.distKpc} kpc`;

        const selected = selGalaxy?.name === gal.name;
        return (
          <group key={gal.name}>
            {/* Galaxy dot */}
            <mesh position={pos}>
              <sphereGeometry args={[size, 8, 8]} />
              <meshBasicMaterial color={color} toneMapped={false} />
            </mesh>
            {/* Diffuse glow */}
            <GlowSphere color={color} opacity={0.3} position={pos} scale={[size * 12, size * 8, 1]} />
            <Billboard position={pos}>
              <mesh onClick={(e) => { e.stopPropagation(); setSelGalaxy(selected ? null : gal); }}>
                <planeGeometry args={[20, 20]} />
                <meshBasicMaterial visible={false} />
              </mesh>
            </Billboard>
            <Html className="scene-label" position={[pos[0], pos[1] + 5, pos[2]]} center distanceFactor={200} style={{ pointerEvents: 'none' }} zIndexRange={[1, 0]}>
              <div style={{
                color: selected ? '#ffffff' : 'rgba(200,180,255,0.7)',
                fontSize: 8,
                fontFamily: "'Cormorant Garamond', serif",
                fontWeight: selected ? 600 : 400,
                fontStyle: 'italic',
                letterSpacing: 0.5,
                whiteSpace: 'nowrap',
                userSelect: 'none',
                textShadow: '0 0 8px rgba(0,0,0,0.9)',
              }}>
                {gal.name}
                <br />
                <span style={{ fontSize: 7, opacity: 0.5 }}>{distLabel}</span>
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

// ─── Main component ─────────────────────────────────────────────────────────

export interface DeepSpaceProps {
  visible: boolean;
  selSpacecraft: Spacecraft | null;
  setSelSpacecraft: (s: Spacecraft | null) => void;
  selNearStar: NearStar | null;
  setSelNearStar: (s: NearStar | null) => void;
  selGalaxy: GalaxyMarker | null;
  setSelGalaxy: (g: GalaxyMarker | null) => void;
}

export function DeepSpaceField({
  visible,
  selSpacecraft,
  setSelSpacecraft,
  selNearStar,
  setSelNearStar,
  selGalaxy,
  setSelGalaxy,
}: DeepSpaceProps) {
  if (!visible) return null;
  return (
    <group>
      {/* Disabled for launch: spherical fan triangulation in mw.json can produce streak artifacts. */}
      {!OBSERVATORY_MODE && <OortCloud />}
      {!OBSERVATORY_MODE && <SpacecraftMarkers selSpacecraft={selSpacecraft} setSelSpacecraft={setSelSpacecraft} />}
      <NearStarMarkers selNearStar={selNearStar} setSelNearStar={setSelNearStar} />
      <GalaxyMarkers selGalaxy={selGalaxy} setSelGalaxy={setSelGalaxy} />
    </group>
  );
}
