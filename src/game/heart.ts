/**
 * Oyun Aşaması 5 "Dört Oda": the inside of the heart as a closed loop of pieces (pure, tested in
 * tests/model/heart.test.ts). Rooms are spheres (the four chambers); tubes join them (short necks
 * through the valves between the atria and the ventricles, the pulmonary artery → lungs → pulmonary
 * veins, and the aorta → the body → the venae cavae back to the right atrium).
 * Every room has 2–3 signposted exits on its far wall: the right one has a valve (it opens with the
 * heartbeat, so the blood flows one way), the others are closed walls with a short explanation.
 * Sizes are simplified so the way is easy to follow; they are not to scale.
 */

import { CatmullRomCurve3, Vector3 } from 'three';
import { VESSEL_RADIUS } from './vessel';

export type RoomId = 'sag-kulakcik' | 'sag-karincik' | 'sol-kulakcik' | 'sol-karincik';
export type ValveType = 'av' | 'semilunar';

export interface Valve {
  name: string;
  type: ValveType;
  /** Number of leaflets (triküspit 3, mitral 2, half-moon valves 3). */
  leaflets: number;
}

export interface Exit {
  id: string;
  /** The signpost on the wall: where this way leads. */
  label: string;
  correct: boolean;
  /** Direction from the room's centre to the exit (unit). */
  dir: Vector3;
  /** Centre of the opening (or of the closed wall patch), inside the room. */
  point: Vector3;
  /** Radius of the opening (right exit) or of the closed patch. */
  radius: number;
  valve?: Valve;
  /** Why this way is closed (wrong exits), shown by Menti. */
  why?: string;
}

export interface Room {
  kind: 'room';
  id: RoomId;
  name: string;
  center: Vector3;
  radius: number;
  /** Axis = the direction the blood comes in; right and up across it. */
  axis: Vector3;
  right: Vector3;
  up: Vector3;
  /** Distance from the entry opening to the centre along the axis. */
  c0: number;
  /** The entry opening's centre (the end of the tube before). */
  entry: Vector3;
  exits: Exit[];
  /** The way out (the right exit). */
  out: Exit;
  /** Blood rich in oxygen (left side) or poor (right side). */
  oxygen: number;
}

export type ZoneKind = 'vein' | 'artery' | 'lung' | 'body';

export interface Zone {
  from: number;
  to: number;
  kind: ZoneKind;
}

export interface Tube {
  kind: 'tube';
  id: string;
  curve: CatmullRomCurve3;
  length: number;
  samples: number;
  points: Float32Array;
  forward: Float32Array;
  right: Float32Array;
  up: Float32Array;
  zones: Zone[];
  /** Oxygen at the start and the end (it changes inside the lung and body zones). */
  oxygenIn: number;
  oxygenOut: number;
}

export type Piece = Room | Tube;

export interface Heart {
  pieces: Piece[];
  rooms: Record<RoomId, Room>;
}

export const TUBE_RADIUS = VESSEL_RADIUS;
/** How far Menti's centre keeps from a room's wall. */
export const ROOM_MARGIN = 1.1;
/** Menti swims slower in the big rooms (the blood there is slower too). */
export const ROOM_FLOW = 0.6;

const WORLD_UP = new Vector3(0, 1, 0);

function frameOf(axis: Vector3): { right: Vector3; up: Vector3 } {
  const right = new Vector3().crossVectors(axis, WORLD_UP).normalize();
  const up = new Vector3().crossVectors(right, axis).normalize();
  return { right, up };
}

interface ExitPlan {
  id: string;
  label: string;
  correct: boolean;
  /** Around the far wall, in degrees: 0 = right, 90 = up. */
  around: number;
  /** Angle from the axis, in degrees. */
  tilt: number;
  valve?: Valve;
  why?: string;
}

