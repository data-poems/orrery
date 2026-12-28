/*
 * Asteroid belt + NEO dots and orbit lines
 */

import { useRef, useEffect, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import type { NEO } from '../lib/kepler';
import { asteroidOrbitPath, neoXYZ } from '../lib/kepler';
import { neoDotScale, neoFallbackPosition } from '../lib/neoPlace';

// ─── Real Asteroid Belt (from prebaked data) ────────────────────────────────────

interface AsteroidData {
  a: number; e: number; i: number; om: number; w: number;
  ma: number; epoch: number; H: number; name: string;
}

const REAL_BELT_PATH = import.meta.env.BASE_URL + 'data/main-belt.json';

export function RealAsteroidBelt({ jd, visible, onLoad }: { jd: number; visible: boolean; onLoad?: () => void }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const [data, setData] = useState<AsteroidData[] | null>(null);
  const lastJd = useRef(0);

  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!visible) return;
    fetch(REAL_BELT_PATH)
      .then(r => r.json())
      .then(d => {
        setData(d);
        setLoaded(true);
      })
      .catch(() => {});
  }, [visible]);

  // Report readiness the way the star layers do. Scene passes a new onLoad
  // arrow on every render, so it stays out of the fetch effect above: with
  // it there, a visible layer refetched its data on every render. This
  // effect does repeat, which re-reports after a loading reset.
  useEffect(() => {
    if (!visible || loaded) onLoad?.();
  }, [visible, loaded, onLoad]);

  // A replacement mesh or dataset needs its first matrices even at the same JD.
  useEffect(() => { lastJd.current = 0; }, [visible, data]);

  // Recompute positions when jd changes by >0.5 days
  useEffect(() => {
    if (!data || !meshRef.current || !visible) return;
    if (Math.abs(jd - lastJd.current) < 0.5 && lastJd.current !== 0) return;
    lastJd.current = jd;

    const dummy = new THREE.Object3D();
    const count = Math.min(data.length, 5000);

    for (let idx = 0; idx < count; idx++) {
      const d = data[idx];
      const pos = neoXYZ(d.a, d.e, d.i, d.om, d.w, d.ma, d.epoch, jd);
      const scale = 0.002 + (d.H < 15 ? 0.004 : 0.001);
      dummy.position.set(pos[0], pos[1], pos[2]);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(idx, dummy.matrix);
    }
    meshRef.current!.instanceMatrix.needsUpdate = true;
  }, [data, jd, visible]);

  if (!data || !visible) return null;

  const count = Math.min(data.length, 5000);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#887766" roughness={0.9} />
    </instancedMesh>
  );
}

// ─── NEO dot ────────────────────────────────────────────────────────────────────

export function NeoDot({ neo, selected, onSelect, jd }: {
  neo: NEO; selected: boolean; onSelect: () => void; jd: number;
}) {
  const pos = useMemo((): [number, number, number] => {
    // Use the Keplerian position when real orbital elements are loaded
    if (neo.orbit?.loaded && !neo.orbit.synthetic && neo.orbit.epoch) {
      return neoXYZ(neo.orbit.a, neo.orbit.e, neo.orbit.i, neo.orbit.om, neo.orbit.w, neo.orbit.ma, neo.orbit.epoch, jd);
    }
    // Otherwise: its miss distance from Earth, in an arbitrary direction
    return neoFallbackPosition(neo, jd);
  }, [neo, jd]);

  const col = neo.hazardous ? '#ff4444' : '#44ff88';
  const r = Math.max(0.006, Math.min(0.022, neo.dMax / 500));

  const ref = useRef<THREE.Group>(null);
  useFrame(({ camera, size }) => {
    const dot = ref.current;
    if (!dot) return;
    const distance = camera.position.distanceTo(dot.position);
    dot.scale.setScalar(neoDotScale(r, distance, (camera as THREE.PerspectiveCamera).fov, size.height));
  });

  return (
    <group ref={ref} position={pos}>
      <mesh onClick={e => { e.stopPropagation(); onSelect(); }}>
        <sphereGeometry args={[r, 24, 24]} />
        <meshBasicMaterial color={col} toneMapped={false} />
      </mesh>
      {selected && (
        <mesh>
          <sphereGeometry args={[r * 4, 16, 16]} />
          <meshBasicMaterial color={col} transparent opacity={0.2} blending={THREE.AdditiveBlending} toneMapped={false} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

// ─── NEO orbit line ─────────────────────────────────────────────────────────────

export function AsteroidOrbitLine({ neo }: { neo: NEO }) {
  const pts = useMemo(() => {
    // A placeholder orbit is not drawn: its shape would be made up.
    if (!neo.orbit?.loaded || neo.orbit.synthetic) return null;
    return asteroidOrbitPath(neo.orbit.a, neo.orbit.e, neo.orbit.i, neo.orbit.om, neo.orbit.w);
  }, [neo.orbit]);

  if (!pts || pts.length < 2) return null;
  const col = neo.hazardous ? '#ff6644' : '#44ffaa';
  return <Line points={pts} color={col} lineWidth={0.8} transparent opacity={0.5} />;
}
