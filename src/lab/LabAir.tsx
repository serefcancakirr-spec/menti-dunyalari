/**
 * Oyun Aşaması 12: the bench of "Açık Hava Basıncı" (drawn by LabScene with kind="air"). 1) Torricelli's experiment:
 * glass tubes full of mercury turned upside down in a mercury dish (upright, tilted, thick); 2) a model mountain with
 * small mercury barometers on its ledges, from the seaside to the top of Ağrı Dağı; 3) a water column and an air column
 * side by side (dots = how dense it is), the measured step marked; 4) two closed rooms joined by a pipe with a paddle
 * wheel and a barometer on each. Bench top = y 0.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, EdgesGeometry, ExtrudeGeometry, type Group, type Mesh, type MeshStandardMaterial, Shape } from 'three';
import {
  isaPressure,
  MERCURY_CM,
  mercuryAt,
  PLACES,
  TUBE_CM,
  TUBES,
  type AirKind,
  type AirSetup,
  type PlaceId,
  type TubeId,
} from '../game/lab-air';
import { Label, Tag, type Slot } from './LabScene';

const MERCURY = { color: '#a9b4be', metalness: 0.6, roughness: 0.22, emissive: '#36424d', emissiveIntensity: 0.3 } as const;
const GLASS = { color: '#e3f6f8', transparent: true, opacity: 0.24, roughness: 0.05, depthWrite: false } as const;
const AIR_BLUE = '#3f8fd0';
const MARK = '#d9534f';

type Of<K extends AirKind> = Extract<AirSetup, { kind: K }>;
const isKind =
  <K extends AirKind>(k: K) =>
  (s: Slot): s is Slot & { setup: Of<K> } =>
    'kind' in s.setup && s.setup.kind === k;

/** 0 → 1 when `on` (eased), back when off. */
function useEase(on: boolean, speed = 0.8) {
  const t = useRef(on ? 1 : 0);
  return (dt: number) => {
    const target = on ? 1 : 0;
    const d = Math.min(dt, 0.05) * speed;
    t.current = target > t.current ? Math.min(target, t.current + d) : Math.max(target, t.current - d * 2);
    const k = t.current;
    return k * k * (3 - 2 * k);
  };
}

function Arrow({ x, y, z, len = 0.32, color = AIR_BLUE }: { x: number; y: number; z: number; len?: number; color?: string }) {
  // points down, its tip at y
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.07 + len / 2, 0]}>
        <cylinderGeometry args={[0.022, 0.022, len, 8]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.06, 0.13, 12]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
    </group>
  );
}

/* ---------- 1. Torricelli: 1 unit = 40 cm, so the 1 m tube is 2.5 units and the column 1,9 ---------- */

const S = 0.025;
const DISH_H = 0.26;

function Dish({ r = 0.5 }: { r?: number }) {
  return (
    <group>
      <mesh position={[0, DISH_H / 2, 0]} renderOrder={3}>
        <cylinderGeometry args={[r, r * 0.9, DISH_H, 36, 1, true]} />
        <meshPhysicalMaterial {...GLASS} side={2} />
      </mesh>
      <mesh position={[0, 0.01, 0]}>
        <cylinderGeometry args={[r * 0.9, r * 0.9, 0.02, 36]} />
        <meshStandardMaterial color="#cfe3e6" roughness={0.4} />
      </mesh>
      <mesh position={[0, DISH_H * 0.4, 0]}>
        <cylinderGeometry args={[r * 0.95, r * 0.9, DISH_H * 0.78, 36]} />
        <meshStandardMaterial {...MERCURY} />
      </mesh>
    </group>
  );
}

