/**
 * Cells make way for the capsule (pure, tested in tests/model/avoid.test.ts).
 * (x, y) = a cell's place across the tube, along = its distance ahead (+) or behind (−) the capsule,
 * (cx, cy) = the capsule's place across the tube. A cell closer than CLEAR is moved out to CLEAR,
 * fully beside the capsule and less and less further ahead or behind (so it slides away smoothly).
 */

import { VESSEL_RADIUS } from './vessel';

export const CLEAR = 1.35;
export const REACH = 2.2;

export function pushAside(x: number, y: number, along: number, cx: number, cy: number): { x: number; y: number } {
  const a = Math.abs(along);
  if (a >= REACH) return { x, y };
  const dx = x - cx;
  const dy = y - cy;
  const d = Math.hypot(dx, dy);
  if (d >= CLEAR) return { x, y };
  const weight = 1 - a / REACH;
  // straight in front of the capsule's centre: push towards the tube's middle or upwards
  let ux = dx / (d || 1);
  let uy = dy / (d || 1);
  if (d < 1e-6) {
    const back = Math.hypot(cx, cy);
    ux = back > 1e-6 ? -cx / back : 0;
    uy = back > 1e-6 ? -cy / back : 1;
  }
  const want = d + (CLEAR - d) * weight;
  let nx = cx + ux * want;
  let ny = cy + uy * want;
  const max = VESSEL_RADIUS * 0.92;
  const r = Math.hypot(nx, ny);
  if (r > max) {
    nx = (nx / r) * max;
    ny = (ny / r) * max;
  }
  return { x: nx, y: ny };
}

/**
 * Oyun Aşaması 2: cells also keep away from the camera, so none covers the screen.
 * along = the cell's distance ahead (+) or behind (−) the camera, (camX, camY) = the camera's place
 * across the tube. Within CAMERA_CORE along it is pushed out to CAMERA_CLEAR, less over CAMERA_FADE beyond.
 */
export const CAMERA_CLEAR = 1.25;
export const CAMERA_CORE = 0.9;
export const CAMERA_FADE = 1.1;

export function keepFromCamera(x: number, y: number, along: number, camX: number, camY: number): { x: number; y: number } {
  const outside = Math.abs(along) - CAMERA_CORE;
  if (outside >= CAMERA_FADE) return { x, y };
  const dx = x - camX;
  const dy = y - camY;
  const d = Math.hypot(dx, dy);
  if (d >= CAMERA_CLEAR) return { x, y };
  const weight = outside <= 0 ? 1 : 1 - outside / CAMERA_FADE;
  let ux = dx / (d || 1);
  let uy = dy / (d || 1);
  if (d < 1e-6) {
    const back = Math.hypot(camX, camY);
    ux = back > 1e-6 ? -camX / back : 0;
    uy = back > 1e-6 ? -camY / back : -1;
  }
  const want = d + (CAMERA_CLEAR - d) * weight;
  let nx = camX + ux * want;
  let ny = camY + uy * want;
  const max = VESSEL_RADIUS * 0.92;
  const r = Math.hypot(nx, ny);
  if (r > max) {
    nx = (nx / r) * max;
    ny = (ny / r) * max;
  }
  return { x: nx, y: ny };
}

/**
 * Where the camera is, in vessel terms (along = ahead of the capsule, x/y across the tube), at the
 * moment `intro` (0 = start, looking at Menti's face; 1 = behind the capsule). Player.tsx builds the
 * camera from these same numbers.
 */
export function cameraPlace(offsetX: number, offsetY: number, intro: number): { along: number; x: number; y: number } {
  const chase = { along: -3.6, x: offsetX * 0.55, y: offsetY * 0.55 + 0.95 };
  if (intro >= 1) return chase;
  const e = intro * intro * (3 - 2 * intro);
  const arc = Math.sin(Math.PI * e);
  const front = { along: 2.3, x: offsetX + 0.5, y: offsetY + 0.15 };
  return {
    along: front.along + (chase.along - front.along) * e,
    x: front.x + (chase.x - front.x) * e + 1.7 * arc,
    y: front.y + (chase.y - front.y) * e + 0.9 * arc,
  };
}