function makeRoom(id: RoomId, name: string, entry: Vector3, axis: Vector3, radius: number, oxygen: number, plans: ExitPlan[]): Room {
  const a = axis.clone().normalize();
  const { right, up } = frameOf(a);
  const c0 = Math.sqrt(radius * radius - TUBE_RADIUS * TUBE_RADIUS);
  const center = entry.clone().addScaledVector(a, c0);
  const exits: Exit[] = plans.map((p) => {
    const t = (p.tilt * Math.PI) / 180;
    const r = (p.around * Math.PI) / 180;
    const dir = a
      .clone()
      .multiplyScalar(Math.cos(t))
      .addScaledVector(right, Math.sin(t) * Math.cos(r))
      .addScaledVector(up, Math.sin(t) * Math.sin(r))
      .normalize();
    const hole = p.correct ? TUBE_RADIUS : 2.5;
    const depth = Math.sqrt(radius * radius - hole * hole);
    return { id: p.id, label: p.label, correct: p.correct, dir, point: center.clone().addScaledVector(dir, depth), radius: hole, valve: p.valve, why: p.why };
  });
  const out = exits.find((e) => e.correct)!;
  return { kind: 'room', id, name, center, radius, axis: a, right, up, c0, entry, exits, out, oxygen };
}

const TUBE_SAMPLES_PER_UNIT = 4;

function makeTube(id: string, pts: Vector3[], zones: (length: number) => Zone[], oxygenIn: number, oxygenOut: number): Tube {
  const curve = new CatmullRomCurve3(pts, false, 'centripetal');
  curve.arcLengthDivisions = 2000;
  const length = curve.getLength();
  const samples = Math.max(16, Math.round(length * TUBE_SAMPLES_PER_UNIT));
  const points = new Float32Array((samples + 1) * 3);
  const forward = new Float32Array((samples + 1) * 3);
  const right = new Float32Array((samples + 1) * 3);
  const up = new Float32Array((samples + 1) * 3);
  const p = new Vector3();
  const t = new Vector3();
  const r = new Vector3();
  const u = new Vector3();
  for (let i = 0; i <= samples; i++) {
    const at = i / samples;
    curve.getPointAt(at, p);
    curve.getTangentAt(at, t).normalize();
    r.crossVectors(t, WORLD_UP).normalize();
    u.crossVectors(r, t).normalize();
    p.toArray(points, i * 3);
    t.toArray(forward, i * 3);
    r.toArray(right, i * 3);
    u.toArray(up, i * 3);
  }
  return { kind: 'tube', id, curve, length, samples, points, forward, right, up, zones: zones(length), oxygenIn, oxygenOut };
}

/** Control points for a tube leaving `from` along `dirOut` and arriving at `to` along `dirIn`, through `via`. */
function route(from: Vector3, dirOut: Vector3, via: Vector3[], to: Vector3, dirIn: Vector3, lead = 5): Vector3[] {
  return [
    from.clone(),
    from.clone().addScaledVector(dirOut, lead),
    ...via,
    to.clone().addScaledVector(dirIn, -lead),
    to.clone(),
  ];
}

export const VALVES: Record<string, Valve> = {
  triküspit: { name: 'Triküspit kapakçık', type: 'av', leaflets: 3 },
  akciğer: { name: 'Akciğer atardamarı kapakçığı (yarım ay)', type: 'semilunar', leaflets: 3 },
  mitral: { name: 'Mitral (biküspit) kapakçık', type: 'av', leaflets: 2 },
  aort: { name: 'Aort kapakçığı (yarım ay)', type: 'semilunar', leaflets: 3 },
};

const SEPTUM = 'Kalbin sağ ve sol yarısı arasında bir duvar var. Oksijeni az kan ile oksijence zengin kan karışmaz.';

