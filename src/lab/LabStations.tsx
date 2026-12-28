/**
 * Oyun Aşaması 11: the four stations of "Baraj ve Su Kulesi" on the laboratory bench (drawn by LabScene with
 * kind="daily"). A model water tower with three houses, two model dam lakes, hydraulic lifts made of two syringes and a
 * hose, and connected vessels (a glass teapot, a hose water level, a vessel with three arms). While the student chooses
 * a station, the bench shows a small model of each. Bench top = y 0.
 */

import { type RefObject, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, ExtrudeGeometry, type Group, Shape, Vector3 } from 'three';
import {
  CONNECTED_LEVEL,
  HOUSES,
  LAKE_DEPTH,
  liftRise,
  PUSH_CM,
  SMALL_AREA,
  TANK_LEVEL,
  type DailySetup,
  type HouseId,
  type LakeId,
  type StationId,
} from '../game/lab-daily';
import { Label, Sensor, Tag, type Slot } from './LabScene';

const WATER = '#62b6e6';
const GLASS = { color: '#dff6f8', transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false } as const;
const METAL = '#8a96a1';
const TEAL = '#2c6866';

/** 0 → 1 when `on` (eased), back when off. */
function useEase(on: boolean, speed = 0.9) {
  const t = useRef(on ? 1 : 0);
  return (dt: number) => {
    const target = on ? 1 : 0;
    const d = Math.min(dt, 0.05) * speed;
    t.current = target > t.current ? Math.min(target, t.current + d) : Math.max(target, t.current - d * 2);
    const k = t.current;
    return k * k * (3 - 2 * k);
  };
}

function Water({ args, position, rotation }: { args: [number, number, number, number?]; position: [number, number, number]; rotation?: [number, number, number] }) {
  return (
    <mesh position={position} rotation={rotation} renderOrder={1}>
      <cylinderGeometry args={[args[0], args[1], args[2], args[3] ?? 28]} />
      <meshStandardMaterial color={WATER} transparent opacity={0.66} roughness={0.15} depthWrite={false} />
    </mesh>
  );
}

function Tube({ points, r, color = '#cfe9ee', opacity = 0.55 }: { points: [number, number, number][]; r: number; color?: string; opacity?: number }) {
  const curve = useMemo(() => new CatmullRomCurve3(points.map((p) => new Vector3(...p))), [points]);
  return (
    <mesh renderOrder={2}>
      <tubeGeometry args={[curve, 48, r, 10, false]} />
      <meshStandardMaterial color={color} transparent={opacity < 1} opacity={opacity} roughness={0.3} depthWrite={opacity >= 1} />
    </mesh>
  );
}

/* ---------- 1. Water tower: the water's surface 60 cm above the bench, three houses on one pipe ---------- */

/** 1 unit = 25 cm, so the tank's water (60 cm) is 2.4 units up. */
const TS = 0.04;
const HOUSE_X: Record<HouseId, number> = { a: -1.15, c: 0.25, b: 2.75 };
const TOWER_X = -2.7;
const PIPE_Z = 0.45;

function TowerTank({ x = TOWER_X }: { x?: number }) {
  const surface = TANK_LEVEL * TS;
  const bottom = surface - 0.55;
  return (
    <group position={[x, 0, 0]}>
      {[-1, 1].flatMap((i) =>
        [-1, 1].map((j) => (
          <mesh key={`${i}${j}`} position={[i * 0.32, bottom / 2, j * 0.32]} rotation={[j * 0.06, 0, -i * 0.06]}>
            <boxGeometry args={[0.07, bottom, 0.07]} />
            <meshStandardMaterial color="#7e8b93" metalness={0.4} roughness={0.5} />
          </mesh>
        )),
      )}
      {[0.35, 0.95, 1.55].map((y) => (
        <mesh key={y} position={[0, y, 0.34]}>
          <boxGeometry args={[0.7, 0.04, 0.04]} />
          <meshStandardMaterial color="#7e8b93" metalness={0.4} roughness={0.5} />
        </mesh>
      ))}
      {/* the tank (glass, so the water's surface can be seen) */}
      <Water args={[0.5, 0.5, 0.55]} position={[0, bottom + 0.275, 0]} />
      <mesh position={[0, bottom + 0.4, 0]} renderOrder={3}>
        <cylinderGeometry args={[0.53, 0.53, 0.8, 32, 1, true]} />
        <meshPhysicalMaterial {...GLASS} side={2} />
      </mesh>
      <mesh position={[0, bottom + 0.82, 0]}>
        <coneGeometry args={[0.6, 0.3, 32]} />
        <meshStandardMaterial color="#d9e3e6" roughness={0.5} />
      </mesh>
      <mesh position={[0, bottom - 0.02, 0]}>
        <cylinderGeometry args={[0.56, 0.56, 0.06, 32]} />
        <meshStandardMaterial color="#9fb0b6" roughness={0.5} />
      </mesh>
      {/* the pipe down to the bench */}
      <mesh position={[0, bottom / 2, PIPE_Z * 0.6]}>
        <cylinderGeometry args={[0.05, 0.05, bottom, 12]} />
        <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.35} />
      </mesh>
    </group>
  );
}

