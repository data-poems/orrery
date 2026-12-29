/*
 * The Oort cloud as a haze on every side of the solar system: a hollow round
 * shell of uneven mist with no edge. The real cloud is far too sparse to see.
 * Dots standing in for it read as more stars, and outlines read as targets.
 *
 * From outside it is a pale ball with a clear middle. On the way in it closes
 * around the camera, and it stays behind the planets' orbits as they appear.
 */
import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { OORT_CLOUD } from '../data/deepspace';
import { bakeHaze, oortVisibility } from '../lib/oortCloud';

const HAZE_SIZE = 48;

const VERTEX = /* glsl */`
  varying vec3 vP;
  void main() {
    vP = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    // There is no depth test, and at this range rounding can put the far side
    // a hair past the far plane, which cut holes in the haze.
    gl_Position.z = 0.0;
  }
`;

// Works in units of the cloud's outer radius. Each ray is sampled a few times
// through the shell, with the samples bunched around its closest approach to
// the Sun. Per-pixel jitter hides the steps. The unevenness comes from a baked
// texture, so a sample costs two lookups.
const FRAGMENT = /* glsl */`
  uniform sampler3D uHaze;
  uniform vec3 uCam;
  uniform float uStrength;
  varying vec3 vP;

  void main() {
    vec3 rd = normalize(vP - uCam);
    float tc = -dot(uCam, rd);
    float h = tc * tc - dot(uCam, uCam) + 1.0;
    if (h <= 0.0) discard;
    h = sqrt(h);
    float t0 = max(tc - h, 0.0), t1 = tc + h;
    if (t1 <= t0) discard;
    float d = max(length(uCam + rd * tc), 0.35);
    float a0 = atan(t0 - tc, d), a1 = atan(t1 - tc, d);
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

    // From inside, a ray crosses only the far half: keep it as thick to the eye.
    float gain = mix(0.72, 0.4, smoothstep(0.3, 1.3, length(uCam)));
    vec3 sum = vec3(0.0);
    for (int i = 0; i < STEPS; i++) {
      float s = d * tan(mix(a0, a1, (float(i) + jitter) / float(STEPS)));
      vec3 p = uCam + rd * (tc + s);
      float r = length(p);
      // Clear in the middle, where the system sits.
      float shell = smoothstep(0.08, 0.62, r) * (1.0 - smoothstep(0.7, 1.0, r));
      float haze = texture(uHaze, p * 1.1 + 0.5).r * 0.6 + texture(uHaze, p * 2.9 + 0.2).r * 0.4;
      float w = (d * d + s * s) / d * (a1 - a0) / float(STEPS);
      sum += shell * (0.34 + 0.95 * smoothstep(0.36, 0.7, haze)) * w
        * mix(vec3(0.62, 0.74, 1.0), vec3(0.36, 0.50, 0.88), smoothstep(0.2, 0.85, r));
    }
    gl_FragColor = vec4((1.0 - exp(-sum * gain)) * uStrength, 1.0);
  }
`;

function hazeTexture(): THREE.Data3DTexture {
  const t = new THREE.Data3DTexture(bakeHaze(HAZE_SIZE), HAZE_SIZE, HAZE_SIZE, HAZE_SIZE);
  t.format = THREE.RedFormat;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

/** A round, soft-edged dot for the Sun point: an unmapped point is a square. */
function dotTexture(): THREE.DataTexture {
  const n = 32;
  const data = new Uint8Array(n * n * 4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
    data[(y * n + x) * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, (1 - r) * 2.5)));
  }
  const t = new THREE.DataTexture(data, n, n);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** `on` fades the haze in or out over about a second. */
export default function OortCloud({ on }: { on: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const cloudMat = useRef<THREE.ShaderMaterial>(null);
  const sunMat = useRef<THREE.PointsMaterial>(null);
  const shown = useRef(0);
  const [sunPosition] = useState(() => new Float32Array(3));
  const [dot] = useState(dotTexture);
  const [uniforms] = useState(() => ({
    uHaze: { value: hazeTexture() },
    uCam: { value: new THREE.Vector3() },
    uStrength: { value: 0 },
  }));
  const [defines] = useState(() => ({ STEPS: 18 }));

  useFrame(({ camera, gl }, dt) => {
    shown.current = THREE.MathUtils.damp(shown.current, on ? 1 : 0, 4, Math.min(dt, 0.1));
    const k = oortVisibility(camera.position.length()) * shown.current;
    if (groupRef.current) groupRef.current.visible = k > 0.004;
    if (cloudMat.current) {
      cloudMat.current.uniforms.uCam.value.copy(camera.position).divideScalar(OORT_CLOUD.outerRadius);
      cloudMat.current.uniforms.uStrength.value = k;
    }
    if (sunMat.current) {
      sunMat.current.opacity = 0.95 * k;
      sunMat.current.size = 4.5 * gl.getPixelRatio();
    }
  });

  return (
    <group ref={groupRef}>
      <mesh scale={OORT_CLOUD.outerRadius} frustumCulled={false}>
        <sphereGeometry args={[1.02, 48, 32]} />
        <shaderMaterial ref={cloudMat} vertexShader={VERTEX} fragmentShader={FRAGMENT}
          uniforms={uniforms} defines={defines} side={THREE.BackSide} transparent
          blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
      </mesh>
      {/* The Sun's disc is far below a pixel from out here, and the haze needs its centre. */}
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[sunPosition, 3]} />
        </bufferGeometry>
        <pointsMaterial ref={sunMat} map={dot} color="#ffe9b8" size={4.5} sizeAttenuation={false} transparent opacity={0}
          toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
      </points>
    </group>
  );
}
