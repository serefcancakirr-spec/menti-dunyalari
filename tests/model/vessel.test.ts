import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { clampOffset, createVessel, frameAt, makeFrame, MAX_OFFSET, SAMPLES, VESSEL_RADIUS, wrap } from '../../src/game/vessel';

const v = createVessel();

test('a closed loop of a useful length', () => {
  assert.ok(v.length > 250 && v.length < 600, `length ${v.length}`);
  const a = frameAt(v, 0, makeFrame()).point.clone();
  const b = frameAt(v, v.length - 0.001, makeFrame()).point.clone();
  assert.ok(a.distanceTo(b) < 0.05);
});

test('forward, right and up are at right angles; up stays near the sky (the camera never rolls over)', () => {
  const f = makeFrame();
  for (let s = 0; s < v.length; s += v.length / 500) {
    frameAt(v, s, f);
    assert.ok(Math.abs(f.forward.length() - 1) < 1e-6);
    assert.ok(Math.abs(f.forward.dot(f.right)) < 0.02);
    assert.ok(Math.abs(f.forward.dot(f.up)) < 0.02);
    assert.ok(Math.abs(f.right.dot(f.up)) < 0.02);
    assert.ok(f.up.y > 0.85, `up.y ${f.up.y} at ${s}`);
  }
});

test('the tube never touches itself', () => {
  const pts: Vector3[] = [];
  for (let i = 0; i < SAMPLES; i += 6) pts.push(new Vector3(v.points[i * 3], v.points[i * 3 + 1], v.points[i * 3 + 2]));
  const step = v.length / (SAMPLES / 6);
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const along = Math.min(j - i, pts.length - (j - i)) * step;
      if (along < 4 * VESSEL_RADIUS) continue;
      assert.ok(pts[i].distanceTo(pts[j]) > 2 * VESSEL_RADIUS + 1, `too close at ${i}, ${j}`);
    }
  }
});

test('distances wrap around the loop', () => {
  assert.ok(Math.abs(wrap(-1, 100) - 99) < 1e-9);
  assert.ok(Math.abs(wrap(250, 100) - 50) < 1e-9);
});

test('the capsule is kept inside the tube', () => {
  assert.deepEqual(clampOffset(0.5, 0.5), { x: 0.5, y: 0.5, atWall: false });
  const c = clampOffset(10, 0);
  assert.ok(Math.abs(c.x - MAX_OFFSET) < 1e-9 && c.atWall);
  assert.ok(MAX_OFFSET < VESSEL_RADIUS - 0.6);
});
