/*
 * Oort cloud: how strongly its haze is drawn, and the unevenness in it. Pure,
 * so it can be tested without WebGL. Drawn by scene/OortCloud.
 */

/** Camera distance from the Sun at and below which the haze is not drawn. */
const OORT_FADE_NEAR = 30;
/** Camera distance from the Sun from which the haze is at full strength. */
const OORT_FADE_FAR = 900;

/**
 * How strongly the haze is drawn for a camera this far from the Sun: full while
 * the planets' orbits come into view inside it, thinning evenly with each step
 * inward from there, and gone by the time Neptune's orbit fills the screen.
 */
export function oortVisibility(cameraDistance: number): number {
  if (cameraDistance <= OORT_FADE_NEAR) return 0;
  const x = Math.min(1, Math.log(cameraDistance / OORT_FADE_NEAR) / Math.log(OORT_FADE_FAR / OORT_FADE_NEAR));
  return x * x * (3 - 2 * x);
}

/**
 * The closest the shell is drawn, in its own outer radii from the camera to the
 * Sun, for a camera `cameraDistance` from the Sun. The drawn distance is this
 * and the true one combined as the sides of a right triangle, so far outside
 * the shell is at its true size, and inside it keeps opening evenly with each
 * step inward instead of jumping to the same haze everywhere. A tall screen is
 * narrow, so the shell stands further back to keep its shape in view.
 */
export function oortStandoff(cameraDistance: number, aspect: number): number {
  const steps = Math.log10(Math.max(1, cameraDistance / 30));
  return (0.6 + 0.35 * steps) * Math.sqrt(Math.max(1, 1 / aspect));
}

/** Small repeatable random generator, so the cloud looks the same every time. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A `size`-cubed block of smooth noise, one byte each, that repeats without a
 * seam. Two layers: broad patches and finer ones at half the strength. `size`
 * must be a multiple of 12.
 */
export function bakeHaze(size: number): Uint8Array<ArrayBuffer> {
  const out = new Float32Array(size * size * size);
  const random = seeded(20261227);
  let total = 0;
  for (const [cells, weight] of [[6, 1], [12, 0.5]] as const) {
    total += weight;
    const lattice = Float32Array.from({ length: cells ** 3 }, random);
    const at = (x: number, y: number, z: number) =>
      lattice[((z % cells) * cells + (y % cells)) * cells + (x % cells)];
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    const step = Array.from({ length: size }, (_, i) => {
      const v = (i * cells) / size, cell = Math.floor(v), f = v - cell;
      return [cell, f * f * (3 - 2 * f)] as const;
    });
    let n = 0;
    for (const [z, fz] of step) for (const [y, fy] of step) for (const [x, fx] of step) {
      out[n++] += weight * mix(
        mix(mix(at(x, y, z), at(x + 1, y, z), fx), mix(at(x, y + 1, z), at(x + 1, y + 1, z), fx), fy),
        mix(mix(at(x, y, z + 1), at(x + 1, y, z + 1), fx), mix(at(x, y + 1, z + 1), at(x + 1, y + 1, z + 1), fx), fy),
        fz);
    }
  }
  return Uint8Array.from(out, (v) => Math.round((v / total) * 255));
}