export function createHeart(): Heart {
  // right atrium: the blood comes in from the body (venae cavae) along +z
  const ra = makeRoom('sag-kulakcik', 'Sağ kulakçık', new Vector3(0, 0, 0), new Vector3(0, 0, 1), 7.5, 0, [
    { id: 'ra-rv', label: 'Sağ karıncık', correct: true, around: 235, tilt: 36, valve: VALVES['triküspit'] },
    { id: 'ra-la', label: 'Sol kulakçık', correct: false, around: 20, tilt: 40, why: SEPTUM },
  ]);
  // a short neck through the tricuspid valve into the right ventricle
  const raOut = ra.out;
  const neck1End = raOut.point.clone().addScaledVector(raOut.dir, 7);
  const neck1 = makeTube('triküspit', [raOut.point.clone(), raOut.point.clone().addScaledVector(raOut.dir, 3.5), neck1End], () => [{ from: 0, to: Infinity, kind: 'vein' }], 0, 0);
  const rv = makeRoom('sag-karincik', 'Sağ karıncık', neck1End, raOut.dir, 8.5, 0, [
    { id: 'rv-pa', label: 'Akciğer atardamarı', correct: true, around: 70, tilt: 34, valve: VALVES['akciğer'] },
    { id: 'rv-ao', label: 'Aort', correct: false, around: 190, tilt: 36, why: 'Aort sol karıncıktan çıkar. Sağ karıncık kanı akciğerlere gönderir.' },
    { id: 'rv-lv', label: 'Sol karıncık', correct: false, around: 310, tilt: 36, why: SEPTUM },
  ]);
  // pulmonary artery → the lungs (the blood takes oxygen) → pulmonary veins → left atrium
  const laEntry = new Vector3(-6, 4, 60);
  const laAxis = new Vector3(0.2, -0.1, -1).normalize();
  const rvOut = rv.out;
  const lungPts = route(rvOut.point, rvOut.dir, [new Vector3(18, 6, 42), new Vector3(16, 18, 64), new Vector3(2, 16, 80)], laEntry, laAxis, 7);
  const lung = makeTube(
    'akciğer',
    lungPts,
    (len) => [
      { from: 0, to: len * 0.34, kind: 'artery' },
      { from: len * 0.34, to: len * 0.62, kind: 'lung' },
      { from: len * 0.62, to: Infinity, kind: 'vein' },
    ],
    0,
    1,
  );
  const la = makeRoom('sol-kulakcik', 'Sol kulakçık', laEntry, laAxis, 7.5, 1, [
    { id: 'la-lv', label: 'Sol karıncık', correct: true, around: 250, tilt: 36, valve: VALVES['mitral'] },
    { id: 'la-ra', label: 'Sağ kulakçık', correct: false, around: 60, tilt: 40, why: SEPTUM },
  ]);
  const laOut = la.out;
  const neck2End = laOut.point.clone().addScaledVector(laOut.dir, 7);
  const neck2 = makeTube('mitral', [laOut.point.clone(), laOut.point.clone().addScaledVector(laOut.dir, 3.5), neck2End], () => [{ from: 0, to: Infinity, kind: 'artery' }], 1, 1);
  const lv = makeRoom('sol-karincik', 'Sol karıncık', neck2End, laOut.dir, 9, 1, [
    { id: 'lv-ao', label: 'Aort', correct: true, around: 100, tilt: 34, valve: VALVES['aort'] },
    { id: 'lv-pa', label: 'Akciğer atardamarı', correct: false, around: 220, tilt: 36, why: 'Akciğer atardamarı sağ karıncıktan çıkar. Sol karıncık kanı aort ile bütün vücuda gönderir.' },
    { id: 'lv-rv', label: 'Sağ karıncık', correct: false, around: 340, tilt: 36, why: SEPTUM },
  ]);
  // aorta → the body (the cells use the oxygen) → venae cavae → right atrium
  const lvOut = lv.out;
  const bodyPts = route(lvOut.point, lvOut.dir, [new Vector3(-12, -26, 14), new Vector3(-26, -20, -6), new Vector3(-16, -8, -26)], ra.entry, ra.axis, 9);
  const body = makeTube(
    'aort',
    bodyPts,
    (len) => [
      { from: 0, to: len * 0.36, kind: 'artery' },
      { from: len * 0.36, to: len * 0.6, kind: 'body' },
      { from: len * 0.6, to: Infinity, kind: 'vein' },
    ],
    1,
    0,
  );
  const pieces: Piece[] = [ra, neck1, rv, lung, la, neck2, lv, body];
  return { pieces, rooms: { 'sag-kulakcik': ra, 'sag-karincik': rv, 'sol-kulakcik': la, 'sol-karincik': lv } };
}