function TorricelliTube({ slot }: { slot: Slot & { setup: Of<'torricelli'> } }) {
  const t = TUBES[slot.setup.tube as TubeId];
  const r = 0.07 * t.radius;
  const tilt = (t.tilt * Math.PI) / 180;
  const full = TUBE_CM * S;
  const along = (MERCURY_CM / Math.cos(tilt)) * S;
  const surface = DISH_H * 0.79;
  const lift = useRef<Group>(null);
  const merc = useRef<Mesh>(null);
  const line = useRef<Group>(null);
  const ease = useEase(slot.placed);
  useFrame((_, dt) => {
    const k = ease(dt);
    if (lift.current) lift.current.position.y = surface - 0.12 + (1 - k) * 0.7;
    // full while it is held up, then the mercury runs down until the outside air holds it
    const len = full - 0.04 - (full - 0.04 - (along + 0.12 / Math.cos(tilt))) * k;
    if (merc.current) {
      merc.current.scale.y = len;
      merc.current.position.y = len / 2;
    }
    if (line.current) {
      line.current.visible = k > 0.95;
    }
  });
  return (
    <group position={[slot.x + 0.15, 0, 0]}>
      <Dish r={0.5} />
      <group ref={lift} position={[0, surface, 0]}>
        <group rotation={[0, 0, -tilt]}>
          <mesh position={[0, full / 2, 0]} renderOrder={3}>
            <cylinderGeometry args={[r + 0.02, r + 0.02, full, 20, 1, true]} />
            <meshPhysicalMaterial {...GLASS} opacity={0.35} side={2} />
          </mesh>
          <mesh position={[0, full, 0]}>
            <sphereGeometry args={[r + 0.02, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial {...GLASS} opacity={0.35} />
          </mesh>
          <mesh ref={merc} position={[0, full / 2, 0]}>
            <cylinderGeometry args={[r, r, 1, 20]} />
            <meshStandardMaterial {...MERCURY} />
          </mesh>
        </group>
      </group>
      {/* the upright height: a red line at 76 cm above the dish's surface, and a ruler */}
      <group ref={line} visible={false}>
        <mesh position={[0.25, surface + MERCURY_CM * S, 0.02]}>
          <boxGeometry args={[t.tilt ? 2.0 : 1.2, 0.025, 0.025]} />
          <meshBasicMaterial color={MARK} />
        </mesh>
        <mesh position={[-0.42, surface + (MERCURY_CM * S) / 2, 0.05]}>
          <boxGeometry args={[0.05, MERCURY_CM * S, 0.03]} />
          <meshStandardMaterial color="#e8c36a" roughness={0.6} />
        </mesh>
        {[0, 20, 40, 60, 76].map((cm) => (
          <mesh key={cm} position={[-0.42, surface + cm * S, 0.07]}>
            <boxGeometry args={[0.1, 0.015, 0.01]} />
            <meshBasicMaterial color="#5a3e12" />
          </mesh>
        ))}
        {slot.setup.tube === 'dik' && <Tag text="boşluk" x={0.42} y={surface + (MERCURY_CM + 14) * S} z={0.1} />}
        {[-0.3, 0.3].map((x) => (
          <Arrow key={x} x={x} y={surface + 0.02} z={0.22} />
        ))}
      </group>
      {slot.label && <Label text={slot.label} y={full + 0.42} />}
      {!slot.placed && <Tag text="cıva dolu tüp" x={0.75} y={1.2} z={0.1} />}
    </group>
  );
}

function TorricelliBench({ slots }: { slots: Slot[] }) {
  const tubes = slots.filter(isKind('torricelli'));
  if (tubes.length === 0)
    return <TorricelliTube slot={{ key: 'wait', setup: { kind: 'torricelli', tube: 'dik' }, x: 0, placed: false }} />;
  return (
    <>
      {tubes.map((s) => (
        <TorricelliTube key={s.key} slot={s} />
      ))}
      {tubes.some((s) => s.placed) && <Tag text="açık hava" x={tubes[0].x - 0.55} y={0.55} z={0.4} />}
    </>
  );
}

/* ---------- 2. The mountain: ledges at 0 (seaside), 1.000, 2.000, 3.000 and 5.137 m ---------- */

const MOUNT_H = 2.3;
const LEDGE: Record<PlaceId, number> = { deniz: -2.6, bin: -1.05, iki: -0.35, uc: 0.35, agri: 1.35 };
const ledgeY = (p: PlaceId) => (PLACES[p].height / PLACES.agri.height) * MOUNT_H;
const BS = 0.0105; // a small barometer: 1 m tube = 1,05 units

function mountainShapes(): { rock: Shape; snow: Shape } {
  const y = (p: PlaceId) => ledgeY(p);
  const pts: [number, number][] = [
    [-1.75, 0],
    [-1.35, y('bin')],
    [LEDGE.bin + 0.25, y('bin')],
    [LEDGE.bin + 0.42, y('iki')],
    [LEDGE.iki + 0.25, y('iki')],
    [LEDGE.iki + 0.42, y('uc')],
    [LEDGE.uc + 0.25, y('uc')],
    [LEDGE.agri - 0.3, MOUNT_H],
    [LEDGE.agri + 0.3, MOUNT_H],
    [2.3, 1.35],
    [2.65, 1.5],
    [3.5, 0],
  ];
  const rock = new Shape();
  rock.moveTo(...pts[0]);
  pts.slice(1).forEach((p) => rock.lineTo(...p));
  rock.closePath();
  const snow = new Shape();
  const sy = MOUNT_H - 0.55;
  snow.moveTo(LEDGE.agri - 0.3 - 0.33, sy);
  snow.lineTo(LEDGE.agri - 0.3, MOUNT_H);
  snow.lineTo(LEDGE.agri + 0.3, MOUNT_H);
  snow.lineTo(LEDGE.agri + 0.3 + 0.45, sy);
  snow.lineTo(LEDGE.agri + 0.3 + 0.2, sy + 0.12);
  snow.lineTo(LEDGE.agri, sy + 0.05);
  snow.lineTo(LEDGE.agri - 0.35, sy + 0.14);
  snow.closePath();
  return { rock, snow };
}

function Barometer({ slot }: { slot: Slot & { setup: Of<'dag'> } }) {
  const place = slot.setup.place as PlaceId;
  const cm = mercuryAt(PLACES[place].height);
  const g = useRef<Group>(null);
  const merc = useRef<Mesh>(null);
  const ease = useEase(slot.placed, 0.7);
  useFrame((_, dt) => {
    const k = ease(dt);
    if (g.current) {
      g.current.scale.setScalar(0.35 + 0.65 * Math.min(1, k * 2.5));
    }
    // carried up from the seaside: the column falls from 76 cm to what the air holds up here
    const h = (MERCURY_CM - (MERCURY_CM - cm) * k) * BS + 0.05;
    if (merc.current) {
      merc.current.scale.y = h;
      merc.current.position.y = h / 2;
    }
  });
  const y = ledgeY(place);
  const full = TUBE_CM * BS;
  return (
    <group position={[LEDGE[place], y, -0.15]}>
      <group ref={g}>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.2, 0.18, 0.12, 24]} />
          <meshStandardMaterial {...MERCURY} />
        </mesh>
        <mesh position={[0, 0.07, 0]} renderOrder={3}>
          <cylinderGeometry args={[0.22, 0.2, 0.14, 24, 1, true]} />
          <meshPhysicalMaterial {...GLASS} side={2} />
        </mesh>
        <group position={[0, 0.08, 0]}>
          <mesh position={[0, full / 2, 0]} renderOrder={3}>
            <cylinderGeometry args={[0.05, 0.05, full, 14, 1, true]} />
            <meshPhysicalMaterial {...GLASS} opacity={0.4} side={2} />
          </mesh>
          <mesh ref={merc}>
            <cylinderGeometry args={[0.035, 0.035, 1, 14]} />
            <meshStandardMaterial {...MERCURY} />
          </mesh>
          {/* the 76 cm mark of the seaside */}
          <mesh position={[0, MERCURY_CM * BS + 0.05, 0.04]}>
            <boxGeometry args={[0.24, 0.02, 0.02]} />
            <meshBasicMaterial color={MARK} />
          </mesh>
          <mesh position={[0.12, full / 2, -0.02]}>
            <boxGeometry args={[0.04, full, 0.02]} />
            <meshStandardMaterial color="#e8c36a" roughness={0.6} />
          </mesh>
        </group>
      </group>
      {slot.label && <Label text={slot.label} y={full + 0.45} />}
    </group>
  );
}