function House({ id, x, slot }: { id: HouseId; x: number; slot?: Slot }) {
  const h = HOUSES[id];
  const tall = h.tap > 20;
  const height = tall ? 2.0 : 0.75;
  const tapY = h.tap * TS;
  const color = id === 'a' ? '#f2c46d' : id === 'b' ? '#9ad08f' : '#e99a8a';
  const probe = useRef<Group>(null);
  const ease = useEase(!!slot?.placed);
  useFrame((_, dt) => {
    const k = ease(dt);
    if (probe.current) {
      probe.current.scale.setScalar(Math.max(0.001, k));
      probe.current.visible = k > 0.01;
    }
  });
  return (
    <group position={[x, 0, -0.15]}>
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[0.9, height, 0.7]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <mesh position={[0, height + 0.2, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.7, 0.4, 4]} />
        <meshStandardMaterial color="#b4513a" roughness={0.7} />
      </mesh>
      {/* windows */}
      {Array.from({ length: tall ? 4 : 1 }, (_, i) => (
        <mesh key={i} position={[0.22, 0.45 + i * 0.42, 0.352]}>
          <planeGeometry args={[0.22, 0.2]} />
          <meshStandardMaterial color="#cfeaf6" roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[-0.22, 0.2, 0.352]}>
        <planeGeometry args={[0.24, 0.4]} />
        <meshStandardMaterial color="#6b4a33" roughness={0.7} />
      </mesh>
      {/* the riser from the main pipe and the tap */}
      <mesh position={[-0.3, tapY / 2 + 0.04, PIPE_Z + 0.15]}>
        <cylinderGeometry args={[0.035, 0.035, tapY, 10]} />
        <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[-0.3, tapY + 0.04, PIPE_Z + 0.27]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.24, 10]} />
        <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[-0.3, tapY + 0.13, PIPE_Z + 0.25]}>
        <boxGeometry args={[0.12, 0.05, 0.05]} />
        <meshStandardMaterial color="#c54a3a" roughness={0.5} />
      </mesh>
      {/* the probe screwed onto the tap */}
      <group ref={probe} position={[-0.3, tapY + 0.04, PIPE_Z + 0.42]} rotation={[Math.PI / 2, 0, 0]}>
        <Sensor />
      </group>
      <Tag text={h.name} x={0.2} y={tall ? 0.16 : 0.16} z={0.37} />
      {slot?.label && (
        <group position={[-0.3, tapY + 0.45, PIPE_Z + 0.4]}>
          <Label text={slot.label} y={0} />
        </group>
      )}
    </group>
  );
}

function TowerStation({ slots }: { slots: Slot[] }) {
  const at = (id: HouseId) => slots.find((s) => (s.setup as DailySetup).station === 'kule' && (s.setup as { house: HouseId }).house === id);
  return (
    <group position={[0.3, 0, -0.4]}>
      <TowerTank />
      {/* the main pipe along the bench */}
      <mesh position={[(TOWER_X + 3.3) / 2 - 0.15, 0.06, PIPE_Z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.05, 0.05, 3.3 - TOWER_X - 0.3, 12]} />
        <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[TOWER_X, 0.06, PIPE_Z * 0.8]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.05, PIPE_Z * 0.5, 12]} />
        <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.35} />
      </mesh>
      {(Object.keys(HOUSE_X) as HouseId[]).map((id) => (
        <House key={id} id={id} x={HOUSE_X[id]} slot={at(id)} />
      ))}
    </group>
  );
}

