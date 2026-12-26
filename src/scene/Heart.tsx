/**
 * Oyun Aşaması 5 "Dört Oda": the inside of the heart (see game/heart.ts). The four rooms are spheres
 * seen from inside with an opening where the blood comes in and one where it goes out; the tubes are
 * drawn zone by zone (artery and vein walls, the lungs with their air sacs, the body). At every right
 * exit a valve opens and closes with the heartbeat; every exit has a signpost.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  Curve,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Sprite,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from 'three';
import { flowSpeed, pulse } from '../game/flow';
import { flowIndex, TUBE_RADIUS, valveOpen, type Exit, type FlowLine, type Heart as HeartData, type Room, type Tube, type ZoneKind } from '../game/heart';
import { runtime } from '../game/runtime';
import type { GasPlace } from '../game/breath';
import { seeded } from '../game/random';
import { redCellGeometry } from './BloodCells';
import { depthOf, FadeSplit, fadeGeometry, fadeMaterial } from './cell-fade';
import { makeLungTexture, makeMuscleTexture, makeWallTexture } from './wall-texture';

/** A part of a tube's centre line (from a to b, in distance units), so every zone gets its own wall. */
class PartCurve extends Curve<Vector3> {
  constructor(
    private tube: Tube,
    private a: number,
    private b: number,
  ) {
    super();
  }
  getPoint(t: number, target = new Vector3()): Vector3 {
    const s = this.a + (this.b - this.a) * t;
    return this.tube.curve.getPointAt(Math.min(1, Math.max(0, s / this.tube.length)), target);
  }
}

/** A sphere seen from inside, with round openings cut where `holes` point (angle = the opening's half-angle). */
function roomGeometry(radius: number, holes: { dir: Vector3; angle: number }[], pole: Vector3): BufferGeometry {
  // the sphere's pole (where its picture pinches together) is put inside the exit opening, so it is never seen
  const sphere = new SphereGeometry(radius, 96, 64).toNonIndexed();
  sphere.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), pole.clone().normalize()));
  const pos = sphere.attributes.position as BufferAttribute;
  const uv = sphere.attributes.uv as BufferAttribute;
  const keepPos: number[] = [];
  const keepUv: number[] = [];
  const c = new Vector3();
  const v = new Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    c.set(0, 0, 0);
    for (let k = 0; k < 3; k++) c.add(v.fromBufferAttribute(pos, i + k));
    c.normalize();
    if (holes.some((h) => c.angleTo(h.dir) < h.angle)) continue;
    for (let k = 0; k < 3; k++) {
      keepPos.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
      keepUv.push(uv.getX(i + k), uv.getY(i + k));
    }
  }
  sphere.dispose();
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(keepPos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(keepUv), 2));
  g.computeVertexNormals();
  return g;
}

const Z = new Vector3(0, 0, 1);
function facing(dir: Vector3): Quaternion {
  return new Quaternion().setFromUnitVectors(Z, dir.clone().normalize());
}

const ROOM_COLOURS: Record<string, { base: string; ridge: string }> = {
  // the right side carries blood poor in oxygen: a little darker and cooler; the left ventricle is the thickest
  'sag-kulakcik': { base: '#4c0c1c', ridge: '150, 40, 62' },
  'sag-karincik': { base: '#520d1c', ridge: '160, 38, 58' },
  'sol-kulakcik': { base: '#5e0f16', ridge: '186, 46, 50' },
  'sol-karincik': { base: '#640f15', ridge: '196, 48, 48' },
};

function RoomWall({ room, segmentsScale }: { room: Room; segmentsScale: number }) {
  const geometry = useMemo(() => {
    const holes = [
      { dir: room.axis.clone().negate(), angle: Math.asin(TUBE_RADIUS / room.radius) },
      { dir: room.out.dir, angle: Math.asin(TUBE_RADIUS / room.radius) },
    ];
    return roomGeometry(room.radius, holes, room.out.dir);
  }, [room]);
  const colours = ROOM_COLOURS[room.id];
  const texture = useMemo(() => {
    const t = makeMuscleTexture(colours.base, colours.ridge, room.radius * 7);
    t.repeat.set(3, 1);
    return t;
  }, [colours, room.radius]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => texture.dispose(), [texture]);
  const mat = useRef<MeshStandardMaterial>(null);
  useFrame(() => {
    if (mat.current) mat.current.emissiveIntensity = 0.18 + 0.3 * pulse(runtime.phase);
  });
  void segmentsScale;
  return (
    <mesh geometry={geometry} position={room.center}>
      <meshStandardMaterial ref={mat} side={BackSide} map={texture} bumpMap={texture} bumpScale={1.6} emissiveMap={texture} emissive="#ff4a4a" emissiveIntensity={0.2} roughness={0.6} metalness={0} />
    </mesh>
  );
}

