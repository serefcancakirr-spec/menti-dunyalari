/**
 * Red blood cells (biconcave discs, the real shape), a few white blood cells rolling near the wall
 * (in real vessels they move along the wall), and tiny specks in the plasma. Only the cells near the
 * capsule exist: a cell that falls far behind comes back far ahead, so a few hundred cells look like many.
 * Oyun Aşaması 4: platelets (small cell fragments), and the cell type the mission wants is marked: the
 * nearest one ahead becomes the target (it stays the target until it falls behind), see mission.ts.
 * After Oyun Aşaması 6 (teacher's feedback): cells close to the camera are see-through (cell-fade.ts).
 */

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending,
  BufferAttribute,
  CanvasTexture,
  BufferGeometry,
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Points,
  Quaternion,
  Vector2,
  Vector3,
  type MeshStandardMaterialParameters,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { flowSpeed } from '../game/flow';
import { seeded } from '../game/random';
import { runtime } from '../game/runtime';
import { makeFrame, pointAt, VESSEL_RADIUS, type Vessel } from '../game/vessel';
import { keepFromCamera, pushAside } from '../game/avoid';
import type { Look } from '../game/looks';
import { targetDistance, type TargetKind } from '../game/mission';
import { depthOf, FadeSplit, fadeGeometry, fadeMaterial } from './cell-fade';

const BEHIND = 14;
const AHEAD = 70;
const SPAN = BEHIND + AHEAD;
/** Points between the camera (0) and the capsule (1) that are kept clear. */
const SIGHT = [0.35, 0.68];
/** The cell the mission marks (ringed) never fades below this, so it stays easy to see. */
const TARGET_LEAST = 0.6;

/** Biconcave disc profile (Evans–Fung shape), turned around its axis. */
export function redCellGeometry(): LatheGeometry {
  const R = 0.46;
  const half = (x: number) => 0.5 * 0.62 * Math.sqrt(Math.max(0, 1 - x * x)) * (0.207 + 2.003 * x * x - 1.123 * x ** 4);
  const n = 12;
  const pts: Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const x = i / n;
    pts.push(new Vector2(x * R, Math.max(0.035, half(x) * R * 2.4)));
  }
  for (let i = n; i >= 0; i--) {
    const x = i / n;
    pts.push(new Vector2(x * R, -Math.max(0.035, half(x) * R * 2.4)));
  }
  return new LatheGeometry(pts, 22);
}