export interface TubeFrame {
  point: Vector3;
  forward: Vector3;
  right: Vector3;
  up: Vector3;
}

export function makeTubeFrame(): TubeFrame {
  return { point: new Vector3(), forward: new Vector3(), right: new Vector3(), up: new Vector3() };
}

function lerpInto(out: Vector3, arr: Float32Array, i: number, j: number, k: number): void {
  out.set(
    arr[i * 3] + (arr[j * 3] - arr[i * 3]) * k,
    arr[i * 3 + 1] + (arr[j * 3 + 1] - arr[i * 3 + 1]) * k,
    arr[i * 3 + 2] + (arr[j * 3 + 2] - arr[i * 3 + 2]) * k,
  );
}

/** Frame at distance s along an open tube (s is kept between 0 and the tube's length). */
export function tubeFrameAt(t: Tube, s: number, out: TubeFrame): TubeFrame {
  const x = (Math.min(Math.max(s, 0), t.length) / t.length) * t.samples;
  const i = Math.min(Math.floor(x), t.samples - 1);
  const k = x - i;
  lerpInto(out.point, t.points, i, i + 1, k);
  lerpInto(out.forward, t.forward, i, i + 1, k);
  out.forward.normalize();
  lerpInto(out.right, t.right, i, i + 1, k);
  out.right.normalize();
  lerpInto(out.up, t.up, i, i + 1, k);
  out.up.normalize();
  return out;
}

export function zoneAt(t: Tube, s: number): ZoneKind {
  for (const z of t.zones) if (s >= z.from && s < z.to) return z.kind;
  return t.zones[t.zones.length - 1].kind;
}

/** Oxygen in the blood (0 poor, dark red … 1 rich, bright red) at distance s along a tube. */
export function tubeOxygen(t: Tube, s: number): number {
  if (t.oxygenIn === t.oxygenOut) return t.oxygenIn;
  const change = t.zones.find((z) => z.kind === 'lung' || z.kind === 'body');
  if (!change) return t.oxygenIn;
  const k = Math.min(1, Math.max(0, (s - change.from) / (change.to - change.from)));
  const e = k * k * (3 - 2 * k);
  return t.oxygenIn + (t.oxygenOut - t.oxygenIn) * e;
}

/**
 * How open a valve is (0 closed … 1 open) at a moment of the heartbeat (phase 0–1, see flow.ts: the
 * strong "lub" at 0.02 and the "dub" at 0.32). The heart sounds are the valves closing: at "lub" the
 * valves between the atria and the ventricles (triküspit, mitral) close and the ventricles squeeze, so
 * the half-moon valves (to the pulmonary artery and the aorta) open; at "dub" those close again and the
 * atrioventricular valves open while the ventricles fill.
 */
export function valveOpen(type: ValveType, phase: number): number {
  const ramp = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  const p = ((phase % 1) + 1) % 1;
  if (type === 'semilunar') return Math.min(ramp(p, 0.05, 0.1), 1 - ramp(p, 0.27, 0.32));
  // atrioventricular: open from just after "dub" until "lub"
  if (p < 0.02) return 1 - ramp(p, -0.01, 0.02);
  return Math.min(ramp(p, 0.34, 0.4), 1 - ramp(p, 0.99, 1.02));
}

/** A valve lets Menti through when it is at least this open. */
export const PASS_OPEN = 0.6;

/**
 * The blood's way through the whole loop as one line (for the cells): through each room from the
 * entry, past the centre, to the right exit; then along each tube. Sampled every STEP units.
 * `spread` = how far from the line the cells may be; `oxygen` = 0 poor … 1 rich.
 */