const ZONE_LOOK: Record<ZoneKind, { base: string; capillary: string; emissive: string }> = {
  artery: { base: '#5a0c14', capillary: '255, 120, 125', emissive: '#ff3b3b' },
  vein: { base: '#3f0a18', capillary: '220, 100, 130', emissive: '#d83a5a' },
  lung: { base: '#8a3442', capillary: '255, 160, 170', emissive: '#ff8a9a' },
  body: { base: '#4a0a12', capillary: '255, 150, 120', emissive: '#ff6a3b' },
};

function TubeZone({ tube, from, to, kind, segments, radial, muscle = false }: { tube: Tube; from: number; to: number; kind: ZoneKind; segments: number; radial: number; muscle?: boolean }) {
  const geometry = useMemo(() => new TubeGeometry(new PartCurve(tube, from, to), Math.max(8, segments), TUBE_RADIUS, radial, false), [tube, from, to, segments, radial]);
  const texture = useMemo(() => {
    const look = ZONE_LOOK[kind];
    // Oyun Aşaması 7: in Kas Acil Durumu the body part is the leg muscle (muscle tissue around the capillaries)
    const t = kind === 'lung' ? makeLungTexture() : kind === 'body' && muscle ? makeMuscleTexture('#4a0a12', '210, 70, 70', 11) : makeWallTexture(look.base, look.capillary);
    // the air sacs should look round: more repeats around the tube (it is about 20 units around, 7 per repeat along)
    if (kind === 'lung') t.repeat.set(Math.max(1, Math.round((to - from) / 13)), 3);
    else t.repeat.set(Math.max(1, Math.round((to - from) / 7)), 1);
    return t;
  }, [kind, from, to, muscle]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => texture.dispose(), [texture]);
  const mat = useRef<MeshStandardMaterial>(null);
  const glow = kind === 'lung' ? 0.3 : 0.16;
  useFrame(() => {
    if (mat.current) mat.current.emissiveIntensity = glow + 0.3 * pulse(runtime.phase);
  });
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial ref={mat} side={BackSide} map={texture} bumpMap={texture} bumpScale={kind === 'lung' ? 4 : 2.6} emissiveMap={texture} emissive={ZONE_LOOK[kind].emissive} emissiveIntensity={glow} roughness={kind === 'lung' ? 0.5 : 0.62} metalness={0} />
    </mesh>
  );
}

function TubeWalls({ tube, perUnit, radial, muscle }: { tube: Tube; perUnit: number; radial: number; muscle?: boolean }) {
  return (
    <>
      {tube.zones.map((z) => {
        const to = Math.min(z.to, tube.length);
        return <TubeZone key={`${tube.id}-${z.from}`} tube={tube} from={z.from} to={to} kind={z.kind} segments={Math.round((to - z.from) * perUnit)} radial={radial} muscle={muscle} />;
      })}
    </>
  );
}