/** A platelet: a small, flat, uneven fragment. */
function plateletGeometry(): BufferGeometry {
  // corners shared by several faces are joined first, so the shape bends without cracks
  const raw = new IcosahedronGeometry(0.2, 2);
  raw.deleteAttribute('uv');
  raw.deleteAttribute('normal');
  const g = mergeVertices(raw);
  const pos = g.attributes.position as BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = 0.88 + 0.14 * Math.sin(17 * x + 11 * z) * Math.cos(13 * z - 7 * x);
    pos.setXYZ(i, x * k, y * 0.42 * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}

function whiteCellGeometry(): IcosahedronGeometry {
  const g = new IcosahedronGeometry(0.72, 3);
  const pos = g.attributes.position as BufferAttribute;
  const rand = seeded(7);
  const v = new Vector3();
  const bumps = Array.from({ length: 26 }, () => new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize());
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const dir = v.clone().normalize();
    let k = 1;
    for (const b of bumps) k += 0.07 * Math.max(0, dir.dot(b) - 0.82) * 6;
    v.multiplyScalar(k);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

interface Cell {
  s: number;
  angle: number;
  radius: number;
  drift: number;
  flow: number;
  axis: Vector3;
  spin: number;
  turn: number;
}

function makeCells(count: number, seed: number, near: (r: () => number) => number, flow: [number, number]): Cell[] {
  const rand = seeded(seed);
  return Array.from({ length: count }, () => ({
    s: runtime.distance - BEHIND + rand() * SPAN,
    angle: rand() * Math.PI * 2,
    radius: near(rand),
    drift: (rand() - 0.5) * 0.25,
    flow: flow[0] + rand() * (flow[1] - flow[0]),
    axis: new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
    spin: 0.4 + rand() * 1.6,
    turn: rand() * Math.PI * 2,
  }));
}

function useCellMotion(vessel: Vessel, cells: Cell[], mesh: React.RefObject<InstancedMesh | null>, see: React.RefObject<InstancedMesh | null>, kind: TargetKind, colours: Float32Array | null = null) {
  const camera = useThree((s) => s.camera);
  const look = useMemo(() => new Vector3(), []);
  const split = useMemo(() => new FadeSplit(cells.length), [cells]);
  const colour = useMemo(() => new Color(), []);
  const frame = useMemo(makeFrame, []);
  const pos = useMemo(() => new Vector3(), []);
  const keep = useMemo(() => ({ pos: new Vector3(), best: new Vector3(), along: 0, dx: 0, dy: 0, d: 0, flow: 1, bAlong: 0, bdx: 0, bdy: 0, bd: 0, bFlow: 1 }), []);
  const q = useMemo(() => new Quaternion(), []);
  const m = useMemo(() => new Matrix4(), []);
  const one = useMemo(() => new Vector3(1, 1, 1), []);
  useFrame((_, delta) => {
    const im = mesh.current;
    if (!im) return;
    const dt = runtime.paused ? 0 : Math.min(delta, 0.05);
    const v = flowSpeed(runtime.phase);
    const t = runtime.target;
    const wanted = runtime.want === kind;
    const current = wanted && t.kind === kind ? t.index : -1;
    let currentOk = false;
    let best = -1;
    split.begin();
    camera.getWorldDirection(look);
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      c.s += v * c.flow * dt;
      c.angle += c.drift * dt;
      c.turn += c.spin * dt;
      const rel = c.s - runtime.distance;
      if (rel < -BEHIND) c.s += SPAN;
      else if (rel > AHEAD) c.s -= SPAN;
      const rel2 = c.s - runtime.distance;
      const near = pushAside(Math.cos(c.angle) * c.radius, Math.sin(c.angle) * c.radius, rel2, runtime.offsetX, runtime.offsetY);
      // keep the camera and its view of Menti clear: the camera itself and two points on the way to the capsule
      let side = keepFromCamera(near.x, near.y, rel2 - runtime.camAlong, runtime.camX, runtime.camY);
      for (const k of SIGHT) {
        side = keepFromCamera(side.x, side.y, rel2 - runtime.camAlong * (1 - k), runtime.camX + (runtime.offsetX - runtime.camX) * k, runtime.camY + (runtime.offsetY - runtime.camY) * k);
      }
      pointAt(vessel, c.s, side.x, side.y, frame, pos);
      if (wanted) {
        const dx = side.x - runtime.offsetX;
        const dy = side.y - runtime.offsetY;
        const d = targetDistance(rel2, dx, dy);
        if (d !== null) {
          if (i === current) {
            currentOk = true;
            keep.pos.copy(pos);
            Object.assign(keep, { along: rel2, dx, dy, d, flow: c.flow });
          }
          if (best < 0 || d < keep.bd) {
            best = i;
            keep.best.copy(pos);
            Object.assign(keep, { bAlong: rel2, bdx: dx, bdy: dy, bd: d, bFlow: c.flow });
          }
        }
      }
      q.setFromAxisAngle(c.axis, c.turn);
      m.compose(pos, q, one);
      split.add(im, m, colours ? colour.fromArray(colours, i * 3) : null, depthOf(pos, camera, look), i === current ? TARGET_LEAST : 0);
    }
    split.end(im, see.current);
    if (!wanted) {
      if (t.kind === kind) Object.assign(t, { active: false, kind: null, index: -1 });
      return;
    }
    if (currentOk) {
      Object.assign(t, { active: true, kind, index: current, x: keep.pos.x, y: keep.pos.y, z: keep.pos.z, along: keep.along, dx: keep.dx, dy: keep.dy, dist: keep.d, flow: keep.flow });
    } else if (best >= 0) {
      Object.assign(t, { active: true, kind, index: best, x: keep.best.x, y: keep.best.y, z: keep.best.z, along: keep.bAlong, dx: keep.bdx, dy: keep.bdy, dist: keep.bd, flow: keep.bFlow });
    } else {
      Object.assign(t, { active: false, kind, index: -1 });
    }
  });
}

export function RedCells({ vessel, count, look }: { vessel: Vessel; count: number; look: Look }) {
  const geometry = useMemo(redCellGeometry, []);
  const cells = useMemo(() => makeCells(count, 11, (r) => VESSEL_RADIUS * 0.86 * Math.sqrt(r()), [0.78, 1.0]), [count]);
  const mesh = useRef<InstancedMesh>(null);
  const see = useRef<InstancedMesh>(null);
  const colours = useMemo(() => {
    const rand = seeded(3);
    const c = new Color();
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const [lo, hi] = look.redCells.lightness;
      c.setHSL(0.985 + rand() * 0.02, 0.8, lo + rand() * (hi - lo));
      c.toArray(arr, i * 3);
    }
    return arr;
  }, [count, look]);
  // the meshes' own colour lists (the cells are sorted into them again every frame)
  const solidColours = useMemo(() => colours.slice(), [colours]);
  const seeColours = useMemo(() => colours.slice(), [colours]);
  const params = { color: '#ffffff', roughness: look.redCells.roughness, metalness: 0, emissive: '#2a0205', emissiveIntensity: look.redCells.glow };
  const seeGeometry = useMemo(() => fadeGeometry(geometry, count), [geometry, count]);
  const seeMaterial = useMemo(() => fadeMaterial(params), [look]);
  useCellMotion(vessel, cells, mesh, see, 'red', colours);
  return (
    <>
      <instancedMesh ref={mesh} args={[geometry, undefined, count]} frustumCulled={false}>
        <meshStandardMaterial {...params} />
        <instancedBufferAttribute attach="instanceColor" args={[solidColours, 3]} />
      </instancedMesh>
      <instancedMesh ref={see} args={[seeGeometry, seeMaterial, count]} frustumCulled={false} count={0}>
        <instancedBufferAttribute attach="instanceColor" args={[seeColours, 3]} />
      </instancedMesh>
    </>
  );
}

