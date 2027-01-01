/**
 * Oyun Aşaması 15: the bench of "Bernoulli İlkesi" (drawn by LabScene with kind="flow"). 1) a tap, a garden hose held
 * level 20 cm above a tray, the water jet and where it lands (the nozzle gets smaller when squeezed); 2) a glass pipe
 * with a wide, a middle and a narrow section, water dots moving faster where it is narrow, and a thin standpipe over
 * each section whose water column shows the pressure on the wall; 3) two sheets of paper on a stand, a straw blowing
 * between them; 4) a see-through model house with a spring holding its roof, and a fan. Bench top = y 0.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, type Group, type Mesh, type MeshStandardMaterial, Vector3 } from 'three';
import { airDrop, hoseRange, ms, NOZZLE_CM, paperGap, pipeColumn, roofForce, SECTIONS, speedOf, type FlowKind, type FlowSetup } from '../game/lab-flow';
import { useEase } from './LabBuoy';
import { Label, Tag, type Slot } from './LabScene';

type Flow = Slot & { setup: FlowSetup };
export const isFlow = (s: Slot): s is Flow => 'flow' in s.setup;

const GLASS = { color: '#e3f6f8', transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false } as const;
const WATER = '#62b6e6';
const AIR = '#8fc3ea';
const METAL = { color: '#9aa6ae', metalness: 0.6, roughness: 0.3 } as const;
const DARK = '#3b4a52';

/** Dots moving along a path (t 0 → 1) while `on`; `speed` = path lengths a second. */
function Dots({ path, count, speed, on, color, size = 0.035 }: { path: (t: number, i: number) => [number, number, number]; count: number; speed: number; on: boolean; color: string; size?: number }) {
  const refs = useRef<(Mesh | null)[]>([]);
  const phase = useRef(0);
  useFrame((_, dt) => {
    phase.current = (phase.current + Math.min(dt, 0.05) * speed) % 1;
    refs.current.forEach((m, i) => {
      if (!m) return;
      m.visible = on;
      if (!on) return;
      const t = (i / count + phase.current) % 1;
      const [x, y, z] = path(t, i);
      m.position.set(x, y, z);
    });
  });
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} ref={(m) => (refs.current[i] = m)} visible={false}>
          <sphereGeometry args={[size, 8, 6]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
    </>
  );
}

