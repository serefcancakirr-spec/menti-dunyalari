/**
 * Shared, changing game values. The 3D scene changes them every frame; the buttons and the
 * on-screen numbers read them a few times a second. Kept outside React on purpose, so that
 * 60 changes a second do not redraw the page. Nothing here is saved.
 */

import { FpsMeter } from './fps';
import type { TargetKind } from './mission';

export const input = {
  stickX: 0,
  stickY: 0,
  keyX: 0,
  keyY: 0,
  boostTouch: false,
  boostKey: false,
  /** "Tara" held (finger or E key). */
  scanTouch: false,
  scanKey: false,
  /** Oyun Aşaması 6: "Yükle" held (finger or R key). */
  loadTouch: false,
  loadKey: false,
};

export const runtime = {
  started: false,
  paused: false,
  /** Seconds of play (stops while paused). */
  time: 0,
  distance: 0,
  offsetX: 0,
  offsetY: 0,
  speed: 0,
  atWall: false,
  phase: 0,
  /** The camera's place in vessel terms (ahead of the capsule, across the tube), see avoid.ts cameraPlace. */
  camAlong: -3.6,
  camX: 0,
  camY: 0.95,
  /** Oyun Aşaması 4: what the current mission step wants scanned (set by the app), null = nothing. */
  want: null as TargetKind | null,
  /** Scan progress 0–1 and whether a target is close enough to scan. */
  scan: 0,
  scanReady: false,
  /** The marked target: its place in the 3D world and in vessel terms (along/x/y relative to the capsule). */
  target: { active: false, kind: null as TargetKind | null, index: -1, x: 0, y: 0, z: 0, along: 0, dx: 0, dy: 0, dist: 0, flow: 1 },
  /** Menti swims at the target's speed while scanning it. */
  slowed: false,
  /** Oyun Aşaması 5 (the heart): Menti's place on the blood's flow line and in the 3D world. */
  flowG: 0,
  /** The room whose signposts are shown ('' = none). */
  heartRoom: '',
  /** Oyun Aşaması 5: where Menti is in the heart and the way to the exits (for the screen and the tests). */
  heart: { piece: '', zone: '', atWall: false, exit: '', valve: 0, wantDx: 0, wantDy: 0, wrongDx: 0, wrongDy: 0, oxygen: 0 },
  menti: { x: 0, y: 0, z: 0 },
  /**
   * Oyun Aşaması 6 (Nefes Teslimatı): what the step wants next to the air sacs, Menti's place in the lungs
   * (s = -1 outside them), the air sac to go to (`near`: index, direction, in range), the "Tara"/"Yükle"
   * progress, how many cells were loaded (the 3D scene brightens one cell per load) and the runner's extra
   * carbon dioxide (the air sacs breathe faster while it is high).
   */
  breath: {
    on: false,
    want: null as 'scan' | 'load' | null,
    s: -1,
    near: -1,
    inRange: false,
    along: 0,
    dx: 0,
    dy: 0,
    progress: 0,
    loads: 0,
    extra: 0,
  },
};

export const meter = new FpsMeter(10);

export function resetRuntime(): void {
  Object.assign(runtime, { started: false, paused: false, time: 0, distance: 0, offsetX: 0, offsetY: 0, speed: 0, atWall: false, phase: 0, camAlong: 2.3, camX: 0.5, camY: 0.15, scan: 0, scanReady: false });
  Object.assign(runtime.target, { active: false, kind: null, index: -1, dist: 0 });
  Object.assign(runtime, { flowG: 0, heartRoom: '' });
  Object.assign(runtime.heart, { piece: '', zone: '', atWall: false, exit: '', valve: 0, wantDx: 0, wantDy: 0, wrongDx: 0, wrongDy: 0, oxygen: 0 });
  Object.assign(runtime.breath, { on: false, want: null, s: -1, near: -1, inRange: false, along: 0, dx: 0, dy: 0, progress: 0, loads: 0, extra: 0 });
  Object.assign(input, { stickX: 0, stickY: 0, keyX: 0, keyY: 0, boostTouch: false, boostKey: false, scanTouch: false, scanKey: false, loadTouch: false, loadKey: false });
  meter.reset();
}

export function steering(): { x: number; y: number } {
  const x = Math.max(-1, Math.min(1, input.stickX + input.keyX));
  const y = Math.max(-1, Math.min(1, input.stickY + input.keyY));
  return { x, y };
}

export function loading(): boolean {
  return input.loadTouch || input.loadKey;
}

export function boosting(): boolean {
  return input.boostTouch || input.boostKey;
}
