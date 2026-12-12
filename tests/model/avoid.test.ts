import test from 'node:test';
import assert from 'node:assert/strict';
import { CLEAR, pushAside, REACH } from '../../src/game/avoid';
import { VESSEL_RADIUS } from '../../src/game/vessel';

test('cells far from the capsule are not moved', () => {
  assert.deepEqual(pushAside(2, 0, 0, 0, 0), { x: 2, y: 0 });
  assert.deepEqual(pushAside(0.2, 0, REACH + 0.1, 0, 0), { x: 0.2, y: 0 });
});

test('a cell beside the capsule is moved out to the clear distance', () => {
  const p = pushAside(0.5, 0, 0, 0, 0);
  assert.ok(Math.abs(Math.hypot(p.x, p.y) - CLEAR) < 1e-9);
  assert.ok(p.x > 0);
});

test('less push further ahead, and a cell right in front is moved too', () => {
  const near = pushAside(0.3, 0, 0.3, 0, 0);
  const far = pushAside(0.3, 0, 1.8, 0, 0);
  assert.ok(near.x > far.x && far.x > 0.3);
  const centre = pushAside(1, 0, 0, 1, 0);
  assert.ok(Math.hypot(centre.x - 1, centre.y) > 0.9);
});

test('a pushed cell stays inside the vessel', () => {
  const p = pushAside(2.6, 0, 0, 2.2, 0);
  assert.ok(Math.hypot(p.x, p.y) <= VESSEL_RADIUS * 0.92 + 1e-9);
});