/* ---------- 2. Two model dam lakes, 40 cm of water, the dam wall on the right ---------- */

/** 1 unit = 20 cm. */
const DS = 0.05;
const LAKE: Record<LakeId, { x: number; length: number }> = { genis: { x: -3.5, length: 3.0 }, dar: { x: 0.9, length: 0.9 } };
const WALL_H = 46 * DS;

function damShape(): Shape {
  // the water side is upright, the other side slopes: thick at the bottom, thin at the top
  const s = new Shape();
  s.moveTo(0, 0);
  s.lineTo(0, WALL_H);
  s.lineTo(0.22, WALL_H);
  s.lineTo(0.85, 0);
  s.lineTo(0, 0);
  return s;
}

function Dam({ lake, slots, mini = false }: { lake: LakeId; slots: Slot[]; mini?: boolean }) {
  const { x, length } = LAKE[lake];
  const geo = useMemo(() => new ExtrudeGeometry(damShape(), { depth: 1.1, bevelEnabled: false }), []);
  const depth = LAKE_DEPTH * DS;
  const at = (d: number) => slots.find((s) => (s.setup as DailySetup).station === 'baraj' && (s.setup as { lake: LakeId }).lake === lake && (s.setup as { depth: number }).depth === d);
  return (
    <group position={[mini ? 0 : x, 0, -0.2]}>
      {/* the lake's water between two glass walls, the dam on the right */}
      <mesh position={[length / 2, depth / 2, 0]} renderOrder={1}>
        <boxGeometry args={[length, depth, 1.06]} />
        <meshStandardMaterial color={WATER} transparent opacity={0.66} roughness={0.15} depthWrite={false} />
      </mesh>
      <mesh position={[length / 2, WALL_H / 2, 0]} renderOrder={3}>
        <boxGeometry args={[length, WALL_H, 1.1]} />
        <meshPhysicalMaterial {...GLASS} />
      </mesh>
      <mesh position={[0.05, 0.12, 0]}>
        <boxGeometry args={[0.1, 0.24, 1.1]} />
        <meshStandardMaterial color="#7c8b6a" roughness={0.9} />
      </mesh>
      <mesh geometry={geo} position={[length, 0, -0.55]}>
        <meshStandardMaterial color="#b9b6ae" roughness={0.85} />
      </mesh>
      {!mini &&
        [10, 40].map((d) => {
          const s = at(d);
          if (!s) return null;
          const y = Math.max(0.08, depth - d * DS);
          return (
            <group key={d}>
              <group position={[length - 0.06, y, 0.2]} rotation={[0, 0, -Math.PI / 2]}>
                <Sensor />
              </group>
              {s.label && (
                <group position={[length - 0.75, y + 0.05, 0.5]}>
                  <Label text={s.label} y={0} />
                </group>
              )}
            </group>
          );
        })}
      {!mini && (
        <>
          {[10, 20, 30].map((cm) => (
            <mesh key={cm} position={[0.16, depth - cm * DS, 0.556]} renderOrder={4}>
              <planeGeometry args={[0.16, 0.025]} />
              <meshBasicMaterial color="#1d3566" />
            </mesh>
          ))}
          <Tag text={lake === 'genis' ? 'Geniş göl' : 'Dar göl'} x={length / 2} y={WALL_H - 0.15} z={0.57} />
        </>
      )}
    </group>
  );
}

/* ---------- 3. Hydraulic lift: two syringes joined by a hose ---------- */

/** 1 unit = 16,7 cm; the barrels are drawn wider than real so the pistons can be seen. */
const HS = 0.06; // pistons move 1,6 × the true scale, so a 1,2 cm rise can be seen
const BARREL = 1.5;
const radiusOf = (area: number) => 0.15 * Math.sqrt(area / SMALL_AREA);

