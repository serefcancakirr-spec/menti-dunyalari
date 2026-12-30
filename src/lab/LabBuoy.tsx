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
import { LIQUIDS } from '../game/lab-liquid';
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

/** How deep the block's bottom goes under the liquid's surface (cm). */
function bottomDepth(s: BuoySetup): number {
  const h = BLOCK_SIZE[1];
  return s.part === 1 ? s.depth + h : h * s.part;
}

function useEase(on: boolean, speed = 0.75) {
  const t = useRef(on ? 1 : 0);
  return (dt: number) => {
    const target = on ? 1 : 0;
    const d = Math.min(dt, 0.05) * speed;
    t.current = target > t.current ? Math.min(target, t.current + d) : Math.max(target, t.current - d * 2);
    const k = t.current;
    return k * k * (3 - 2 * k);
  };
}

function Stand({ slot }: { slot: Buoy }) {
  const s = slot.setup;
  const air = weightAir(s.block);
  const inLiquid = weightIn(s);
  const surface = LIQUID_CM * S;
  const [bw, bh, bd] = BLOCK_SIZE.map((v) => v * S);
  // the spring shortens as the liquid pushes up, so the arm comes down that much more to reach the set-up's depth
  const drop = (AIR_BOTTOM - LIQUID_CM + bottomDepth(s)) * S + (springLen(air) - springLen(inLiquid));
  // a longer thread when the block goes deep, so the dynamometer always stays above the beaker
  const thread = Math.max(0.3, (BEAKER_CM - LIQUID_CM + (s.part === 1 ? s.depth : 0)) * S + 0.1 - springLen(inLiquid));
  const armY = AIR_BOTTOM * S + bh + thread + springLen(air) + DYN_H + 0.12;
  const hang = useRef<Group>(null);
  const spring = useRef<Mesh>(null);
  const load = useRef<Group>(null);
  const rise = useRef(0);
  const ease = useEase(slot.placed);
  useFrame((_, dt) => {
    const k = ease(dt);
    if (hang.current) hang.current.position.y = -drop * k;
    // how much of the block is under the surface now, and what the dynamometer shows
    const bottom = AIR_BOTTOM * S - drop * k + rise.current;
    const under = Math.max(0, Math.min(1, (surface - bottom) / (bottomDepth(s) * S)));
    const reading = air - (air - inLiquid) * under;
    const len = springLen(reading);
    rise.current = springLen(air) - len;
    if (spring.current) {
      spring.current.scale.y = len;
      spring.current.position.y = -len / 2;
    }
    if (load.current) load.current.position.y = rise.current;
  });
  const fluid = LIQUIDS[s.fluid];
  const top = armY - 0.04;
  const rod = Math.max(ROD_H, armY + 0.15);
  return (
    <group position={[slot.x, 0, 0]}>
      {/* the stand: base and rod */}
      <mesh position={[-0.75, 0.03, 0]}>
        <boxGeometry args={[0.6, 0.06, 0.7]} />
        <meshStandardMaterial color="#3b4a52" roughness={0.6} />
      </mesh>
      <mesh position={[-0.95, rod / 2, 0]}>
        <cylinderGeometry args={[0.035, 0.035, rod, 12]} />
        <meshStandardMaterial color="#9aa6ae" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* the beaker of liquid */}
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
      <Tag text={fluid.name} x={0} y={0.32} z={BEAKER_R + 0.02} />
      <Tag text={BLOCKS[s.block].name} x={-0.98} y={0.2} z={0.37} />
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
        <Tag text={newton(slot.label ? inLiquid : air)} x={0.5} y={top - DYN_H / 2} z={0.12} />
        {/* the spring below it, the hook, the thread and the block move up as the spring shortens */}
        <group position={[0, top - DYN_H, 0]}>
          <mesh ref={spring} position={[0, -springLen(air) / 2, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 1, 10, 6, true]} />
            <meshStandardMaterial color="#c08a2c" metalness={0.5} roughness={0.35} wireframe />
          </mesh>
        </group>
        <group ref={load}>
          <mesh position={[0, AIR_BOTTOM * S + bh + thread / 2, 0]}>
            <cylinderGeometry args={[0.008, 0.008, thread, 6]} />
            <meshBasicMaterial color="#4a3b2a" />
          </mesh>
          <mesh position={[0, AIR_BOTTOM * S + bh / 2, 0]}>
            <boxGeometry args={[bw, bh, bd]} />
            <meshStandardMaterial color={BLOCKS[s.block].color} metalness={0.45} roughness={0.35} />
          </mesh>
        </group>
      </group>
      {/* the buoyant force on the bench in front of the beaker */}
      {slot.label && (
        <group position={[0, 0, BEAKER_R + 0.35]}>
          <Label text={slot.label} y={0.18} />
        </group>
      )}
    </group>
  );
}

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
