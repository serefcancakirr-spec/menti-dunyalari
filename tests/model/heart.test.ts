import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import {
  BOUNCE,
  createFlowLine,
  createHeart,
  exitAcross,
  exitAt,
  HEART_MAX_OFFSET,
  heartFlowG,
  heartOxygen,
  heartPoint,
  heartStart,
  makeTubeFrame,
  PASS_OPEN,
  ROOM_MARGIN,
  stepHeart,
  TUBE_RADIUS,
  tubeFrameAt,
  tubeOxygen,
  valveOpen,
  type HeartPlace,
  type Room,
  type Tube,
} from '../../src/game/heart';

const heart = createHeart();
const rooms = Object.values(heart.rooms);
const tubes = heart.pieces.filter((p): p is Tube => p.kind === 'tube');

test('a closed loop: right atrium → right ventricle → lungs → left atrium → left ventricle → aorta → body → back', () => {
  assert.deepEqual(
    heart.pieces.map((p) => p.id),
    ['sag-kulakcik', 'triküspit', 'sag-karincik', 'akciğer', 'sol-kulakcik', 'mitral', 'sol-karincik', 'aort'],
  );
  const f = makeTubeFrame();
  heart.pieces.forEach((p, i) => {
    const next = heart.pieces[(i + 1) % heart.pieces.length];
    if (p.kind === 'room') {
      assert.equal(next.kind, 'tube');
      tubeFrameAt(next as Tube, 0, f);
      assert.ok(f.point.distanceTo(p.out.point) < 1e-4, `${next.id} starts at the exit of ${p.id}`);
    } else {
      assert.equal(next.kind, 'room');
      tubeFrameAt(p, p.length, f);
      assert.ok(f.point.distanceTo((next as Room).entry) < 1e-3, `${p.id} ends at the entry of ${next.id}`);
      assert.ok(f.forward.dot((next as Room).axis) > 0.99, `${p.id} arrives along the axis of ${next.id}`);
    }
  });
});

test('every room has one right exit with a valve and closed wrong exits with an explanation', () => {
  const want = { 'sag-kulakcik': ['Sağ karıncık', 'av'], 'sag-karincik': ['Akciğer atardamarı', 'semilunar'], 'sol-kulakcik': ['Sol karıncık', 'av'], 'sol-karincik': ['Aort', 'semilunar'] } as const;
  for (const r of rooms) {
    const right = r.exits.filter((e) => e.correct);
    assert.equal(right.length, 1);
    assert.equal(right[0], r.out);
    assert.equal(r.out.label, want[r.id][0]);
    assert.equal(r.out.valve!.type, want[r.id][1]);
    assert.ok(r.exits.length >= 2 && r.exits.length <= 3);
    for (const e of r.exits.filter((x) => !x.correct)) assert.ok(!e.valve && (e.why ?? '').length > 30, e.id);
    // exits do not overlap and keep away from the entry opening
    const cone = (e: { radius: number }) => Math.asin(e.radius / r.radius);
    for (let i = 0; i < r.exits.length; i++) {
      assert.ok(r.exits[i].dir.angleTo(r.axis.clone().negate()) > cone(r.exits[i]) + Math.asin(TUBE_RADIUS / r.radius) + 0.3);
      for (let j = i + 1; j < r.exits.length; j++) assert.ok(r.exits[i].dir.angleTo(r.exits[j].dir) > cone(r.exits[i]) + cone(r.exits[j]), `${r.exits[i].id}/${r.exits[j].id}`);
    }
  }
  assert.equal(heart.rooms['sag-kulakcik'].out.valve!.leaflets, 3);
  assert.equal(heart.rooms['sol-kulakcik'].out.valve!.leaflets, 2);
});

test('rooms and tubes keep clear of each other (nothing pokes through a wall)', () => {
  for (let a = 0; a < rooms.length; a++)
    for (let b = a + 1; b < rooms.length; b++) assert.ok(rooms[a].center.distanceTo(rooms[b].center) > rooms[a].radius + rooms[b].radius);
  const f = makeTubeFrame();
  heart.pieces.forEach((p, i) => {
    if (p.kind !== 'tube') return;
    const own = [heart.pieces[(i - 1 + heart.pieces.length) % heart.pieces.length], heart.pieces[(i + 1) % heart.pieces.length]];
    for (let s = 0; s <= p.length; s += 0.5) {
      tubeFrameAt(p, s, f);
      for (const r of rooms) if (!own.includes(r)) assert.ok(f.point.distanceTo(r.center) > r.radius + TUBE_RADIUS, `${p.id} at ${s} vs ${r.id}`);
      // "up" never turns over (the camera never rolls)
      assert.ok(f.up.y > 0.15, `${p.id} up at ${s}`);
    }
  });
});