function MountainBench({ slots }: { slots: Slot[] }) {
  const { rock, snow } = useMemo(mountainShapes, []);
  const rockGeo = useMemo(() => new ExtrudeGeometry(rock, { depth: 1.5, bevelEnabled: false }), [rock]);
  const snowGeo = useMemo(() => new ExtrudeGeometry(snow, { depth: 1.52, bevelEnabled: false }), [snow]);
  return (
    <group position={[0.1, 0, 0]}>
      <mesh geometry={rockGeo} position={[0, 0, -0.9]}>
        <meshStandardMaterial color="#8d9a7c" roughness={0.9} flatShading />
      </mesh>
      <mesh geometry={snowGeo} position={[0, 0.005, -0.91]}>
        <meshStandardMaterial color="#f7fbfd" roughness={0.7} />
      </mesh>
      {/* the sea and the beach on the left */}
      <mesh position={[-3.85, 0.04, -0.15]}>
        <boxGeometry args={[1.5, 0.08, 1.5]} />
        <meshStandardMaterial color="#4d9fd6" roughness={0.2} />
      </mesh>
      <mesh position={[-2.45, 0.03, -0.15]}>
        <boxGeometry args={[1.3, 0.06, 1.5]} />
        <meshStandardMaterial color="#e6cf98" roughness={0.9} />
      </mesh>
      {(Object.keys(LEDGE) as PlaceId[]).map((p) => (
        <Tag key={p} text={`${PLACES[p].height.toLocaleString('tr-TR')} m`} x={LEDGE[p] + (p === 'deniz' ? 0 : 0.02)} y={ledgeY(p) - (p === 'deniz' ? -0.1 : 0.14)} z={0.62} />
      ))}
      <group position={[0, 0.06, 0]}>
        {slots.filter(isKind('dag')).map((s) => (
          <Barometer key={s.key} slot={s} />
        ))}
      </group>
    </group>
  );
}

