/**
 * Oyun Aşaması 13: the bench of "Kaldırma Kuvveti" (drawn by LabScene with kind="buoy"). For each set-up a stand
 * with an arm, a spring dynamometer hanging from it, the 100 cm³ block on a thread and a glass beaker of liquid.
 * The buoyant force is shown on the bench in front of the beaker. Measuring lowers the arm until the block is as deep as the set-up asks; the spring shortens as the liquid pushes the
 * block up, and the reading on the dynamometer changes. 1 unit = 16,7 cm (S = 0,06), the depths are true to scale.
 * Bench top = y 0.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import { BLOCK_SIZE, BLOCKS, LIQUID_CM, newton, weightAir, weightIn, type BuoySetup } from '../game/lab-buoy';
import { LIQUIDS, type LiquidId } from '../game/lab-liquid';
import { Label, Tag, type Slot } from './LabScene';

const S = 0.06;
const GLASS = { color: '#e3f6f8', transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false } as const;
const BEAKER_CM = 30;
const BEAKER_R = 8.5 * S;
/** In air the block's bottom is 2 cm above the beaker's rim. */
const AIR_BOTTOM = BEAKER_CM + 2;
const DYN_H = 0.8;
const ROD_H = 3.6;
/** Spring length (units) for a reading of n newton. */
const springLen = (n: number) => 0.12 + n * 0.045;

type Buoy = Slot & { setup: BuoySetup };
export const isBuoy = (s: Slot): s is Buoy => 'block' in s.setup;

export function useEase(on: boolean, speed = 0.75) {
  const t = useRef(on ? 1 : 0);
  return (dt: number) => {
    const target = on ? 1 : 0;
    const d = Math.min(dt, 0.05) * speed;
    t.current = target > t.current ? Math.min(target, t.current + d) : Math.max(target, t.current - d * 2);
    const k = t.current;
    return k * k * (3 - 2 * k);
  };
}

/** What a hanging stand shows (mission 5 and 6). */
export interface Hang {
  x: number;
  placed: boolean;
  label?: string;
  /** weight in air and in the liquid (N) */
  air: number;
  inLiquid: number;
  /** the body in cm [width, height, depth], its colour and its name on the stand's foot */
  size: [number, number, number];
  color: string;
  name: string;
  crown?: boolean;
  fluid: LiquidId;
  /** how much of the body goes under (1 = all) and, then, how deep its top face is (cm) */
  part: number;
  depth: number;
  /** mission 6: an overflow can and the cup it runs into, with the weight of the water that ran out */
  overflow?: { cm3: number; newton: number };
  /** mission 6: the liquid's force on the top and the bottom face */
  faces?: { top: number; bottom: number };
}

function Crown({ w, h, color }: { w: number; h: number; color: string }) {
  const r = w / 2;
  return (
    <group>
      <mesh position={[0, h * 0.3, 0]}>
        <cylinderGeometry args={[r, r * 0.92, h * 0.6, 24, 1, true]} />
        <meshStandardMaterial color={color} metalness={0.7} roughness={0.25} side={2} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(a) * r * 0.95, h * 0.78, Math.cos(a) * r * 0.95]}>
            <coneGeometry args={[r * 0.22, h * 0.4, 6]} />
            <meshStandardMaterial color={color} metalness={0.7} roughness={0.25} />
          </mesh>
        );
      })}
      <mesh position={[0, h * 0.35, r * 0.95]}>
        <sphereGeometry args={[r * 0.13, 12, 8]} />
        <meshStandardMaterial color="#c0392b" roughness={0.3} />
      </mesh>
    </group>
  );
}

/** Arrow shaft length for a force of n newton (the cone adds 0,12). */
const arrowLen = (n: number) => 0.04 + n * 0.06;

