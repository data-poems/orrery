/*
 * Oort cloud: where its points sit and how strongly they are drawn. Pure, so it
 * can be tested without WebGL. Drawn by scene/DeepSpace.
 */
import { OORT_CLOUD } from '../data/deepspace';

/** Camera distance from the Sun below which the cloud is not drawn at all. */
const OORT_FADE_NEAR = 600;
/** Camera distance from the Sun at which the cloud is at full strength. */
const OORT_FADE_FAR = 3000;

/**
 * How strongly the Oort cloud is drawn for a camera this far from the Sun.
 * Nothing among the planets, where its points would read as extra stars; full
 * strength from the cloud's inner edge outward.
 */
export function oortVisibility(cameraDistance: number): number {
  const x = Math.max(0, Math.min(1, (cameraDistance - OORT_FADE_NEAR) / (OORT_FADE_FAR - OORT_FADE_NEAR)));
  return x * x * (3 - 2 * x);
}

/** Positions for the shell: uniform in direction, weighted toward the outer edge. */
export function oortPositions(count: number, random: () => number = Math.random): Float32Array {
  const { innerRadius, outerRadius } = OORT_CLOUD;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = innerRadius + (outerRadius - innerRadius) * Math.cbrt(random());
    const theta = Math.acos(2 * random() - 1);
    const phi = random() * Math.PI * 2;
    arr[i * 3] = r * Math.sin(theta) * Math.cos(phi);
    arr[i * 3 + 1] = r * Math.cos(theta);
    arr[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi);
  }
  return arr;
}