function Syringe({ r, liquid, piston }: { r: number; liquid: number; piston: RefObject<Group | null> }) {
  // the water fills the barrel from its bottom up to the piston
  const water = useRef<Group>(null);
  useFrame(() => {
    if (!water.current || !piston.current) return;
    const h = Math.max(0.001, piston.current.position.y - 0.12);
    water.current.scale.y = h;
  });
  return (
    <group>
      <mesh position={[0, BARREL / 2 + 0.12, 0]} renderOrder={3}>
        <cylinderGeometry args={[r + 0.02, r + 0.02, BARREL, 32, 1, true]} />
        <meshPhysicalMaterial {...GLASS} opacity={0.28} side={2} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[Math.max(0.06, r * 0.5), r + 0.04, 0.12, 24]} />
        <meshStandardMaterial color="#c9dde2" roughness={0.3} />
      </mesh>
      {[0.32, 0.62, 0.92, 1.22].map((y) => (
        <mesh key={y} position={[-r * 0.7, y, r * 0.75]} rotation={[0, -0.8, 0]} renderOrder={4}>
          <planeGeometry args={[0.08, 0.012]} />
          <meshBasicMaterial color="#1d3566" />
        </mesh>
      ))}
      <group ref={water} position={[0, 0.12, 0]} scale={[1, liquid, 1]}>
        <Water args={[r, r, 1]} position={[0, 0.5, 0]} />
      </group>
      <group ref={piston} position={[0, 0.12 + liquid, 0]}>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[r, r, 0.08, 28]} />
          <meshStandardMaterial color="#3c4a52" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.9, 10]} />
          <meshStandardMaterial color="#e8eef0" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.96, 0]}>
          <cylinderGeometry args={[Math.max(0.14, r * 0.9), Math.max(0.14, r * 0.9), 0.05, 28]} />
          <meshStandardMaterial color="#e8eef0" roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

function LiftObject({ slot }: { slot: Slot }) {
  const s = slot.setup as Extract<DailySetup, { station: 'hidrolik' }>;
  const small = useRef<Group>(null);
  const big = useRef<Group>(null);
  const ease = useEase(slot.placed, 0.7);
  const fill = 0.7;
  const rBig = radiusOf(s.big);
  useFrame((_, dt) => {
    const k = ease(dt);
    if (small.current) small.current.position.y = 0.12 + fill - PUSH_CM * HS * 1.6 * k;
    if (big.current) big.current.position.y = 0.12 + fill + liftRise(s.big) * HS * 1.6 * k;
  });
  return (
    <group position={[slot.x * 0.95 - 0.35, 0, -0.1]} scale={1.25}>
      <group position={[-0.5, 0, 0]}>
        <Syringe r={radiusOf(SMALL_AREA)} liquid={fill} piston={small} />
        {/* the 10 N weight on the small piston */}
        <SmallWeight piston={small} />
      </group>
      <group position={[0.45, 0, 0]}>
        <Syringe r={rBig} liquid={fill} piston={big} />
        <ForceMeter piston={big} label={slot.label} />
      </group>
      {/* the hose under the two syringes, with the pressure probe on it */}
      <Tube points={[[-0.5, 0.05, 0.05], [-0.4, -0.0, 0.35], [0.0, 0.02, 0.45], [0.35, 0.0, 0.35], [0.45, 0.05, 0.05]]} r={0.045} color={WATER} opacity={0.85} />
      <mesh position={[0, 0.02, 0.45]}>
        <boxGeometry args={[0.16, 0.12, 0.14]} />
        <meshStandardMaterial color={TEAL} roughness={0.45} />
      </mesh>
      {slot.placed && slot.label && (
        <group position={[0, 0.12, 0.75]}>
          <Label text="50.000 Pa" y={0} />
        </group>
      )}
      <Tag text={`${s.big} cm²`} x={0.45} y={1.45} z={rBig + 0.05} />
    </group>
  );
}

function SmallWeight({ piston }: { piston: RefObject<Group | null> }) {
  const g = useRef<Group>(null);
  useFrame(() => {
    if (g.current && piston.current) g.current.position.y = piston.current.position.y + 0.98;
  });
  return (
    <group ref={g}>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.2, 28]} />
        <meshStandardMaterial color="#59646e" metalness={0.65} roughness={0.38} />
      </mesh>
      <Tag text="10 N" x={0} y={0.1} z={0.21} />
    </group>
  );
}