function Arrow({ up, len, color }: { up: boolean; len: number; color: string }) {
  const dir = up ? 1 : -1;
  return (
    <group>
      <mesh position={[0, (dir * len) / 2, 0]}>
        <cylinderGeometry args={[0.025, 0.025, len, 8]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[0, dir * (len + 0.06), 0]} rotation={[up ? 0 : Math.PI, 0, 0]}>
        <coneGeometry args={[0.07, 0.14, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

export function HangStand({ h }: { h: Hang }) {
  const surface = LIQUID_CM * S;
  const [bw, bh, bd] = h.size.map((v) => v * S);
  const under = h.part === 1 ? h.depth + h.size[1] : h.size[1] * h.part;
  // the spring shortens as the liquid pushes up, so the arm comes down that much more to reach the set-up's depth
  const drop = (AIR_BOTTOM - LIQUID_CM + under) * S + (springLen(h.air) - springLen(h.inLiquid));
  // a longer thread when the body goes deep, so the dynamometer always stays above the beaker
  const thread = Math.max(0.3, (BEAKER_CM - LIQUID_CM + (h.part === 1 ? h.depth : 0)) * S + 0.1 - springLen(h.inLiquid));
  const armY = AIR_BOTTOM * S + bh + thread + springLen(h.air) + DYN_H + 0.12;
  const hang = useRef<Group>(null);
  const spring = useRef<Mesh>(null);
  const load = useRef<Group>(null);
  const cup = useRef<Mesh>(null);
  const rise = useRef(0);
  const ease = useEase(h.placed);
  const CUP_R = 0.2;
  const cupFull = h.overflow ? Math.min(0.5, (h.overflow.cm3 / 100) * 0.38) : 0;
  useFrame((_, dt) => {
    const k = ease(dt);
    if (hang.current) hang.current.position.y = -drop * k;
    // how much of the body is under the surface now, and what the dynamometer shows
    const bottom = AIR_BOTTOM * S - drop * k + rise.current;
    const now = Math.max(0, Math.min(1, (surface - bottom) / (under * S)));
    const reading = h.air - (h.air - h.inLiquid) * now;
    const len = springLen(reading);
    rise.current = springLen(h.air) - len;
    if (spring.current) {
      spring.current.scale.y = len;
      spring.current.position.y = -len / 2;
    }
    if (load.current) load.current.position.y = rise.current;
    // the water that ran out fills the cup
    if (cup.current) {
      const fill = Math.max(0.001, cupFull * now);
      cup.current.scale.y = fill;
      cup.current.position.y = 0.17 + fill / 2;
    }
  });
  const fluid = LIQUIDS[h.fluid];
  const top = armY - 0.04;
  const rod = Math.max(ROD_H, armY + 0.15);
  const blockY = AIR_BOTTOM * S;
  return (
    <group position={[h.x, 0, 0]}>
      {/* the stand: base and rod */}
      <mesh position={[-0.75, 0.03, 0]}>
        <boxGeometry args={[0.6, 0.06, 0.7]} />
        <meshStandardMaterial color="#3b4a52" roughness={0.6} />
      </mesh>
      <mesh position={[-0.95, rod / 2, 0]}>
        <cylinderGeometry args={[0.035, 0.035, rod, 12]} />
        <meshStandardMaterial color="#9aa6ae" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* the beaker of liquid (an overflow can: full to the spout) */}
      <mesh position={[0, (BEAKER_CM * S) / 2, 0]} renderOrder={3}>
        <cylinderGeometry args={[BEAKER_R, BEAKER_R, BEAKER_CM * S, 32, 1, true]} />
        <meshPhysicalMaterial {...GLASS} side={2} />
      </mesh>
      <mesh position={[0, surface / 2 + 0.01, 0]} renderOrder={1}>
        <cylinderGeometry args={[BEAKER_R - 0.02, BEAKER_R - 0.02, surface, 32]} />
        <meshStandardMaterial color={fluid.color} transparent opacity={0.38} roughness={0.15} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.01, 0]}>
        <cylinderGeometry args={[BEAKER_R, BEAKER_R, 0.02, 32]} />
        <meshStandardMaterial color="#cfe3e6" roughness={0.4} />
      </mesh>
      {h.overflow && (
        <>
          {/* the spout just at the surface, and the cup on a small scale */}
          <mesh position={[BEAKER_R + 0.16, surface - 0.08, 0]} rotation={[0, 0, -1.2]}>
            <cylinderGeometry args={[0.05, 0.05, 0.4, 10, 1, true]} />
            <meshPhysicalMaterial {...GLASS} opacity={0.5} side={2} />
          </mesh>
          <mesh position={[0.92, 0.07, 0]}>
            <boxGeometry args={[0.6, 0.14, 0.55]} />
            <meshStandardMaterial color="#3b4a52" roughness={0.5} />
          </mesh>
          <mesh position={[0.92, 0.42, 0]} renderOrder={3}>
            <cylinderGeometry args={[CUP_R, CUP_R, 0.5, 24, 1, true]} />
            <meshPhysicalMaterial {...GLASS} opacity={0.4} side={2} />
          </mesh>
          <group position={[0.92, 0, 0]}>
            <mesh ref={cup} position={[0, 0.17, 0]} scale={[1, 0.001, 1]} renderOrder={1}>
              <cylinderGeometry args={[CUP_R - 0.02, CUP_R - 0.02, 1, 24]} />
              <meshStandardMaterial color={fluid.color} transparent opacity={0.6} depthWrite={false} />
            </mesh>
          </group>
          <Tag text={h.label ? newton(h.overflow.newton) : '0 N'} x={0.92} y={0.86} z={0.05} />
        </>
      )}
      <Tag text={fluid.name} x={0} y={0.32} z={BEAKER_R + 0.02} />
      <Tag text={h.name} x={-0.98} y={0.2} z={0.37} />
      {/* everything that comes down with the arm */}
      <group ref={hang}>
        <mesh position={[-0.48, armY, 0]}>
          <boxGeometry args={[1.0, 0.07, 0.09]} />
          <meshStandardMaterial color="#9aa6ae" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[-0.95, armY, 0]}>
          <boxGeometry args={[0.14, 0.16, 0.14]} />
          <meshStandardMaterial color="#3b4a52" roughness={0.5} />
        </mesh>
        {/* the dynamometer, fixed to the arm, with its scale */}
        <mesh position={[0, top - DYN_H / 2, 0]}>
          <cylinderGeometry args={[0.11, 0.11, DYN_H, 20]} />
          <meshStandardMaterial color="#f4f1e6" roughness={0.6} />
        </mesh>
        <mesh position={[0, top + 0.02, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.08, 20]} />
          <meshStandardMaterial color="#e2574c" roughness={0.5} />
        </mesh>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} position={[0, top - 0.1 - i * 0.1, 0.105]}>
            <boxGeometry args={[i % 2 ? 0.06 : 0.11, 0.012, 0.01]} />
            <meshBasicMaterial color="#3b4a52" />
          </mesh>
        ))}
        <Tag text={newton(h.label ? h.inLiquid : h.air)} x={0.5} y={top - DYN_H / 2} z={0.12} />
        {/* the spring below it, the hook, the thread and the body move up as the spring shortens */}
        <group position={[0, top - DYN_H, 0]}>
          <mesh ref={spring} position={[0, -springLen(h.air) / 2, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 1, 10, 6, true]} />
            <meshStandardMaterial color="#c08a2c" metalness={0.5} roughness={0.35} wireframe />
          </mesh>
        </group>
        <group ref={load}>
          <mesh position={[0, blockY + bh + thread / 2, 0]}>
            <cylinderGeometry args={[0.008, 0.008, thread, 6]} />
            <meshBasicMaterial color="#4a3b2a" />
          </mesh>
          {h.crown ? (
            <group position={[0, blockY, 0]}>
              <Crown w={bw} h={bh} color={h.color} />
            </group>
          ) : (
            <mesh position={[0, blockY + bh / 2, 0]}>
              <boxGeometry args={[bw, bh, bd]} />
              <meshStandardMaterial color={h.color} metalness={0.45} roughness={0.35} />
            </mesh>
          )}
          {h.faces && h.label && (
            <>
              <group position={[0, blockY + bh + arrowLen(h.faces.top) + 0.125, bd / 2 + 0.02]}>
                <Arrow up={false} len={arrowLen(h.faces.top)} color="#d64541" />
              </group>
              <group position={[0, blockY - arrowLen(h.faces.bottom) - 0.125, bd / 2 + 0.02]}>
                <Arrow up len={arrowLen(h.faces.bottom)} color="#2e9e5b" />
              </group>
              <Tag text={`↓ ${newton(h.faces.top)}`} x={0.62} y={blockY + bh + 0.1} z={0.12} />
              <Tag text={`↑ ${newton(h.faces.bottom)}`} x={0.62} y={blockY - 0.1} z={0.12} />
            </>
          )}
        </group>
      </group>
      {/* the result on the bench in front of the beaker */}
      {h.label && (
        <group position={[0, 0, BEAKER_R + 0.35]}>
          <Label text={h.label} y={0.18} />
        </group>
      )}
    </group>
  );
}

const hangOf = (slot: Buoy): Hang => {
  const s = slot.setup;
  return {
    x: slot.x,
    placed: slot.placed,
    label: slot.label,
    air: weightAir(s.block),
    inLiquid: weightIn(s),
    size: BLOCK_SIZE,
    color: BLOCKS[s.block].color,
    name: BLOCKS[s.block].name,
    fluid: s.fluid,
    part: s.part,
    depth: s.depth,
  };
};
const Stand = ({ slot }: { slot: Buoy }) => <HangStand h={hangOf(slot)} />;

export function BuoyBench({ slots }: { slots: Slot[] }) {
  const stands = slots.filter(isBuoy);
  if (stands.length === 0)
    return <Stand slot={{ key: 'wait', setup: { block: 'al', fluid: 'su', part: 1, depth: 10 }, x: 0, placed: false }} />;
  return (
    <>
      {stands.map((s) => (
        <Stand key={s.key} slot={s} />
      ))}
    </>
  );
}
