import test from 'node:test';
import assert from 'node:assert/strict';
import { FpsMeter } from '../../src/game/fps';

test('steady 60 frames a second', () => {
  const m = new FpsMeter(10);
  for (let i = 0; i < 600; i++) m.add(1 / 60);
  assert.ok(Math.abs(m.average() - 60) < 0.5);
  assert.ok(Math.abs(m.lowest() - 60) < 1);
  assert.equal(m.seconds(), 10);
});

test('a slow second shows up as the lowest value', () => {
  const m = new FpsMeter(10);
  for (let i = 0; i < 300; i++) m.add(1 / 60); // 5 s at 60
  for (let i = 0; i < 20; i++) m.add(1 / 20); // 1 s at 20
  for (let i = 0; i < 240; i++) m.add(1 / 60); // 4 s at 60
  assert.ok(m.lowest() < 25);
  assert.ok(m.average() > 50);
  assert.ok(Math.abs(m.average(2) - 60) < 0.5);
});

test('pauses and hidden tabs (very long frames) are not counted; reset clears', () => {
  const m = new FpsMeter(10);
  for (let i = 0; i < 120; i++) m.add(1 / 60);
  m.add(5);
  m.add(0);
  assert.ok(Math.abs(m.average() - 60) < 0.5);
  m.reset();
  assert.equal(m.average(), 0);
  assert.equal(m.lowest(), 0);
});

test('only the last 10 seconds count', () => {
  const m = new FpsMeter(10);
  for (let i = 0; i < 200; i++) m.add(1 / 20); // 10 s at 20
  for (let i = 0; i < 600; i++) m.add(1 / 60); // 10 s at 60
  assert.ok(Math.abs(m.average() - 60) < 1);
});
