import test from 'node:test';
import assert from 'node:assert/strict';
import { DEAD_ZONE, keysVector, knobOffset, stickVector } from '../../src/game/joystick';

test('dead zone in the middle', () => {
  assert.deepEqual(stickVector(0, 0, 56), { x: 0, y: 0 });
  const v = stickVector(56 * DEAD_ZONE * 0.9, 0, 56);
  assert.equal(v.x, 0);
  assert.equal(v.y, 0);
});

test('right is +x, up on the screen (smaller y) is +y, never longer than 1', () => {
  const r = stickVector(56, 0, 56);
  assert.ok(Math.abs(r.x - 1) < 1e-9 && Math.abs(r.y) < 1e-9);
  const u = stickVector(0, -56, 56);
  assert.ok(Math.abs(u.y - 1) < 1e-9);
  const far = stickVector(300, 300, 56);
  assert.ok(Math.hypot(far.x, far.y) <= 1 + 1e-9);
  assert.ok(far.x > 0 && far.y < 0);
});

test('the knob stays on the ring', () => {
  const k = knobOffset(300, 0, 56);
  assert.deepEqual(k, { x: 56, y: 0 });
  assert.deepEqual(knobOffset(10, -5, 56), { x: 10, y: -5 });
});

test('keyboard diagonals are not faster', () => {
  const d = keysVector({ left: false, right: true, up: true, down: false });
  assert.ok(Math.abs(Math.hypot(d.x, d.y) - 1) < 1e-9);
  assert.deepEqual(keysVector({ left: true, right: true, up: false, down: false }), { x: 0, y: 0 });
  assert.deepEqual(keysVector({ left: true, right: false, up: false, down: false }), { x: -1, y: 0 });
});