test('valves: "lüp" closes the atrioventricular valves and opens the half-moon valves, "dup" the other way round', () => {
  for (let p = 0; p < 1; p += 0.005) {
    const av = valveOpen('av', p);
    const sl = valveOpen('semilunar', p);
    assert.ok(av >= 0 && av <= 1 && sl >= 0 && sl <= 1);
    assert.ok(Math.min(av, sl) === 0, `never both open (phase ${p})`);
  }
  assert.equal(valveOpen('av', 0.03), 0); // just after "lüp"
  assert.equal(valveOpen('semilunar', 0.2), 1); // the ventricles squeeze
  assert.equal(valveOpen('semilunar', 0.33), 0); // just after "dup"
  assert.equal(valveOpen('av', 0.6), 1); // the ventricles fill
  // an atrioventricular valve is open for most of the beat, a half-moon valve for about a fifth
  const share = (t: 'av' | 'semilunar') => Array.from({ length: 1000 }, (_, i) => valveOpen(t, i / 1000) >= PASS_OPEN).filter(Boolean).length / 1000;
  assert.ok(share('av') > 0.55 && share('semilunar') > 0.18 && share('semilunar') < 0.3);
});

test('oxygen: poor on the right side, rich after the lungs, poor again after the body', () => {
  assert.equal(heart.rooms['sag-kulakcik'].oxygen, 0);
  assert.equal(heart.rooms['sag-karincik'].oxygen, 0);
  assert.equal(heart.rooms['sol-kulakcik'].oxygen, 1);
  assert.equal(heart.rooms['sol-karincik'].oxygen, 1);
  const lung = tubes.find((t) => t.id === 'akciğer')!;
  const body = tubes.find((t) => t.id === 'aort')!;
  assert.equal(tubeOxygen(lung, 0), 0);
  assert.equal(tubeOxygen(lung, lung.length), 1);
  assert.equal(tubeOxygen(body, 0), 1);
  assert.equal(tubeOxygen(body, body.length), 0);
  let prev = -1;
  for (let s = 0; s <= lung.length; s += 1) {
    const o = tubeOxygen(lung, s);
    assert.ok(o >= prev - 1e-9);
    prev = o;
  }
  assert.deepEqual(lung.zones.map((z) => z.kind), ['artery', 'lung', 'vein']);
  assert.deepEqual(body.zones.map((z) => z.kind), ['artery', 'body', 'vein']);
});

function roomPlace(id: string): HeartPlace {
  return { piece: heart.pieces.findIndex((p) => p.id === id), s: 1, x: 0, y: 0 };
}

test('in a room Menti stops at the wall; a wrong exit sends it back a little', () => {
  const ra = heart.rooms['sag-kulakcik'];
  let at = roomPlace('sag-kulakcik');
  let r = stepHeart(heart, at, 40, 0, 0, 0.6);
  assert.equal(r.event?.type, 'wall');
  assert.ok(r.atWall && r.at.piece === at.piece);
  assert.ok(Math.abs(heartPoint(heart, r.at, new Vector3()).distanceTo(ra.center) - (ra.radius - ROOM_MARGIN)) < 1e-6);
  // steer straight to the wrong exit
  const wrong = ra.exits.find((e) => !e.correct)!;
  const w = exitAcross(ra, wrong);
  at = { ...at, x: w.x, y: w.y };
  r = stepHeart(heart, at, 40, 0, 0, 0.6);
  assert.equal(r.event?.type, 'wrong');
  assert.equal(r.event?.type === 'wrong' && r.event.exit.id, 'ra-la');
  const wall = ra.c0 + Math.sqrt((ra.radius - ROOM_MARGIN) ** 2 - w.x * w.x - w.y * w.y);
  assert.ok(Math.abs(r.at.s - (wall - BOUNCE)) < 1e-6);
  assert.equal(exitAt(ra, wall, w.x, w.y), wrong);
});