function UpArrow({ len, color }: { len: number; color: string }) {
  return (
    <group>
      <mesh position={[0, len / 2, 0]}>
        <cylinderGeometry args={[0.025, 0.025, len, 8]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[0, len + 0.06, 0]}>
        <coneGeometry args={[0.07, 0.14, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

/** A fixed pseudo-random number 0–1 for dot i. */
const rnd = (i: number, k = 1) => {
  const x = Math.sin(i * 12.9898 * k + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- 1. the garden hose ----------
/** Inside the rig 1 unit = 50 cm (the tray shows 0–80 cm); the rig is drawn 1,25 times bigger. */
const HK = 0.02;
const HOSE_SCALE = 1.25;
const NOZZLE_X = -0.78;
const TRAY_Y = 0.05;

function HoseRig({ slot }: { slot: Flow }) {
  const s = slot.setup;
  const y0 = TRAY_Y + NOZZLE_CM * HK;
  const land = NOZZLE_X + hoseRange(s) * HK;
  const mouth = 0.07 * Math.sqrt(s.value / 2);
  const jetR = Math.max(0.026, mouth * 0.75);
  const path = useMemo(() => (t: number): [number, number, number] => [NOZZLE_X + (land - NOZZLE_X) * t, TRAY_Y + (y0 - TRAY_Y) * (1 - t * t), 0], [land, y0]);
  const tube = useMemo(() => new CatmullRomCurve3(Array.from({ length: 16 }, (_, i) => new Vector3(...path(i / 15)))), [path]);
  const ease = useEase(slot.placed, 1.4);
  const jet = useRef<MeshStandardMaterial>(null);
  const puddle = useRef<Mesh>(null);
  useFrame((_, dt) => {
    const k = ease(dt);
    if (jet.current) jet.current.opacity = 0.55 * k;
    if (puddle.current) puddle.current.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k));
  });
  const k = HOSE_SCALE;
  return (
    <group position={[slot.x, 0, 0]}>
      <group scale={k}>
      {/* the tray with a mark every 10 cm */}
      <mesh position={[0.02, TRAY_Y / 2, 0]}>
        <boxGeometry args={[1.8, TRAY_Y, 0.5]} />
        <meshStandardMaterial color="#d9dee2" roughness={0.6} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[NOZZLE_X + i * 10 * HK, TRAY_Y + 0.002, 0.2]}>
          <boxGeometry args={[0.012, 0.004, i % 2 ? 0.06 : 0.11]} />
          <meshBasicMaterial color={DARK} />
        </mesh>
      ))}
      {/* the tap on its post, the hose coming down from it and turning to the nozzle */}
      <mesh position={[-1.02, 0.7, -0.14]}>
        <cylinderGeometry args={[0.04, 0.04, 1.4, 12]} />
        <meshStandardMaterial {...METAL} />
      </mesh>
      <mesh position={[-0.97, 1.3, -0.06]}>
        <boxGeometry args={[0.18, 0.14, 0.14]} />
        <meshStandardMaterial {...METAL} />
      </mesh>
      <mesh position={[-0.97, 1.41, -0.06]}>
        <boxGeometry args={[0.26, 0.06, 0.06]} />
        <meshStandardMaterial color="#e2574c" roughness={0.5} />
      </mesh>
      <mesh position={[-0.95, (y0 + 1.24) / 2, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 1.24 - y0, 12]} />
        <meshStandardMaterial color="#3f8f5a" roughness={0.6} />
      </mesh>
      <mesh position={[-0.91, y0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.06, 0.06, 0.1, 12]} />
        <meshStandardMaterial color="#3f8f5a" roughness={0.6} />
      </mesh>
      {/* the nozzle: squeezed, its mouth gets smaller */}
      <mesh position={[NOZZLE_X - 0.045, y0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[mouth, 0.07, 0.09, 14]} />
        <meshStandardMaterial color="#2f7a4a" roughness={0.5} />
      </mesh>
      {/* the jet and the water on the tray */}
      <mesh>
        <tubeGeometry args={[tube, 40, jetR, 8, false]} />
        <meshStandardMaterial ref={jet} color={WATER} transparent opacity={0} depthWrite={false} />
      </mesh>
      <Dots path={path} count={10} speed={speedOf(s) * 0.35} on={slot.placed} color="#2f7fb0" size={jetR * 1.3} />
      <mesh ref={puddle} position={[land, TRAY_Y + 0.006, 0]} scale={[0.01, 1, 0.01]}>
        <cylinderGeometry args={[0.13, 0.13, 0.01, 20]} />
        <meshStandardMaterial color={WATER} transparent opacity={0.7} />
      </mesh>
      </group>
      <Tag text={`Ağız ${s.value.toLocaleString('tr-TR')} cm²`} x={(NOZZLE_X + 0.3) * k} y={(y0 + 0.36) * k} z={0.05} />
      {slot.label && <Tag text={`${hoseRange(s)} cm`} x={land * k} y={0.36} z={0.35} />}
      {slot.label && (
        <group position={[0, 0, 0.62]}>
          <Label text={slot.label} y={0.18} />
        </group>
      )}
    </group>
  );
}

// ---------- 2. the pipe with three sections ----------
const PY = 0.45;
/** 1 cm of water column = 0,075 units. */
const CK = 0.075;
const SECTION_X: Record<number, number> = { 4: -2.35, 2: 0, 1: 2.35 };
const radius = (a: number) => 0.14 * Math.sqrt(a);
const PIPE_L = -3.15;
const PIPE_R = 3.15;
/** Where each section runs along the pipe (the wide one starts at the tank, the narrow one ends at the basin). */
const SPAN: Record<number, [number, number]> = { 4: [PIPE_L, -1.6], 2: [-0.75, 0.75], 1: [1.6, PIPE_R] };
/** Along the pipe: the radius and the water's speed (m/s) at x. */
function along(x: number): { r: number; v: number } {
  for (const a of [4, 2, 1]) {
    const [l, r] = SPAN[a];
    if (x >= l && x <= r) return { r: radius(a), v: speedOf({ flow: 'boru', value: a }) };
  }
  const [a, b] = x < 0 ? [4, 2] : [2, 1];
  const x0 = SPAN[a][1];
  const k = Math.max(0, Math.min(1, (x - x0) / (SPAN[b][0] - x0)));
  const lerp = (p: number, q: number) => p + (q - p) * k;
  return { r: lerp(radius(a), radius(b)), v: lerp(speedOf({ flow: 'boru', value: a }), speedOf({ flow: 'boru', value: b })) };
}

function Column({ a, shown, label }: { a: number; shown: boolean; label?: string }) {
  const x = SECTION_X[a];
  const r = radius(a);
  const h = pipeColumn({ flow: 'boru', value: a }) * CK;
  const ease = useEase(shown, 1.1);
  const fill = useRef<Mesh>(null);
  useFrame((_, dt) => {
    const k = ease(dt);
    if (fill.current) {
      const len = Math.max(0.001, (h - r) * k);
      fill.current.scale.y = len;
      fill.current.position.y = PY + r + len / 2;
    }
  });
  const tube = 32 * CK;
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, PY + r + tube / 2, 0]} renderOrder={3}>
        <cylinderGeometry args={[0.05, 0.05, tube, 14, 1, true]} />
        <meshPhysicalMaterial {...GLASS} opacity={0.35} side={2} />
      </mesh>
      <mesh ref={fill} position={[0, PY + r, 0]} scale={[1, 0.001, 1]} renderOrder={1}>
        <cylinderGeometry args={[0.04, 0.04, 1, 12]} />
        <meshStandardMaterial color="#2f7fb0" transparent opacity={0.85} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[0.06, PY + (i + 1) * 5 * CK, 0]}>
          <boxGeometry args={[0.05, 0.01, 0.01]} />
          <meshBasicMaterial color={DARK} />
        </mesh>
      ))}
      <Tag text={`${SECTIONS[a]} · ${a} cm²`} x={0.5} y={PY + r + 0.22} z={0.05} />
      {shown && <Tag text={`${pipeColumn({ flow: 'boru', value: a }).toLocaleString('tr-TR')} cm`} x={0.42} y={PY + h + 0.02} z={0.05} />}
      {label && (
        <group position={[0, 0, 0.9]}>
          <Label text={label} y={0.12} />
        </group>
      )}
    </group>
  );
}