/** One cell kind without its own colours: the solid cells and the see-through ones near the camera. */
function PlainCells({ vessel, cells, geometry, params, kind }: { vessel: Vessel; cells: Cell[]; geometry: BufferGeometry; params: MeshStandardMaterialParameters; kind: TargetKind }) {
  const mesh = useRef<InstancedMesh>(null);
  const see = useRef<InstancedMesh>(null);
  const count = cells.length;
  const seeGeometry = useMemo(() => fadeGeometry(geometry, count), [geometry, count]);
  const seeMaterial = useMemo(() => fadeMaterial(params), []);
  useCellMotion(vessel, cells, mesh, see, kind);
  return (
    <>
      <instancedMesh ref={mesh} args={[geometry, undefined, count]} frustumCulled={false}>
        <meshStandardMaterial {...params} />
      </instancedMesh>
      <instancedMesh ref={see} args={[seeGeometry, seeMaterial, count]} frustumCulled={false} count={0} />
    </>
  );
}

const WHITE = { color: '#efe3cf', roughness: 0.75, emissive: '#4a3a2a', emissiveIntensity: 0.35 };
const PLATELET = { color: '#f2d7a6', roughness: 0.6, emissive: '#5a3a14', emissiveIntensity: 0.5 };

export function WhiteCells({ vessel, count }: { vessel: Vessel; count: number }) {
  const geometry = useMemo(whiteCellGeometry, []);
  const cells = useMemo(() => makeCells(count, 29, (r) => VESSEL_RADIUS * (0.72 + 0.08 * r()), [0.45, 0.6]), [count]);
  return <PlainCells vessel={vessel} cells={cells} geometry={geometry} params={WHITE} kind="white" />;
}

export function Platelets({ vessel, count }: { vessel: Vessel; count: number }) {
  const geometry = useMemo(plateletGeometry, []);
  const cells = useMemo(() => makeCells(count, 53, (r) => VESSEL_RADIUS * 0.8 * Math.sqrt(r()), [0.8, 1.0]), [count]);
  return <PlainCells vessel={vessel} cells={cells} geometry={geometry} params={PLATELET} kind="platelet" />;
}

/** A soft round dot (so the specks are not little squares). */
function dotTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

export function Specks({ vessel, count }: { vessel: Vessel; count: number }) {
  const data = useMemo(() => {
    const rand = seeded(41);
    return Array.from({ length: count }, () => ({
      s: runtime.distance - BEHIND + rand() * SPAN,
      x: (rand() * 2 - 1) * VESSEL_RADIUS * 0.9,
      y: (rand() * 2 - 1) * VESSEL_RADIUS * 0.9,
      flow: 0.85 + rand() * 0.3,
    }));
  }, [count]);
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
    return g;
  }, [count]);
  const points = useRef<Points>(null);
  const dot = useMemo(dotTexture, []);
  const frame = useMemo(makeFrame, []);
  const pos = useMemo(() => new Vector3(), []);
  useFrame((_, delta) => {
    const dt = runtime.paused ? 0 : Math.min(delta, 0.05);
    const v = flowSpeed(runtime.phase);
    const attr = geometry.attributes.position as BufferAttribute;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      d.s += v * d.flow * dt;
      const rel = d.s - runtime.distance;
      if (rel < -BEHIND) d.s += SPAN;
      else if (rel > AHEAD) d.s -= SPAN;
      pointAt(vessel, d.s, d.x, d.y, frame, pos);
      attr.setXYZ(i, pos.x, pos.y, pos.z);
    }
    attr.needsUpdate = true;
  });
  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <pointsMaterial map={dot} size={0.12} sizeAttenuation color="#ffb59e" transparent opacity={0.75} depthWrite={false} blending={AdditiveBlending} />
    </points>
  );
}