function ForceMeter({ piston, label }: { piston: RefObject<Group | null>; label?: string }) {
  const g = useRef<Group>(null);
  useFrame(() => {
    if (g.current && piston.current) g.current.position.y = piston.current.position.y + 0.99;
  });
  return (
    <group ref={g}>
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[0.36, 0.3, 0.2]} />
        <meshStandardMaterial color="#e08a2c" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.18, 0.101]}>
        <planeGeometry args={[0.26, 0.14]} />
        <meshStandardMaterial color={label ? '#bff0d8' : '#1f3a3c'} emissive={label ? '#6fd6a6' : '#000000'} emissiveIntensity={label ? 0.4 : 0} />
      </mesh>
      {label && <Label text={label} y={0.55} />}
    </group>
  );
}

/* ---------- 4. Connected vessels: the water stands 15 cm high in every arm ---------- */

/** 1 unit = 16,7 cm. */
const CS = 0.06;
const LEVEL = CONNECTED_LEVEL * CS;

function Ruler({ x, z, h = 1.4 }: { x: number; z: number; h?: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[0.1, h, 0.02]} />
        <meshStandardMaterial color="#f4e7b5" roughness={0.6} />
      </mesh>
      {Array.from({ length: Math.floor(h / (5 * CS)) + 1 }, (_, i) => (
        <mesh key={i} position={[-0.02, i * 5 * CS, 0.012]}>
          <planeGeometry args={[i % 2 === 0 ? 0.07 : 0.04, 0.012]} />
          <meshBasicMaterial color="#3a3a3a" />
        </mesh>
      ))}
    </group>
  );
}

function ConnectedObject({ slot, mini = false }: { slot: Slot; mini?: boolean }) {
  const s = slot.setup as Extract<DailySetup, { station: 'bilesik' }>;
  const ease = useEase(slot.placed || mini, 0.7);
  const fill = useRef(mini ? 1 : 0);
  useFrame((_, dt) => {
    fill.current = ease(dt);
  });
  return (
    <group position={[mini ? 0 : slot.x * 0.95 - 0.35, 0, -0.2]}>
      <FillArms set={s.set} fill={fill} />
      {!mini && <Ruler x={s.set === 'terazi' ? 0 : -0.85} z={0.4} />}
      {slot.label && <Label text={slot.label} y={1.75} />}
    </group>
  );
}

