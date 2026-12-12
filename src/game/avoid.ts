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
