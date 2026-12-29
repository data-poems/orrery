/*
 * The Oort cloud: a hollow shell of uneven mist all the way around the solar
 * system. The real cloud is far too sparse to see. Dots standing in for it read
 * as more stars, and outlines read as targets.
 *
 * From outside it is a ball of mist. On the way in it opens around the camera,
 * and the planets' orbits come up in the clear middle with the cloud on every
 * side. At true scale the two never share a frame: by the time an orbit is
 * wide enough to see, the shell is a thousand times further out and looks the
 * same in every direction. So near the Sun the shell is drawn closer than it
 * is; see oortStandoff.
 */
import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { OORT_CLOUD } from '../data/deepspace';
import { bakeHaze, oortStandoff, oortVisibility } from '../lib/oortCloud';
import { IS_ANDROID } from '../lib/platform';

const HAZE_SIZE = 48;

const VERTEX = /* glsl */`
  varying vec3 vRay;
  void main() {
    // The ball is always centered on the eye, so only its direction matters.
    vRay = position;
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position.z = 0.0;
  }
`;

// Works in units of the cloud's outer radius. Each ray is sampled a few times
// through the shell, with the samples bunched around its closest approach to
// the Sun. Per-pixel jitter hides the steps. The unevenness comes from a baked
// texture, so a sample costs two lookups.
const FRAGMENT = /* glsl */`
  uniform sampler3D uHaze;
  uniform float uRadius;
  uniform float uStandoff;
  uniform float uStrength;
  varying vec3 vRay;

  void main() {
    float dist = max(length(cameraPosition), 1e-3);
    float far = dist / uRadius;
    vec3 cam = cameraPosition / dist * sqrt(uStandoff * uStandoff + far * far);
    vec3 rd = normalize(vRay);
    float tc = -dot(cam, rd);
    float h = tc * tc - dot(cam, cam) + 1.0;
    if (h <= 0.0) discard;
    h = sqrt(h);
    float t0 = max(tc - h, 0.0), t1 = tc + h;
    if (t1 <= t0) discard;
    float d = max(length(cam + rd * tc), 0.35);
    float a0 = atan(t0 - tc, d), a1 = atan(t1 - tc, d);
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

    vec3 sum = vec3(0.0);
    for (int i = 0; i < STEPS; i++) {
      float s = d * tan(mix(a0, a1, (float(i) + jitter) / float(STEPS)));
      vec3 p = cam + rd * (tc + s);
      float r = length(p);
      // Clear in the middle, where the system sits.
      float shell = smoothstep(0.2, 0.7, r) * (1.0 - smoothstep(0.75, 1.0, r));
      float haze = texture(uHaze, p * 0.7 + 0.5).r * 0.62 + texture(uHaze, p * 2.3 + 0.2).r * 0.38;
      float w = (d * d + s * s) / d * (a1 - a0) / float(STEPS);
      sum += shell * (0.2 + 1.2 * smoothstep(0.38, 0.66, haze)) * w
        * mix(vec3(0.62, 0.74, 1.0), vec3(0.36, 0.50, 0.88), smoothstep(0.3, 0.9, r));
    }
    // Toward the Sun the haze thins as the camera comes in, so the ball seen
    // from outside opens into a hollow with the system in it.
    float b = tc > 0.0 ? length(cam + rd * tc) : length(cam);
    float middle = mix(0.12, 0.8, smoothstep(1.3, 2.6, length(cam)));
    gl_FragColor = vec4((1.0 - exp(-sum * 0.6)) * mix(middle, 1.0, smoothstep(0.1, 0.75, b)) * uStrength, 1.0);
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
    uRadius: { value: OORT_CLOUD.outerRadius },
    uStandoff: { value: 1.6 },
    uStrength: { value: 0 },
  }));
  // Fewer show as a weave.
  const [defines] = useState(() => ({ STEPS: IS_ANDROID ? 12 : 18 }));

  useFrame(({ camera, gl, size }, dt) => {
    shown.current = THREE.MathUtils.damp(shown.current, on ? 1 : 0, 4, Math.min(dt, 0.1));
    const k = oortVisibility(camera.position.length()) * shown.current;
    if (groupRef.current) groupRef.current.visible = k > 0.004;
    if (cloudMat.current) {
      cloudMat.current.uniforms.uStandoff.value = oortStandoff(camera.position.length(), size.width / size.height);
      cloudMat.current.uniforms.uStrength.value = k;
    }
    if (sunMat.current) {
      sunMat.current.opacity = 0.95 * k;
      sunMat.current.size = 4.5 * gl.getPixelRatio();
    }
  });

  return (
    <group ref={groupRef}>
      <mesh frustumCulled={false}>
        <sphereGeometry args={[1, 48, 32]} />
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