/** The vessels themselves and their water (re-drawn as the water rises). */
function FillArms({ set, fill }: { set: Extract<DailySetup, { station: 'bilesik' }>['set']; fill: RefObject<number> }) {
  const arms = useRef<Group>(null);
  useFrame(() => {
    const k = fill.current ?? 0;
    arms.current?.children.forEach((c) => {
      const d = c.userData as { base?: number; tilt?: number };
      if (d.base === undefined) return;
      const h = Math.max(0.001, LEVEL * k - d.base);
      const len = h / Math.cos(d.tilt ?? 0);
      c.scale.y = len;
    });
  });
  const glassArm = (key: string, x: number, r: number, h: number, tilt = 0, z = 0) => (
    <group key={key} position={[x, 0.12, z]} rotation={[0, 0, -tilt]}>
      <mesh position={[0, h / 2, 0]} renderOrder={3}>
        <cylinderGeometry args={[r, r, h, 28, 1, true]} />
        <meshPhysicalMaterial {...GLASS} opacity={0.28} side={2} />
      </mesh>
    </group>
  );
  const waterArm = (key: string, x: number, r: number, tilt = 0, z = 0) => (
    <group key={key} position={[x, 0.12, z]} rotation={[0, 0, -tilt]} userData={{ base: 0.12, tilt }}>
      <mesh position={[0, 0.5, 0]} renderOrder={1}>
        <cylinderGeometry args={[r - 0.012, r - 0.012, 1, 24]} />
        <meshStandardMaterial color={WATER} transparent opacity={0.7} roughness={0.15} depthWrite={false} />
      </mesh>
    </group>
  );
  if (set === 'caydanlik')
    return (
      <group>
        <group ref={arms}>{[waterArm('body', 0, 0.45), waterArm('spout', 0.78, 0.07, 0.55)]}</group>
        {glassArm('body', 0, 0.45, 1.25)}
        {glassArm('spout', 0.78, 0.07, 1.36, 0.55)}
        {/* the spout joins the body near the bottom */}
        <mesh position={[0.6, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 0.36, 16]} />
          <meshStandardMaterial color={WATER} transparent opacity={0.7} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.48, 0.48, 0.12, 32]} />
          <meshStandardMaterial color="#c9dde2" roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.4, 0]}>
          <cylinderGeometry args={[0.32, 0.47, 0.1, 32]} />
          <meshStandardMaterial color="#c9dde2" roughness={0.3} />
        </mesh>
        <mesh position={[-0.55, 0.85, 0]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.3, 0.04, 10, 24, Math.PI]} />
          <meshStandardMaterial color="#3c4a52" roughness={0.5} />
        </mesh>
      </group>
    );
  if (set === 'terazi')
    return (
      <group>
        <group ref={arms}>{[waterArm('l', -0.75, 0.08), waterArm('r', 0.75, 0.08)]}</group>
        {glassArm('l', -0.75, 0.08, 1.4)}
        {glassArm('r', 0.75, 0.08, 1.4)}
        {[-0.75, 0.75].map((x) => (
          <mesh key={x} position={[x, 0.06, 0]}>
            <boxGeometry args={[0.3, 0.12, 0.3]} />
            <meshStandardMaterial color="#9aa7ad" roughness={0.5} />
          </mesh>
        ))}
        <Tube points={[[-0.75, 0.12, 0], [-0.7, 0.04, 0.4], [-0.2, 0.04, 0.6], [0.3, 0.04, 0.3], [0.1, 0.04, -0.1], [0.6, 0.04, 0.35], [0.75, 0.12, 0]]} r={0.05} color={WATER} opacity={0.8} />
      </group>
    );
  return (
    <group>
      <group ref={arms}>{[waterArm('w', -0.45, 0.3), waterArm('t', 0.25, 0.06), waterArm('s', 0.7, 0.1, 0.5)]}</group>
      {glassArm('w', -0.45, 0.3, 1.3)}
      {glassArm('t', 0.25, 0.06, 1.3)}
      {glassArm('s', 0.7, 0.1, 1.4, 0.5)}
      <mesh position={[0.1, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, 1.2, 16]} />
        <meshStandardMaterial color={WATER} transparent opacity={0.75} depthWrite={false} />
      </mesh>
      <mesh position={[0.1, 0.03, 0]}>
        <boxGeometry args={[1.5, 0.06, 0.4]} />
        <meshStandardMaterial color="#9aa7ad" roughness={0.5} />
      </mesh>
    </group>
  );
}

/* ---------- choosing a station: a small model of each ---------- */

const MINI: Record<StationId, number> = { kule: -3.5, baraj: -1.3, hidrolik: 0.55, bilesik: 2.25 };

function Overview() {
  const mini = (station: StationId): Slot =>
    station === 'hidrolik'
      ? { key: 'm-h', setup: { station: 'hidrolik', big: 10 }, x: 0, placed: false }
      : { key: 'm-b', setup: { station: 'bilesik', set: 'caydanlik' }, x: 0, placed: true };
  return (
    <group position={[0.3, 0, -0.3]}>
      <group position={[MINI.kule, 0, 0]} scale={0.75}>
        <TowerTank x={0} />
        <House id="a" x={1.0} />
      </group>
      <group position={[MINI.baraj - 0.55, 0, 0]} scale={0.7}>
        <Dam lake="dar" slots={[]} mini />
      </group>
      <group position={[MINI.hidrolik + 0.3, 0, 0]} scale={0.8}>
        <LiftObject slot={mini('hidrolik')} />
      </group>
      <group position={[MINI.bilesik - 0.1, 0, 0]} scale={0.85}>
        <ConnectedObject slot={mini('bilesik')} mini />
      </group>
      {(Object.keys(MINI) as StationId[]).map((id, i) => (
        <Tag key={id} text={`${i + 1}`} x={MINI[id]} y={0.12} z={0.9} />
      ))}
    </group>
  );
}

export function Stations({ station, slots }: { station: StationId | null; slots: Slot[] }) {
  if (station === null) return <Overview />;
  if (station === 'kule') return <TowerStation slots={slots} />;
  if (station === 'baraj')
    return (
      <group>
        <Dam lake="genis" slots={slots} />
        <Dam lake="dar" slots={slots} />
      </group>
    );
  if (station === 'hidrolik') return <>{slots.map((s) => <LiftObject key={s.key} slot={s} />)}</>;
  return <>{slots.map((s) => <ConnectedObject key={s.key} slot={s} />)}</>;
}

