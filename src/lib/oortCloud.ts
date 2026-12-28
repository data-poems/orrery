/*
 * Oort cloud: how strongly its two outlines are drawn. Pure, so it can be
 * tested without WebGL. Drawn by scene/DeepSpace.
 */
/** Camera distance from the Sun below which the cloud is not drawn at all. */
const OORT_FADE_NEAR = 600;
/** Camera distance from the Sun at which the cloud is at full strength. */
const OORT_FADE_FAR = 3000;

/**
 * How strongly the Oort cloud is drawn for a camera this far from the Sun.
 * Nothing among the planets, where it would be another line to read; full
 * strength from the cloud's inner edge outward.
 */
export function oortVisibility(cameraDistance: number): number {
  const x = Math.max(0, Math.min(1, (cameraDistance - OORT_FADE_NEAR) / (OORT_FADE_FAR - OORT_FADE_NEAR)));
  return x * x * (3 - 2 * x);
}
