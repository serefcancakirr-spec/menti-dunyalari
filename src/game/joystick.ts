/**
 * On-screen steering stick (pure, tested in tests/model/joystick.test.ts).
 * dx, dy = finger position minus the stick's centre in screen pixels (dy grows downwards).
 * Returns x (right +) and y (up +) inside the unit circle, with a small dead zone in the middle.
 */

export const DEAD_ZONE = 0.12;

export function stickVector(dx: number, dy: number, radius: number, deadZone = DEAD_ZONE): { x: number; y: number } {
  if (!(radius > 0)) return { x: 0, y: 0 };
  let x = dx / radius;
  let y = -dy / radius;
  const len = Math.hypot(x, y);
  if (len <= deadZone) return { x: 0, y: 0 };
  const clamped = Math.min(1, len);
  const scaled = (clamped - deadZone) / (1 - deadZone);
  x = (x / len) * scaled;
  y = (y / len) * scaled;
  return { x, y };
}

/** Knob position in pixels for drawing (never outside the ring). */
export function knobOffset(dx: number, dy: number, radius: number): { x: number; y: number } {
  const len = Math.hypot(dx, dy);
  if (len <= radius || len === 0) return { x: dx, y: dy };
  return { x: (dx / len) * radius, y: (dy / len) * radius };
}

/** Keyboard: arrows or WASD give the same kind of vector (diagonals kept inside the circle). */
export function keysVector(keys: { left: boolean; right: boolean; up: boolean; down: boolean }): { x: number; y: number } {
  const x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const y = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
  const len = Math.hypot(x, y);
  return len > 1 ? { x: x / len, y: y / len } : { x, y };
}
