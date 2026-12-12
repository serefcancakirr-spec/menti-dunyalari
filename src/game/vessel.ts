/**
 * The blood vessel the capsule travels through (pure, tested in tests/model/vessel.test.ts).
 * A closed, gently winding tube. Positions along it are given as a distance `s` (scene units);
 * `frameAt` gives the point on the centre line and three directions there:
 * forward (along the flow), right and up. "Up" stays close to the world's up, so the camera never rolls over.
 */

import { CatmullRomCurve3, Vector3 } from 'three';

export const VESSEL_RADIUS = 3.2;
/** How far from the centre line the capsule may go (its own size kept away from the wall). */
export const MAX_OFFSET = VESSEL_RADIUS - 0.95;
export const SAMPLES = 2400;

export interface Vessel {
  curve: CatmullRomCurve3;
  length: number;
  points: Float32Array;
  forward: Float32Array;
  right: Float32Array;
  up: Float32Array;
}

export function controlPoints(count = 16): Vector3[] {
  const pts: Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = 58 + 11 * Math.sin(3 * a) + 4 * Math.cos(5 * a);
    pts.push(new Vector3(r * Math.cos(a), 6 * Math.sin(2 * a + 0.5) + 2 * Math.sin(5 * a), 0.8 * r * Math.sin(a)));
  }
  return pts;
}

export function createVessel(): Vessel {
  const curve = new CatmullRomCurve3(controlPoints(), true, 'centripetal');
  curve.arcLengthDivisions = 4000;
  const length = curve.getLength();
  const points = new Float32Array(SAMPLES * 3);
  const forward = new Float32Array(SAMPLES * 3);
  const right = new Float32Array(SAMPLES * 3);
  const up = new Float32Array(SAMPLES * 3);
  const worldUp = new Vector3(0, 1, 0);
  const p = new Vector3();
  const t = new Vector3();
  const r = new Vector3();
  const u = new Vector3();
  for (let i = 0; i < SAMPLES; i++) {
    const at = i / SAMPLES;
    curve.getPointAt(at, p);
    curve.getTangentAt(at, t).normalize();
    r.crossVectors(t, worldUp).normalize();
    u.crossVectors(r, t).normalize();
    p.toArray(points, i * 3);
    t.toArray(forward, i * 3);
    r.toArray(right, i * 3);
    u.toArray(up, i * 3);
  }
  return { curve, length, points, forward, right, up };
}

export function wrap(s: number, length: number): number {
  const m = s % length;
  return m < 0 ? m + length : m;
}

export interface Frame {
  point: Vector3;
  forward: Vector3;
  right: Vector3;
  up: Vector3;
}

export function makeFrame(): Frame {
  return { point: new Vector3(), forward: new Vector3(), right: new Vector3(), up: new Vector3() };
}

function lerpInto(out: Vector3, arr: Float32Array, i: number, j: number, k: number): void {
  out.set(
    arr[i * 3] + (arr[j * 3] - arr[i * 3]) * k,
    arr[i * 3 + 1] + (arr[j * 3 + 1] - arr[i * 3 + 1]) * k,
    arr[i * 3 + 2] + (arr[j * 3 + 2] - arr[i * 3 + 2]) * k,
  );
}

/** Fills `out` for distance s along the vessel (any s: it wraps around the loop). */
export function frameAt(v: Vessel, s: number, out: Frame): Frame {
  const x = (wrap(s, v.length) / v.length) * SAMPLES;
  const i = Math.floor(x) % SAMPLES;
  const j = (i + 1) % SAMPLES;
  const k = x - Math.floor(x);
  lerpInto(out.point, v.points, i, j, k);
  lerpInto(out.forward, v.forward, i, j, k);
  out.forward.normalize();
  lerpInto(out.right, v.right, i, j, k);
  out.right.normalize();
  lerpInto(out.up, v.up, i, j, k);
  out.up.normalize();
  return out;
}

/** Point at distance s, moved sideways by (x right, y up) inside the tube. */
export function pointAt(v: Vessel, s: number, x: number, y: number, frame: Frame, out: Vector3): Vector3 {
  frameAt(v, s, frame);
  return out.copy(frame.point).addScaledVector(frame.right, x).addScaledVector(frame.up, y);
}

/** Keeps the capsule inside the tube: (x, y) is pulled back onto the circle of radius `max`. */
export function clampOffset(x: number, y: number, max = MAX_OFFSET): { x: number; y: number; atWall: boolean } {
  const len = Math.hypot(x, y);
  if (len <= max) return { x, y, atWall: false };
  return { x: (x / len) * max, y: (y / len) * max, atWall: true };
}