export interface FlowLine {
  length: number;
  /** Where each piece starts on the line. */
  starts: number[];
  /** Length of each piece on the line. */
  lengths: number[];
  count: number;
  points: Float32Array;
  forward: Float32Array;
  right: Float32Array;
  up: Float32Array;
  spread: Float32Array;
  oxygen: Float32Array;
}

export const FLOW_STEP = 0.25;

function roomLinePoint(r: Room, u: number, out: Vector3): Vector3 {
  // quadratic curve: entry → (centre) → right exit
  const a = (1 - u) * (1 - u);
  const b = 2 * (1 - u) * u;
  const c = u * u;
  return out.set(
    a * r.entry.x + b * r.center.x + c * r.out.point.x,
    a * r.entry.y + b * r.center.y + c * r.out.point.y,
    a * r.entry.z + b * r.center.z + c * r.out.point.z,
  );
}

function roomLineLength(r: Room): number {
  let len = 0;
  const p = new Vector3();
  const q = new Vector3();
  roomLinePoint(r, 0, q);
  for (let i = 1; i <= 64; i++) {
    roomLinePoint(r, i / 64, p);
    len += p.distanceTo(q);
    q.copy(p);
  }
  return len;
}

export function createFlowLine(heart: Heart): FlowLine {
  const lengths = heart.pieces.map((p) => (p.kind === 'room' ? roomLineLength(p) : p.length));
  const starts: number[] = [];
  let total = 0;
  for (const l of lengths) {
    starts.push(total);
    total += l;
  }
  const count = Math.ceil(total / FLOW_STEP);
  const points = new Float32Array(count * 3);
  const forward = new Float32Array(count * 3);
  const right = new Float32Array(count * 3);
  const up = new Float32Array(count * 3);
  const spread = new Float32Array(count);
  const oxygen = new Float32Array(count);
  const p = new Vector3();
  const q = new Vector3();
  const f = new Vector3();
  const r = new Vector3();
  const u = new Vector3();
  const tf = makeTubeFrame();
  let piece = 0;
  for (let i = 0; i < count; i++) {
    const g = i * FLOW_STEP;
    while (piece < heart.pieces.length - 1 && g >= starts[piece + 1]) piece++;
    const pc = heart.pieces[piece];
    const local = g - starts[piece];
    if (pc.kind === 'tube') {
      tubeFrameAt(pc, local, tf);
      p.copy(tf.point);
      f.copy(tf.forward);
      spread[i] = TUBE_RADIUS * 0.86;
      oxygen[i] = tubeOxygen(pc, local);
    } else {
      const k = Math.min(1, local / lengths[piece]);
      roomLinePoint(pc, k, p);
      roomLinePoint(pc, Math.min(1, k + 0.01), q);
      if (k >= 0.99) {
        roomLinePoint(pc, 0.99, q);
        f.subVectors(p, q);
      } else f.subVectors(q, p);
      f.normalize();
      const wide = pc.radius * 0.72;
      spread[i] = TUBE_RADIUS * 0.86 + (wide - TUBE_RADIUS * 0.86) * Math.sin(Math.PI * k);
      oxygen[i] = pc.oxygen;
    }
    r.crossVectors(f, WORLD_UP).normalize();
    u.crossVectors(r, f).normalize();
    p.toArray(points, i * 3);
    f.toArray(forward, i * 3);
    r.toArray(right, i * 3);
    u.toArray(up, i * 3);
  }
  return { length: count * FLOW_STEP, starts, lengths, count, points, forward, right, up, spread, oxygen };
}

/** Index of the flow line sample at distance g (wraps around the loop). */
export function flowIndex(line: FlowLine, g: number): number {
  const m = ((g % line.length) + line.length) % line.length;
  return Math.min(line.count - 1, Math.floor(m / FLOW_STEP));
}

/**
 * Menti in the heart: in which piece, how far in (s) and where across (x right, y up).
 * In a tube s runs along the tube and x, y are measured from its centre line; in a room s runs
 * along the room's axis from the entry opening and x, y across it.
 */