/* ---------- 3. Water and air: two columns of the same drawn height, dots show how dense each is ---------- */

const COL_H = 2.6;
const COL_W = 1.3;
const WATER_X = -3.0;
const AIR_X = 0.75;
const WATER_TOP = 20; // m
const AIR_TOP = 5000; // m
const LAYERS = 10;

function Dots({ x, density }: { x: number; density: (layer: number) => number }) {
  const dots = useMemo(() => {
    const out: [number, number, number][] = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let l = 0; l < LAYERS; l++) {
      const n = Math.round(26 * density(l));
      for (let i = 0; i < n; i++) out.push([x + (rnd() - 0.5) * (COL_W - 0.16), ((l + rnd()) / LAYERS) * COL_H, (rnd() - 0.5) * 0.5]);
    }
    return out;
  }, [x, density]);
  return (
    <>
      {dots.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.035, 8, 6]} />
          <meshStandardMaterial color="#1f5f8f" roughness={0.6} />
        </mesh>
      ))}
    </>
  );
}

const waterDensity = () => 1;
// the air's density in each 500 m layer, from the standard atmosphere (ρ ∝ P / T), relative to sea level
const airDensity = (l: number) => {
  const m = ((l + 0.5) / LAYERS) * AIR_TOP;
  return isaPressure(m) / isaPressure(0) / ((288.15 - 0.0065 * m) / 288.15);
};

function Bracket({ slot }: { slot: Slot & { setup: Of<'karsilastir'> } }) {
  const s = slot.setup;
  const water = s.medium === 'su';
  const top = water ? WATER_TOP : AIR_TOP;
  // water: depth measured down from the surface; air: height up from the ground
  const y0 = water ? COL_H - (s.from / top) * COL_H : (s.from / top) * COL_H;
  const y1 = water ? COL_H - (s.to / top) * COL_H : (s.to / top) * COL_H;
  const lo = Math.min(y0, y1);
  const h = Math.abs(y1 - y0);
  const x = water ? WATER_X : AIR_X;
  const mat = useRef<MeshStandardMaterial>(null);
  const ease = useEase(slot.placed);
  useFrame((_, dt) => {
    const k = ease(dt);
    if (mat.current) mat.current.opacity = 0.1 + 0.22 * k;
  });
  return (
    <group>
      <mesh position={[x, lo + h / 2, 0.3]} renderOrder={4}>
        <boxGeometry args={[COL_W + 0.12, h - 0.02, 0.05]} />
        <meshStandardMaterial ref={mat} color="#f39c3d" transparent opacity={0.12} depthWrite={false} />
      </mesh>
      {[y0, y1].map((y, i) => (
        <mesh key={i} position={[x + COL_W / 2 + 0.12, y, 0.32]}>
          <boxGeometry args={[0.26, 0.025, 0.025]} />
          <meshBasicMaterial color="#c0661a" />
        </mesh>
      ))}
      {slot.label && (
        <group position={[x, 0, 0.2]}>
          <Label text={slot.label} y={lo + h / 2} />
        </group>
      )}
    </group>
  );
}