/** One valve: its ring and leaflets that fold open in the blood's direction. */
function ValveMesh({ exit }: { exit: Exit }) {
  const valve = exit.valve!;
  const n = valve.leaflets;
  const r = TUBE_RADIUS * 0.98;
  const leaflets = useMemo(() => {
    return Array.from({ length: n }, (_, k) => {
      const start = (k / n) * Math.PI * 2;
      const len = (Math.PI * 2) / n;
      const mid = start + len / 2;
      const hinge = new Vector3(Math.cos(mid) * r, Math.sin(mid) * r, 0);
      const axis = new Vector3(-Math.sin(mid), Math.cos(mid), 0);
      // a small gap between the leaflets, so the closed valve shows its parts
      const geometry = new CircleGeometry(r, 18, start + len * 0.025, len * 0.95);
      // leaflets are a little cupped: their middle bulges back against the flow
      const pos = geometry.attributes.position as BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const d = Math.hypot(x, y) / r;
        pos.setZ(i, -0.45 * Math.sin(Math.PI * Math.min(1, d)) * (1 - d * 0.3));
      }
      geometry.computeVertexNormals();
      return { hinge, axis, geometry };
    });
  }, [n, r]);
  useEffect(() => () => leaflets.forEach((l) => l.geometry.dispose()), [leaflets]);
  const groups = useRef<(Group | null)[]>([]);
  const q = useMemo(() => new Quaternion(), []);
  useFrame(() => {
    const open = valveOpen(valve.type, runtime.phase);
    leaflets.forEach((l, k) => {
      const g = groups.current[k];
      if (!g) return;
      q.setFromAxisAngle(l.axis, open * 1.35);
      g.quaternion.copy(q);
    });
  });
  return (
    <group position={exit.point} quaternion={facing(exit.dir)}>
      <mesh>
        <torusGeometry args={[TUBE_RADIUS, 0.32, 12, 56]} />
        <meshStandardMaterial color="#e7b9a6" roughness={0.55} emissive="#5a2418" emissiveIntensity={0.5} />
      </mesh>
      {leaflets.map((l, k) => (
        <group
          key={k}
          position={l.hinge}
          ref={(g) => {
            groups.current[k] = g;
          }}
        >
          <mesh geometry={l.geometry} position={[-l.hinge.x, -l.hinge.y, 0]}>
            <meshStandardMaterial color="#f4d2c8" roughness={0.45} side={DoubleSide} transparent opacity={0.92} emissive="#6a3a34" emissiveIntensity={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** A wrong way: a closed patch of wall with a ring around it. */
function ClosedPatch({ exit }: { exit: Exit }) {
  return (
    <group position={exit.point.clone().addScaledVector(exit.dir, -0.18)} quaternion={facing(exit.dir)}>
      <mesh>
        <circleGeometry args={[exit.radius, 40]} />
        <meshStandardMaterial color="#6e2030" roughness={0.7} emissive="#3a0a14" emissiveIntensity={0.5} side={DoubleSide} />
      </mesh>
      <mesh>
        <torusGeometry args={[exit.radius, 0.2, 10, 48]} />
        <meshStandardMaterial color="#b8707a" roughness={0.6} emissive="#3a1018" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

function signTexture(text: string): { texture: CanvasTexture; aspect: number } {
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d')!;
  const font = '600 64px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 72;
  const h = 104;
  canvas.width = w;
  canvas.height = h;
  g.font = font;
  g.fillStyle = 'rgba(12, 30, 34, 0.82)';
  g.beginPath();
  g.roundRect(4, 4, w - 8, h - 8, 26);
  g.fill();
  g.strokeStyle = 'rgba(150, 240, 232, 0.9)';
  g.lineWidth = 5;
  g.stroke();
  g.fillStyle = '#ffffff';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.fillText(text, w / 2, h / 2 + 3);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return { texture, aspect: w / h };
}

/** The signpost in front of an exit (always readable, never hidden by the wall). */
function Sign({ exit, room }: { exit: Exit; room: Room }) {
  const { texture, aspect } = useMemo(() => signTexture(exit.label), [exit.label]);
  useEffect(() => () => texture.dispose(), [texture]);
  const h = 1.05;
  const at = exit.point.clone().addScaledVector(exit.dir, -2).addScaledVector(room.up, exit.radius + 1.1);
  const sprite = useRef<Sprite>(null);
  // only the signs of the room Menti is in (or swims into) are shown: they are drawn over everything
  useFrame(() => {
    if (sprite.current) sprite.current.visible = runtime.heartRoom === room.id;
  });
  return (
    <sprite ref={sprite} position={at} scale={[h * aspect, h, 1]} renderOrder={20} visible={false}>
      <spriteMaterial map={texture} transparent depthWrite={false} depthTest={false} fog={false} toneMapped={false} />
    </sprite>
  );
}

/** `signs` = false in Tam Tur (Oyun Aşaması 8): the student finds the way without signposts. */
export function HeartWalls({ heart, perUnit, radial, muscle = false, signs = true }: { heart: HeartData; perUnit: number; radial: number; muscle?: boolean; signs?: boolean }) {
  return (
    <>
      {heart.pieces.map((p) =>
        p.kind === 'room' ? (
          <group key={p.id}>
            <RoomWall room={p} segmentsScale={perUnit} />
            {p.exits.map((e) => (e.correct ? <ValveMesh key={e.id} exit={e} /> : <ClosedPatch key={e.id} exit={e} />))}
            {signs &&
              p.exits.map((e) => (
                <Sign key={`sign-${e.id}`} exit={e} room={p} />
              ))}
          </group>
        ) : (
          <TubeWalls key={p.id} tube={p} perUnit={perUnit} radial={radial} muscle={muscle} />
        ),
      )}
    </>
  );
}

const BEHIND = 16;
const AHEAD = 60;
const SPAN = BEHIND + AHEAD;
const POOR = new Color('#3a0a1c');
const RICH = new Color('#c0161f');

/** Seconds a just loaded red blood cell shines (Oyun Aşaması 6). */
const LOADED_FLASH = 0.9;

const CELL = { color: '#ffffff', roughness: 0.5, metalness: 0, emissive: '#2a0205', emissiveIntensity: 0.6 };

/**
 * Red blood cells along the blood's way (only near Menti, like in the vessel). Their colour shows the
 * oxygen: dark red on the right side of the heart, bright red after the lungs (and back after the body).
 * Oyun Aşaması 6: every load ("Yükle" next to an air sac) puts a red blood cell just in front of Menti,
 * between Menti and the air sac; it turns bright red at once and shines for a moment.
 * Oyun Aşaması 7: in the muscle (the step's place is 'body') the same cell gives its oxygen away and turns dark red.
 * Oyun Aşaması 8: `spotAngles` per place (Tam Tur has both the air sacs and the muscle fibres).
 * After Oyun Aşaması 6 (teacher's feedback): cells close to the camera are see-through (cell-fade.ts).
 */
export function HeartCells({ line, count, spotAngles }: { line: FlowLine; count: number; spotAngles?: Partial<Record<GasPlace, number[]>> }) {
  const geometry = useMemo(redCellGeometry, []);
  const camera = useThree((s) => s.camera);
  const cells = useMemo(() => {
    const rand = seeded(91);
    return Array.from({ length: count }, () => ({
      g: runtime.flowG - BEHIND + rand() * SPAN,
      angle: rand() * Math.PI * 2,
      rf: Math.sqrt(rand()),
      drift: (rand() - 0.5) * 0.3,
      flow: 0.75 + rand() * 0.25,
      axis: new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
      spin: 0.4 + rand() * 1.4,
      turn: rand() * Math.PI * 2,
      light: rand(),
      loaded: -1,
      /** the cell gave its oxygen (muscle) instead of taking it (lungs) */
      gave: false,
    }));
  }, [count]);
  const loads = useRef(runtime.breath.loads);
  const colours = useMemo(() => new Float32Array(count * 3), [count]);
  const seeColours = useMemo(() => new Float32Array(count * 3), [count]);
  const mesh = useRef<InstancedMesh>(null);
  const see = useRef<InstancedMesh>(null);
  const look = useMemo(() => new Vector3(), []);
  const split = useMemo(() => new FadeSplit(count), [count]);
  const seeGeometry = useMemo(() => fadeGeometry(geometry, count), [geometry, count]);
  const seeMaterial = useMemo(() => fadeMaterial(CELL), []);
  const tmp = useMemo(() => ({ p: new Vector3(), m: new Vector3(), q: new Quaternion(), mat: new Matrix4(), one: new Vector3(1, 1, 1), c: new Color(), d: new Vector3(), mid: new Vector3() }), []);
  useFrame((_, delta) => {
    const im = mesh.current;
    if (!im) return;
    const dt = runtime.paused ? 0 : Math.min(delta, 0.05);
    const v = flowSpeed(runtime.phase);
    tmp.m.set(runtime.menti.x, runtime.menti.y, runtime.menti.z);
    if (runtime.breath.loads !== loads.current) {
      loads.current = runtime.breath.loads;
      // the loaded cell: the one closest to just in front of Menti, moved next to the air sac's side
      let pick = -1;
      let bestD = Infinity;
      for (let i = 0; i < cells.length; i++) {
        if (cells[i].loaded >= 0) continue;
        const d = Math.abs(cells[i].g - runtime.flowG - 1.5);
        if (d < bestD) {
          bestD = d;
          pick = i;
        }
      }
      if (pick >= 0) {
        const c = cells[pick];
        c.g = runtime.flowG + 1.2;
        const near = runtime.breath.near;
        const alveolusAngles = spotAngles?.[runtime.breath.place];
        if (alveolusAngles && near >= 0 && near < alveolusAngles.length) c.angle = alveolusAngles[near];
        c.gave = runtime.breath.place === 'body';
        c.rf = 0.5;
        c.drift = 0;
        c.loaded = runtime.time;
      }
    }
    split.begin();
    camera.getWorldDirection(look);
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      const k = flowIndex(line, c.g);
      // slower in the wide rooms
      c.g += v * c.flow * dt * (line.spread[k] > 3.5 ? 0.6 : 1);
      c.angle += c.drift * dt;
      c.turn += c.spin * dt;
      const rel = c.g - runtime.flowG;
      if (rel < -BEHIND || rel > AHEAD) {
        c.g += rel < -BEHIND ? SPAN : -SPAN;
        c.loaded = -1;
      }
      const j = flowIndex(line, c.g) * 3;
      const sp = line.spread[j / 3] * c.rf;
      tmp.p.set(
        line.points[j] + (line.right[j] * Math.cos(c.angle) + line.up[j] * Math.sin(c.angle)) * sp,
        line.points[j + 1] + (line.right[j + 1] * Math.cos(c.angle) + line.up[j + 1] * Math.sin(c.angle)) * sp,
        line.points[j + 2] + (line.right[j + 2] * Math.cos(c.angle) + line.up[j + 2] * Math.sin(c.angle)) * sp,
      );
      // keep away from Menti and the camera
      tmp.mid.lerpVectors(camera.position, tmp.m, 0.5);
      for (const [centre, clear] of [
        [tmp.m, 1.5],
        [tmp.mid, 1.4],
        [camera.position, 1.8],
      ] as [Vector3, number][]) {
        tmp.d.subVectors(tmp.p, centre);
        const d = tmp.d.length();
        if (d < clear) tmp.p.copy(centre).addScaledVector(d > 1e-4 ? tmp.d.divideScalar(d) : tmp.d.set(0, 1, 0), clear);
      }
      tmp.q.setFromAxisAngle(c.axis, c.turn);
      tmp.mat.compose(tmp.p, tmp.q, tmp.one);
      if (c.loaded >= 0 && c.gave) {
        // Oyun Aşaması 7: the cell gives its oxygen to the muscle: bright red turning dark
        const flash = Math.max(0, 1 - (runtime.time - c.loaded) / LOADED_FLASH);
        tmp.c.copy(POOR).lerp(RICH, flash).multiplyScalar(1 + 0.8 * flash);
      } else if (c.loaded >= 0) {
        const flash = Math.max(0, 1 - (runtime.time - c.loaded) / LOADED_FLASH);
        tmp.c.copy(RICH).multiplyScalar(1.25 + 1.6 * flash);
      } else {
        tmp.c.copy(POOR).lerp(RICH, line.oxygen[j / 3]);
        tmp.c.multiplyScalar(0.85 + 0.3 * c.light);
      }
      split.add(im, tmp.mat, tmp.c, depthOf(tmp.p, camera, look));
    }
    split.end(im, see.current);
  });
  return (
    <>
      <instancedMesh ref={mesh} args={[geometry, undefined, count]} frustumCulled={false}>
        <meshStandardMaterial {...CELL} />
        <instancedBufferAttribute attach="instanceColor" args={[colours, 3]} />
      </instancedMesh>
      <instancedMesh ref={see} args={[seeGeometry, seeMaterial, count]} frustumCulled={false} count={0}>
        <instancedBufferAttribute attach="instanceColor" args={[seeColours, 3]} />
      </instancedMesh>
    </>
  );
}