test('at the right exit Menti waits while the valve is closed and passes when it opens', () => {
  const ra = heart.rooms['sag-kulakcik'];
  const w = exitAcross(ra, ra.out);
  const at = { ...roomPlace('sag-kulakcik'), x: w.x, y: w.y };
  const closed = stepHeart(heart, at, 40, 0, 0, 0.1);
  assert.equal(closed.event?.type, 'wait');
  assert.equal(closed.at.piece, at.piece);
  const open = stepHeart(heart, closed.at, 0.1, 0, 0, 0.6);
  assert.equal(open.event?.type, 'pass');
  assert.equal(heart.pieces[open.at.piece].id, 'triküspit');
  assert.ok(Math.hypot(open.at.x, open.at.y) <= HEART_MAX_OFFSET + 1e-9);
  // the ventricle's way out opens only while it squeezes
  const rv = heart.rooms['sag-karincik'];
  const v = exitAcross(rv, rv.out);
  const atRv = { ...roomPlace('sag-karincik'), x: v.x, y: v.y };
  assert.equal(stepHeart(heart, atRv, 40, 0, 0, 0.6).event?.type, 'wait');
  assert.equal(stepHeart(heart, atRv, 40, 0, 0, 0.2).event?.type, 'pass');
});

test('a whole round with an autopilot: the four rooms in the blood\'s order and back to the start, never through a wall', () => {
  let at = heartStart(heart);
  assert.equal(heart.pieces[at.piece].id, 'aort');
  assert.equal(heartOxygen(heart, at), 0);
  const entered: string[] = [];
  const passed: string[] = [];
  let t = 0;
  const p = new Vector3();
  for (let i = 0; i < 40000 && entered.length < 5; i++) {
    t += 0.02;
    const piece = heart.pieces[at.piece];
    let dx = -at.x * 0.1;
    let dy = -at.y * 0.1;
    if (piece.kind === 'room') {
      const w = exitAcross(piece, piece.out);
      dx = Math.max(-0.07, Math.min(0.07, w.x - at.x));
      dy = Math.max(-0.07, Math.min(0.07, w.y - at.y));
    }
    const r = stepHeart(heart, at, 0.12, dx, dy, (t * 75) / 60 % 1);
    at = r.at;
    if (r.event?.type === 'enter') entered.push(r.event.room);
    if (r.event?.type === 'pass') passed.push(r.event.exit.id);
    assert.notEqual(r.event?.type, 'wrong');
    // always inside: a tube's radius or a room's sphere
    heartPoint(heart, at, p);
    const now = heart.pieces[at.piece];
    if (now.kind === 'room') assert.ok(p.distanceTo(now.center) <= now.radius - ROOM_MARGIN + 1e-6 || at.s < 3);
    else assert.ok(Math.hypot(at.x, at.y) <= HEART_MAX_OFFSET + 1e-9);
  }
  assert.deepEqual(entered, ['sag-kulakcik', 'sag-karincik', 'sol-kulakcik', 'sol-karincik', 'sag-kulakcik']);
  assert.deepEqual(passed, ['ra-rv', 'rv-pa', 'la-lv', 'lv-ao']);
});

test('the flow line for the cells runs once around the loop and follows Menti', () => {
  const line = createFlowLine(heart);
  assert.equal(line.starts.length, heart.pieces.length);
  const first = new Vector3(line.points[0], line.points[1], line.points[2]);
  const k = (line.count - 1) * 3;
  const last = new Vector3(line.points[k], line.points[k + 1], line.points[k + 2]);
  assert.ok(first.distanceTo(last) < 1, 'closed');
  for (let i = 1; i < line.count; i++) {
    const a = new Vector3(line.points[(i - 1) * 3], line.points[(i - 1) * 3 + 1], line.points[(i - 1) * 3 + 2]);
    const b = new Vector3(line.points[i * 3], line.points[i * 3 + 1], line.points[i * 3 + 2]);
    assert.ok(a.distanceTo(b) < 0.6, `no jumps (${i})`);
  }
  const at = heartStart(heart);
  const g1 = heartFlowG(heart, line, at);
  const g2 = heartFlowG(heart, line, { ...at, s: at.s + 5 });
  assert.ok(Math.abs(g2 - g1 - 5) < 1e-9);
  const ra = roomPlace('sag-kulakcik');
  assert.ok(heartFlowG(heart, line, { ...ra, s: 6 }) > heartFlowG(heart, line, ra));
});