function CompareBench({ slots }: { slots: Slot[] }) {
  const marks = (x: number, list: [number, string][]) =>
    list.map(([y, t]) => <Tag key={t} text={t} x={x - COL_W / 2 - 0.42} y={y} z={0.3} />);
  return (
    <group position={[0, 0.05, -0.2]}>
      {/* water: a tall tank of the sea */}
      <mesh position={[WATER_X, COL_H / 2, 0]} renderOrder={1}>
        <boxGeometry args={[COL_W, COL_H, 0.7]} />
        <meshStandardMaterial color="#62b6e6" transparent opacity={0.55} roughness={0.15} depthWrite={false} />
      </mesh>
      <Dots x={WATER_X} density={waterDensity} />
      {/* air: the dots thin out going up */}
      <mesh position={[AIR_X, COL_H / 2, 0]} renderOrder={1}>
        <boxGeometry args={[COL_W, COL_H, 0.7]} />
        <meshStandardMaterial color="#dbeefa" transparent opacity={0.35} roughness={0.3} depthWrite={false} />
      </mesh>
      <Dots x={AIR_X} density={airDensity} />
      {[WATER_X, AIR_X].map((x) => (
        <mesh key={x} position={[x, -0.025, 0]}>
          <boxGeometry args={[COL_W + 0.1, 0.05, 0.8]} />
          <meshStandardMaterial color="#6d7f86" roughness={0.6} />
        </mesh>
      ))}
      {marks(WATER_X, [
        [COL_H, '0 m'],
        [COL_H / 2, '10 m'],
        [0.05, '20 m'],
      ])}
      {marks(AIR_X, [
        [0.05, '0 m'],
        [(1000 / AIR_TOP) * COL_H, '1.000 m'],
        [(4000 / AIR_TOP) * COL_H, '4.000 m'],
        [COL_H, '5.000 m'],
      ])}
      <Tag text="Su · derinlik ↓" x={WATER_X} y={COL_H + 0.3} z={0.3} />
      <Tag text="Hava · yükseklik ↑" x={AIR_X} y={COL_H + 0.3} z={0.3} />
      {slots.filter(isKind('karsilastir')).map((s) => (
        <Bracket key={s.key} slot={s} />
      ))}
    </group>
  );
}

/* ---------- 4. Two rooms, a pipe with a paddle wheel, a barometer on each room ---------- */

const ROOM_W = 2.0;
const ROOM_H = 1.8;
const ROOM_A = -2.7;
const ROOM_B = 1.4;
const PIPE_Y = 0.45;
const WHEEL_X = (ROOM_A + ROOM_B) / 2;

const ROOM_EDGES = new EdgesGeometry(new BoxGeometry(ROOM_W, ROOM_H, 1.2));

function Room({ x, name, hpa, high }: { x: number; name: string; hpa: number; high: boolean }) {
  return (
    <group position={[x, 0, -0.2]}>
      <mesh position={[0, ROOM_H / 2, 0]} renderOrder={3}>
        <boxGeometry args={[ROOM_W, ROOM_H, 1.2]} />
        <meshPhysicalMaterial {...GLASS} color={high ? '#ffd9c7' : '#d6e9ff'} opacity={0.35} />
      </mesh>
      <lineSegments geometry={ROOM_EDGES} position={[0, ROOM_H / 2, 0]}>
        <lineBasicMaterial color="#5f7a86" />
      </lineSegments>
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[ROOM_W - 0.04, 0.02, 1.16]} />
        <meshStandardMaterial color={high ? '#f2b49a' : '#a9c9ee'} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[ROOM_W + 0.06, 0.04, 1.26]} />
        <meshStandardMaterial color="#7d8c92" roughness={0.6} />
      </mesh>
      <mesh position={[0, ROOM_H + 0.02, 0]}>
        <boxGeometry args={[ROOM_W + 0.06, 0.04, 1.26]} />
        <meshStandardMaterial color="#7d8c92" roughness={0.6} />
      </mesh>
      {/* a barometer dial on the front */}
      <group position={[0, ROOM_H * 0.62, 0.62]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.06, 32]} />
          <meshStandardMaterial color="#2c3e46" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.035]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.01, 32]} />
          <meshStandardMaterial color="#fbfaf4" roughness={0.6} />
        </mesh>
        {/* the needle: 980 hPa left, 1.040 hPa right */}
        <mesh position={[0, 0, 0.045]} rotation={[0, 0, -((hpa - 1010) / 30) * 1.2]}>
          <boxGeometry args={[0.025, 0.4, 0.01]} />
          <meshBasicMaterial color={MARK} />
        </mesh>
      </group>
      <Tag text={`${name} · ${hpa.toLocaleString('tr-TR')} hPa`} x={0} y={ROOM_H + 0.3} z={0.62} />
    </group>
  );
}

