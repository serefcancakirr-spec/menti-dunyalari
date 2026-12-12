/**
 * Shared, changing game values. The 3D scene changes them every frame; the buttons and the
 * on-screen numbers read them a few times a second. Kept outside React on purpose, so that
 * 60 changes a second do not redraw the page. Nothing here is saved.
 */

import { FpsMeter } from './fps';

export const input = {
  stickX: 0,
  stickY: 0,
  keyX: 0,
  keyY: 0,
  boostTouch: false,
  boostKey: false,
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
};

export const meter = new FpsMeter(10);

export function resetRuntime(): void {
  Object.assign(runtime, { started: false, paused: false, time: 0, distance: 0, offsetX: 0, offsetY: 0, speed: 0, atWall: false, phase: 0, camAlong: 2.3, camX: 0.5, camY: 0.15 });
  Object.assign(input, { stickX: 0, stickY: 0, keyX: 0, keyY: 0, boostTouch: false, boostKey: false });
  meter.reset();
}

export function steering(): { x: number; y: number } {
  const x = Math.max(-1, Math.min(1, input.stickX + input.keyX));
  const y = Math.max(-1, Math.min(1, input.stickY + input.keyY));
  return { x, y };
}

export function boosting(): boolean {
  return input.boostTouch || input.boostKey;
}