function PipeBench({ slots }: { slots: Flow[] }) {
  const shown = (a: number) => slots.find((s) => s.setup.value === a && s.placed);
  const flowing = slots.some((s) => s.placed);
  const secs = [4, 2, 1];
  const path = (t: number, i: number): [number, number, number] => {
    // the dots are spread by the speed: where the water is fast, a dot passes quickly
    const x = PIPE_L + (PIPE_R - PIPE_L) * t;
    const { r } = along(x);
    return [x, PY + (rnd(i) - 0.5) * r * 1.2, (rnd(i, 3) - 0.5) * r * 1.2];
  };
  return (
    <group>
      {/* the tank with the pump, the supports and the basin the water runs into */}
      <mesh position={[-3.5, 0.5, 0]}>
        <boxGeometry args={[0.45, 1.0, 0.7]} />
        <meshStandardMaterial color="#5b7f95" roughness={0.5} />
      </mesh>
      <mesh position={[3.45, 0.12, 0]}>
        <boxGeometry args={[0.45, 0.24, 0.7]} />
        <meshStandardMaterial color="#5b7f95" roughness={0.5} />
      </mesh>
      {secs.map((a) => (
        <mesh key={a} position={[SECTION_X[a], (PY - radius(a)) / 2, 0]}>
          <boxGeometry args={[0.08, PY - radius(a), 0.3]} />
          <meshStandardMaterial color={DARK} roughness={0.6} />
        </mesh>
      ))}
      {/* the glass pipe: three sections and the cones between them, water inside */}
      {secs.map((a) => (
        <group key={a} position={[(SPAN[a][0] + SPAN[a][1]) / 2, PY, 0]} rotation={[0, 0, Math.PI / 2]}>
          <mesh renderOrder={3}>
            <cylinderGeometry args={[radius(a), radius(a), SPAN[a][1] - SPAN[a][0], 28, 1, true]} />
            <meshPhysicalMaterial {...GLASS} opacity={0.3} side={2} />
          </mesh>
          <mesh renderOrder={1}>
            <cylinderGeometry args={[radius(a) * 0.9, radius(a) * 0.9, SPAN[a][1] - SPAN[a][0], 20]} />
            <meshStandardMaterial color={WATER} transparent opacity={flowing ? 0.35 : 0.2} depthWrite={false} />
          </mesh>
        </group>
      ))}
      {[
        [4, 2],
        [2, 1],
      ].map(([a, b]) => {
        const x0 = SPAN[a][1];
        const x1 = SPAN[b][0];
        return (
          <group key={a} position={[(x0 + x1) / 2, PY, 0]} rotation={[0, 0, Math.PI / 2]}>
            {/* rotated: the cylinder's top points to −x, so the top is the wide side */}
            <mesh renderOrder={3}>
              <cylinderGeometry args={[radius(a), radius(b), x1 - x0, 28, 1, true]} />
              <meshPhysicalMaterial {...GLASS} opacity={0.3} side={2} />
            </mesh>
            <mesh renderOrder={1}>
              <cylinderGeometry args={[radius(a) * 0.9, radius(b) * 0.9, x1 - x0, 20]} />
              <meshStandardMaterial color={WATER} transparent opacity={flowing ? 0.35 : 0.2} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
      <FlowDots on={flowing} path={path} />
      {secs.map((a) => {
        const s = shown(a);
        return <Column key={a} a={a} shown={!!s} label={s?.label} />;
      })}
    </group>
  );
}

/** The water dots in the pipe: each moves at the local speed. */
function FlowDots({ on, path }: { on: boolean; path: (t: number, i: number) => [number, number, number] }) {
  const N = 36;
  const refs = useRef<(Mesh | null)[]>([]);
  const xs = useRef<number[]>(Array.from({ length: N }, (_, i) => PIPE_L + ((PIPE_R - PIPE_L) * i) / N));
  useFrame((_, dt) => {
    refs.current.forEach((m, i) => {
      if (!m) return;
      m.visible = on;
      if (!on) return;
      let x = xs.current[i] + along(xs.current[i]).v * 0.9 * Math.min(dt, 0.05);
      if (x > PIPE_R) x = PIPE_L;
      xs.current[i] = x;
      const [, y, z] = path((x - PIPE_L) / (PIPE_R - PIPE_L), i);
      m.position.set(x, y, z);
    });
  });
  return (
    <>
      {Array.from({ length: N }, (_, i) => (
        <mesh key={i} ref={(m) => (refs.current[i] = m)} visible={false} renderOrder={2}>
          <sphereGeometry args={[0.028, 8, 6]} />
          <meshBasicMaterial color="#1f5f8b" />
        </mesh>
      ))}
    </>
  );
}

// ---------- 3. two sheets of paper ----------
/** 1 cm of gap = 0,08 units. */
const PK = 0.08;
const PAPER_H = 1.4;
const HINGE_Y = 2.15;

function PaperRig({ slot }: { slot: Flow }) {
  const s = slot.setup;
  const g = 6 * PK;
  const bottom = paperGap(s) * PK;
  const angle = Math.asin(Math.min(1, (g - bottom) / 2 / PAPER_H));
  const ease = useEase(slot.placed && s.value > 0, 1.0);
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  useFrame((_, dt) => {
    const k = ease(dt);
    if (left.current) left.current.rotation.z = angle * k;
    if (right.current) right.current.rotation.z = -angle * k;
  });
  const v = speedOf(s);
  const midY = HINGE_Y - PAPER_H * 0.45;
  const path = (t: number, i: number): [number, number, number] => [(rnd(i) - 0.5) * 0.12, midY + (rnd(i, 5) - 0.5) * 0.5, 0.75 - t * 1.5];
  const k = 1.2;
  return (
    <group position={[slot.x, 0, 0]}>
      <group rotation={[0, -0.38, 0]} scale={k}>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[1.1, 0.06, 0.5]} />
          <meshStandardMaterial color={DARK} roughness={0.6} />
        </mesh>
        <mesh position={[-0.5, (HINGE_Y + 0.1) / 2, 0]}>
          <cylinderGeometry args={[0.035, 0.035, HINGE_Y + 0.1, 12]} />
          <meshStandardMaterial {...METAL} />
        </mesh>
        <mesh position={[-0.05, HINGE_Y + 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.025, 0.025, 0.95, 10]} />
          <meshStandardMaterial {...METAL} />
        </mesh>
        {[
          [left, -g / 2],
          [right, g / 2],
        ].map(([ref, x], i) => (
          <group key={i} ref={ref as React.RefObject<Group>} position={[x as number, HINGE_Y, 0]}>
            <mesh position={[0, -PAPER_H / 2, 0]}>
              <boxGeometry args={[0.012, PAPER_H, 0.85]} />
              <meshStandardMaterial color="#fbfaf4" roughness={0.9} />
            </mesh>
          </group>
        ))}
        {/* the straw blowing into the gap */}
        <mesh position={[0, midY, 0.95]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.5, 10]} />
          <meshStandardMaterial color="#e2574c" roughness={0.5} />
        </mesh>
        <Dots path={path} count={12} speed={v * 0.12} on={slot.placed && v > 0} color={AIR} />
      </group>
      <Tag text={v === 0 ? 'Üfleme yok' : ms(v)} x={0.7} y={0.45} z={0.8} />
      {slot.label && slot.placed && v > 0 && <Tag text={`Arada ${airDrop(s).toLocaleString('tr-TR')} Pa az`} x={0.1} y={HINGE_Y * k + 0.35} z={0.1} />}
      {slot.label && (
        <group position={[0, 0, 0.95]}>
          <Label text={slot.label} y={0.18} />
        </group>
      )}
    </group>
  );
}

// ---------- 4. the roof and the fan ----------
const HOUSE_X = 0.28;
const HOUSE_SCALE = 1.45;
const WALL_H = 0.7;

function HouseRig({ slot }: { slot: Flow }) {
  const s = slot.setup;
  const v = speedOf(s);
  const f = roofForce(s);
  const lift = Math.min(0.14, f * 0.02);
  const ease = useEase(slot.placed, 1.0);
  const roof = useRef<Group>(null);
  const spring = useRef<Mesh>(null);
  const blades = useRef<Group>(null);
  useFrame((_, dt) => {
    const k = ease(dt);
    if (roof.current) roof.current.position.y = WALL_H + lift * k;
    if (spring.current) {
      const len = WALL_H - 0.04 + lift * k;
      spring.current.scale.y = len;
      spring.current.position.y = 0.02 + len / 2;
    }
    if (blades.current && slot.placed) blades.current.rotation.x += Math.min(dt, 0.05) * v * 1.6;
  });
  const path = (t: number, i: number): [number, number, number] => [-0.4 + t * 1.35, WALL_H + 0.12 + rnd(i) * 0.25, (rnd(i, 7) - 0.5) * 0.7];
  const k = HOUSE_SCALE;
  return (
    <group position={[slot.x, 0, 0]}>
      <group scale={k}>
      {/* the see-through house with its floor and the spring that holds the roof */}
      <mesh position={[HOUSE_X, 0.015, 0]}>
        <boxGeometry args={[0.95, 0.03, 0.85]} />
        <meshStandardMaterial color="#c9b79a" roughness={0.7} />
      </mesh>
      <mesh position={[HOUSE_X, WALL_H / 2, 0]} renderOrder={3}>
        <boxGeometry args={[0.9, WALL_H, 0.8]} />
        <meshPhysicalMaterial {...GLASS} opacity={0.28} />
      </mesh>
      <group position={[HOUSE_X, 0, 0]}>
        <mesh ref={spring} position={[0, WALL_H / 2, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 1, 10, 8, true]} />
          <meshStandardMaterial color="#c08a2c" metalness={0.5} roughness={0.35} wireframe />
        </mesh>
      </group>
      <group ref={roof} position={[HOUSE_X, WALL_H, 0]}>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[1.0, 0.06, 0.9]} />
          <meshStandardMaterial color="#b5523b" roughness={0.6} />
        </mesh>
        {slot.label && (
          <group position={[0, 0.08, 0.2]}>
            <UpArrow len={0.04 + f * 0.06} color="#2e9e5b" />
          </group>
        )}
      </group>
      {/* the fan */}
      <mesh position={[-0.62, 0.03, 0]}>
        <boxGeometry args={[0.36, 0.06, 0.36]} />
        <meshStandardMaterial color={DARK} roughness={0.6} />
      </mesh>
      <mesh position={[-0.62, 0.42, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.8, 10]} />
        <meshStandardMaterial {...METAL} />
      </mesh>
      <group position={[-0.58, 0.85, 0]}>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.3, 0.02, 8, 28]} />
          <meshStandardMaterial {...METAL} />
        </mesh>
        <group ref={blades}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} rotation={[(i * Math.PI * 2) / 3, 0, 0]} position={[0, 0, 0]}>
              <boxGeometry args={[0.02, 0.5, 0.12]} />
              <meshStandardMaterial color="#5b9fd1" roughness={0.5} />
            </mesh>
          ))}
        </group>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.1, 12]} />
          <meshStandardMaterial color={DARK} />
        </mesh>
      </group>
      <Dots path={path} count={14} speed={v * 0.09} on={slot.placed} color={AIR} />
      </group>
      <Tag text={`Rüzgâr ${ms(v)}`} x={-0.62 * k} y={0.3} z={0.45} />
      {slot.label && <Tag text={`Üstte ${airDrop(s).toLocaleString('tr-TR')} Pa az`} x={HOUSE_X * k} y={(WALL_H + lift + 0.3 + f * 0.06) * k + 0.12} z={0.1} />}
      {slot.label && (
        <group position={[0, 0, 0.9]}>
          <Label text={slot.label} y={0.18} />
        </group>
      )}
    </group>
  );
}

export function FlowBench({ kind, slots }: { kind: FlowKind; slots: Slot[] }) {
  const rigs = slots.filter(isFlow);
  if (kind === 'boru') return <PipeBench slots={rigs} />;
  if (rigs.length === 0) return null;
  return (
    <>
      {rigs.map((s) =>
        kind === 'hortum' ? <HoseRig key={s.key} slot={s} /> : kind === 'kagit' ? <PaperRig key={s.key} slot={s} /> : <HouseRig key={s.key} slot={s} />,
      )}
    </>
  );
}