function RoomsBench({ slots }: { slots: Slot[] }) {
  const rooms = slots.filter(isKind('oda'));
  const active = rooms.find((s) => s.placed && !s.label) ?? rooms.find((s) => s.latest) ?? rooms.find((s) => !s.placed) ?? null;
  const setup = active?.setup ?? { kind: 'oda' as const, a: 1020, b: 1000 };
  const flow = active?.placed ? Math.sign(setup.a - setup.b) : 0;
  const wheel = useRef<Group>(null);
  const puffs = useRef<Group>(null);
  const speed = useRef(0);
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    speed.current += (flow * 4 - speed.current) * Math.min(1, d * 1.5);
    if (wheel.current) wheel.current.rotation.z -= speed.current * d;
    if (puffs.current) {
      puffs.current.visible = Math.abs(speed.current) > 0.3;
      puffs.current.children.forEach((c, i) => {
        const span = ROOM_B - ROOM_A - ROOM_W;
        const start = ROOM_A + ROOM_W / 2;
        let p = (c.position.x - start + speed.current * d * 0.45 + span) % span;
        if (!Number.isFinite(p)) p = (i / 6) * span;
        c.position.x = start + p;
      });
    }
  });
  return (
    <group position={[0, 0, 0]}>
      <Room x={ROOM_A} name="A odası" hpa={setup.a} high={setup.a > setup.b} />
      <Room x={ROOM_B} name="B odası" hpa={setup.b} high={setup.b > setup.a} />
      {/* the pipe */}
      <mesh position={[WHEEL_X, PIPE_Y, -0.2]} rotation={[0, 0, Math.PI / 2]} renderOrder={3}>
        <cylinderGeometry args={[0.16, 0.16, ROOM_B - ROOM_A - ROOM_W + 0.1, 20, 1, true]} />
        <meshPhysicalMaterial {...GLASS} opacity={0.4} side={2} />
      </mesh>
      {/* the paddle wheel in a round glass housing on the pipe */}
      <group position={[WHEEL_X, PIPE_Y + 0.28, -0.2]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} renderOrder={3}>
          <cylinderGeometry args={[0.42, 0.42, 0.3, 32, 1, true]} />
          <meshPhysicalMaterial {...GLASS} opacity={0.35} side={2} />
        </mesh>
        <group ref={wheel}>
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} rotation={[0, 0, (i * Math.PI) / 3]} position={[Math.sin((i * Math.PI) / 3) * -0.18, Math.cos((i * Math.PI) / 3) * 0.18, 0]}>
              <boxGeometry args={[0.05, 0.34, 0.22]} />
              <meshStandardMaterial color={i === 0 ? '#e2574c' : '#f2b33d'} roughness={0.5} />
            </mesh>
          ))}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.26, 12]} />
            <meshStandardMaterial color="#59646e" metalness={0.5} roughness={0.4} />
          </mesh>
        </group>
      </group>
      {/* puffs of air going through the pipe */}
      <group ref={puffs} visible={false}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[ROOM_A + ROOM_W / 2 + (i / 6) * (ROOM_B - ROOM_A - ROOM_W), PIPE_Y, -0.2]}>
            <sphereGeometry args={[0.06, 10, 8]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.85} />
          </mesh>
        ))}
      </group>
      {active?.label && (
        <group position={[WHEEL_X, 0, 0]}>
          <Label text={active.label} y={1.45} />
        </group>
      )}
    </group>
  );
}

export function AirBench({ kind, slots }: { kind: AirKind; slots: Slot[] }) {
  if (kind === 'torricelli') return <TorricelliBench slots={slots} />;
  if (kind === 'dag') return <MountainBench slots={slots} />;
  if (kind === 'karsilastir') return <CompareBench slots={slots} />;
  return <RoomsBench slots={slots} />;
}