export interface HeartPlace {
  piece: number;
  s: number;
  x: number;
  y: number;
}

/** What happened in a step (at most one thing). */
export type HeartEvent =
  | { type: 'enter'; room: RoomId }
  | { type: 'pass'; room: RoomId; exit: Exit }
  | { type: 'wait'; room: RoomId; exit: Exit }
  | { type: 'wrong'; room: RoomId; exit: Exit }
  | { type: 'wall'; room: RoomId }
  | { type: 'zone'; zone: ZoneKind };

export const HEART_MAX_OFFSET = TUBE_RADIUS - 0.95;
/** Menti swims back this far from a closed (wrong) exit. */
export const BOUNCE = 2.2;

/** Where the start is: in the vena cava, a little before the right atrium. */
export function heartStart(heart: Heart): HeartPlace {
  const last = heart.pieces.length - 1;
  const t = heart.pieces[last] as Tube;
  return { piece: last, s: t.length - 18, x: 0, y: 0 };
}

/** Menti's place in the 3D world. */
export function heartPoint(heart: Heart, at: HeartPlace, out: Vector3, frame = makeTubeFrame()): Vector3 {
  const p = heart.pieces[at.piece];
  if (p.kind === 'tube') {
    tubeFrameAt(p, at.s, frame);
    return out.copy(frame.point).addScaledVector(frame.right, at.x).addScaledVector(frame.up, at.y);
  }
  return out.copy(p.entry).addScaledVector(p.axis, at.s).addScaledVector(p.right, at.x).addScaledVector(p.up, at.y);
}

/** The direction frame at Menti's place (forward along the flow, right and up). */
export function heartFrame(heart: Heart, at: HeartPlace, out: TubeFrame): TubeFrame {
  const p = heart.pieces[at.piece];
  if (p.kind === 'tube') return tubeFrameAt(p, at.s, out);
  out.point.copy(p.entry).addScaledVector(p.axis, at.s);
  out.forward.copy(p.axis);
  out.right.copy(p.right);
  out.up.copy(p.up);
  return out;
}

/** An exit's place across the room (x, y) where Menti meets it at the wall. */
export function exitAcross(room: Room, exit: Exit): { x: number; y: number } {
  const r = room.radius - ROOM_MARGIN;
  return { x: r * exit.dir.dot(room.right), y: r * exit.dir.dot(room.up) };
}

/** How far across Menti may be at distance s into a room (the sphere, and the opening near the entry). */
export function roomAcross(room: Room, s: number): number {
  const r = room.radius - ROOM_MARGIN;
  const d = s - room.c0;
  const inside = d >= 0 ? r : Math.sqrt(Math.max(0, r * r - d * d));
  return s < 3 ? Math.max(inside, HEART_MAX_OFFSET) : inside;
}

/** The exit (if any) whose opening Menti at (s, x, y) in the room points into. */
export function exitAt(room: Room, s: number, x: number, y: number): Exit | null {
  const v = new Vector3(s - room.c0, x, y);
  if (v.lengthSq() < 1e-6) return null;
  v.normalize();
  for (const e of room.exits) {
    const local = new Vector3(e.dir.dot(room.axis), e.dir.dot(room.right), e.dir.dot(room.up));
    const cone = Math.asin(Math.min(1, (e.radius - (e.correct ? 0.55 : 0.2)) / room.radius));
    if (v.angleTo(local) < cone) return e;
  }
  return null;
}

function clampAcross(x: number, y: number, max: number): { x: number; y: number } {
  const len = Math.hypot(x, y);
  if (len <= max) return { x, y };
  return { x: (x / len) * max, y: (y / len) * max };
}

function enterNext(heart: Heart, at: HeartPlace, world: Vector3): HeartPlace {
  const next = (at.piece + 1) % heart.pieces.length;
  const p = heart.pieces[next];
  if (p.kind === 'room') {
    const d = world.clone().sub(p.entry);
    const c = clampAcross(d.dot(p.right), d.dot(p.up), HEART_MAX_OFFSET);
    return { piece: next, s: Math.max(0, d.dot(p.axis)), x: c.x, y: c.y };
  }
  const f = tubeFrameAt(p, 0, makeTubeFrame());
  const d = world.clone().sub(f.point);
  const c = clampAcross(d.dot(f.right), d.dot(f.up), HEART_MAX_OFFSET);
  return { piece: next, s: Math.max(0, d.dot(f.forward)), x: c.x, y: c.y };
}

/**
 * One step: Menti moves `ds` forward with the flow and (dx, dy) across. In a room it stops at the wall:
 * at the right exit it passes when the valve is open (else it waits), at a wrong exit it swims back.
 * `phase` = the heartbeat moment (for the valves).
 */
export function stepHeart(heart: Heart, at: HeartPlace, ds: number, dx: number, dy: number, phase: number): { at: HeartPlace; event: HeartEvent | null; atWall: boolean } {
  const p = heart.pieces[at.piece];
  if (p.kind === 'tube') {
    const before = zoneAt(p, at.s);
    const c = clampAcross(at.x + dx, at.y + dy, HEART_MAX_OFFSET);
    const s = at.s + ds;
    if (s >= p.length) {
      const world = heartPoint(heart, { piece: at.piece, s: p.length, x: c.x, y: c.y }, new Vector3());
      const next = enterNext(heart, at, world);
      const room = heart.pieces[next.piece];
      return { at: next, event: room.kind === 'room' ? { type: 'enter', room: room.id } : null, atWall: false };
    }
    const after = zoneAt(p, s);
    return { at: { piece: at.piece, s, x: c.x, y: c.y }, event: after !== before ? { type: 'zone', zone: after } : null, atWall: false };
  }
  // in a room
  let s = at.s + ds;
  const c = clampAcross(at.x + dx, at.y + dy, roomAcross(p, s));
  const r = p.radius - ROOM_MARGIN;
  const wall = p.c0 + Math.sqrt(Math.max(0, r * r - c.x * c.x - c.y * c.y));
  if (s < wall) return { at: { piece: at.piece, s, x: c.x, y: c.y }, event: null, atWall: false };
  s = wall;
  const exit = exitAt(p, s, c.x, c.y);
  if (exit && exit.correct) {
    const open = exit.valve ? valveOpen(exit.valve.type, phase) : 1;
    if (open >= PASS_OPEN) {
      const world = heartPoint(heart, { piece: at.piece, s, x: c.x, y: c.y }, new Vector3());
      return { at: enterNext(heart, at, world), event: { type: 'pass', room: p.id, exit }, atWall: false };
    }
    return { at: { piece: at.piece, s, x: c.x, y: c.y }, event: { type: 'wait', room: p.id, exit }, atWall: true };
  }
  if (exit) return { at: { piece: at.piece, s: Math.max(0, s - BOUNCE), x: c.x, y: c.y }, event: { type: 'wrong', room: p.id, exit }, atWall: true };
  return { at: { piece: at.piece, s, x: c.x, y: c.y }, event: { type: 'wall', room: p.id }, atWall: true };
}

/** Menti's place on the flow line (so the cells around it can be placed). */
export function heartFlowG(heart: Heart, line: FlowLine, at: HeartPlace): number {
  const p = heart.pieces[at.piece];
  if (p.kind === 'tube') return line.starts[at.piece] + at.s;
  const depth = Math.sqrt(p.radius * p.radius - TUBE_RADIUS * TUBE_RADIUS);
  const k = Math.min(1, Math.max(0, at.s / (p.c0 + depth)));
  return line.starts[at.piece] + line.lengths[at.piece] * k;
}

/** Oxygen in the blood around Menti (0 poor … 1 rich). */
export function heartOxygen(heart: Heart, at: HeartPlace): number {
  const p = heart.pieces[at.piece];
  return p.kind === 'room' ? p.oxygen : tubeOxygen(p, at.s);
}
