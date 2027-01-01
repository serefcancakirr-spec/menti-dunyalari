/**
 * Oyun Aşaması 9: the 3D laboratory (loaded only when a laboratory mission starts). One bright school laboratory
 * (teacher's choice A, 27 Dec 2026): a bench with a glass tray of sand, the block, weight discs and a nail, a
 * chalkboard, a window, a shelf of flasks, and Menti in a lab coat. 1 unit = 10 cm, so a sink of 12 mm is drawn
 * 0.12 units deep (true scale). Measured set-ups stay in their place in the tray, so they can be compared.
 */

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  EdgesGeometry,
  type Group,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';
import { FACES, NAIL_LENGTH, sinkOf, type Setup } from '../game/lab';
import { LIQUIDS, VESSEL_HEIGHT, type LiquidSetup, type VesselId } from '../game/lab-liquid';
import { LabMenti, type LabMood } from './LabMenti';
import { Stations } from './LabStations';
import { AirBench } from './LabAir';
import { BuoyBench } from './LabBuoy';
import type { BuoySetup } from '../game/lab-buoy';
import { ArchBench } from './LabArch';
import type { ArchSetup } from '../game/lab-arch';
import { FlowBench } from './LabFlow';
import type { FlowKind, FlowSetup } from '../game/lab-flow';
import type { AirKind, AirSetup } from '../game/lab-air';
import type { DailySetup, StationId } from '../game/lab-daily';
import { runtime } from '../game/runtime';

export interface Slot {
  key: string;
  /** a block or the nail on sand (mission 1), a vessel with a liquid and the pressure probe (mission 2), a station's set-up (mission 3) */
  setup: Setup | LiquidSetup | DailySetup | AirSetup | BuoySetup | ArchSetup | FlowSetup;
  x: number;
  placed: boolean;
  /** shown above the object once it is measured, e.g. "12 mm" */
  label?: string;
  /** the newest measurement (mission 4's rooms show only that one) */
  latest?: boolean;
}

const SAND_TOP = 0.8;
const TRAY_W = 7.4;
const TRAY_D = 2.4;
const LIFT = 0.7;

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A seeded random, so the sand and the wood look the same every time. */
function rnd(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function sandTexture(): CanvasTexture {
  const r = rnd(7);
  const t = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#e4c58e';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const v = r();
      g.fillStyle = v < 0.5 ? 'rgba(150, 110, 60, 0.28)' : v < 0.8 ? 'rgba(255, 240, 205, 0.4)' : 'rgba(110, 80, 45, 0.35)';
      g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}

function woodTexture(base: string, line: string): CanvasTexture {
  const r = rnd(11);
  const t = canvasTexture(512, 128, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 46; i++) {
      g.strokeStyle = line;
      g.globalAlpha = 0.18 + r() * 0.2;
      g.lineWidth = 1 + r() * 2;
      const y = r() * 128;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(170, y + (r() - 0.5) * 16, 340, y + (r() - 0.5) * 16, 512, y + (r() - 0.5) * 10);
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

function brickTexture(): CanvasTexture {
  const r = rnd(3);
  return canvasTexture(256, 128, (g) => {
    g.fillStyle = '#c4573a';
    g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(90, 30, 15, 0.22)' : 'rgba(255, 190, 150, 0.2)';
      g.fillRect(r() * 256, r() * 128, 2 + r() * 3, 2 + r() * 3);
    }
  });
}

function boardTexture(lines: string[]): CanvasTexture {
  return canvasTexture(1024, 600, (g) => {
    g.fillStyle = '#1f4a3c';
    g.fillRect(0, 0, 1024, 600);
    g.fillStyle = 'rgba(255, 255, 255, 0.05)';
    for (let i = 0; i < 40; i++) g.fillRect(40 + i * 24, 0, 2, 600);
    g.fillStyle = '#f3f6ee';
    g.textAlign = 'center';
    g.font = '700 84px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    g.fillText(lines[0], 512, 190);
    g.font = '700 132px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    g.fillStyle = '#ffe9a8';
    g.fillText(lines[1], 512, 380);
    g.font = '500 58px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    g.fillStyle = '#cfe3d8';
    g.fillText(lines[2] ?? '', 512, 510);
  });
}

function windowTexture(): CanvasTexture {
  return canvasTexture(256, 256, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#8fd0f2');
    sky.addColorStop(0.75, '#d6f0fb');
    sky.addColorStop(0.76, '#7fbf7a');
    sky.addColorStop(1, '#5d9e5d');
    g.fillStyle = sky;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (const [x, y, s] of [
      [60, 60, 1],
      [180, 40, 0.8],
      [150, 110, 0.6],
    ])
      for (const [dx, dy, rr] of [
        [0, 0, 22],
        [20, -8, 18],
        [-20, -4, 16],
        [36, 4, 14],
      ]) {
        g.beginPath();
        g.arc(x + dx * s, y + dy * s, rr * s, 0, Math.PI * 2);
        g.fill();
      }
  });
}

function labelTexture(text: string): { texture: CanvasTexture; aspect: number } {
  const font = '700 64px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const probe = document.createElement('canvas').getContext('2d')!;
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width) + 56;
  const h = 96;
  const texture = canvasTexture(w, h, (g) => {
    g.fillStyle = 'rgba(16, 42, 58, 0.88)';
    g.beginPath();
    g.roundRect(3, 3, w - 6, h - 6, 24);
    g.fill();
    g.font = font;
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 3);
  });
  return { texture, aspect: w / h };
}

export function Label({ text, y }: { text: string; y: number }) {
  const { texture, aspect } = useMemo(() => labelTexture(text), [text]);
  useEffect(() => () => texture.dispose(), [texture]);
  const h = 0.36;
  return (
    <sprite position={[0, y, 0.2]} scale={[h * aspect, h, 1]} renderOrder={10}>
      <spriteMaterial map={texture} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </sprite>
  );
}

const DISC = new CylinderGeometry(0.42, 0.42, 0.2, 32);
const DISC_RIM = new CylinderGeometry(0.43, 0.43, 0.04, 32);

function WeightDisc({ y }: { y: number }) {
  return (
    <group position={[0, y + 0.1, 0]}>
      <mesh geometry={DISC}>
        <meshStandardMaterial color="#59646e" metalness={0.65} roughness={0.38} />
      </mesh>
      <mesh geometry={DISC_RIM} position={[0, 0.09, 0]}>
        <meshStandardMaterial color="#8a96a1" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.11, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.02, 16]} />
        <meshStandardMaterial color="#2f363c" metalness={0.5} roughness={0.5} />
      </mesh>
    </group>
  );
}

/* ---------- Oyun Aşaması 10: vessels with a liquid and the digital pressure probe ---------- */

/** Vessels are drawn at 1 unit = 18 cm (the sand tray is 1 unit = 10 cm), so a 44 cm vessel fits under the chalkboard. */
const CM = 0.055;
const VH = VESSEL_HEIGHT * CM;
/** the vessels stand a little right of the tray's place, away from the chalkboard */
const VESSEL_SHIFT = 0.3;
/** Radius of each vessel at the bottom and at the top (the box is a wide rectangular tank). */
const SHAPE: Record<VesselId, { bottom: number; top: number }> = {
  genis: { bottom: 0.82, top: 0.82 },
  tup: { bottom: 0.15, top: 0.15 },
  huni: { bottom: 0.22, top: 0.86 },
};
const radiusAt = (v: VesselId, y: number) => SHAPE[v].bottom + (SHAPE[v].top - SHAPE[v].bottom) * (y / VH);

function tagTexture(text: string): { texture: CanvasTexture; aspect: number } {
  const font = '700 52px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const probe = document.createElement('canvas').getContext('2d')!;
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width) + 40;
  const texture = canvasTexture(w, 76, (g) => {
    g.fillStyle = '#fffdf4';
    g.fillRect(0, 0, w, 76);
    g.strokeStyle = '#7d93a0';
    g.lineWidth = 4;
    g.strokeRect(2, 2, w - 4, 72);
    g.font = font;
    g.fillStyle = '#1d3566';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, 40);
  });
  return { texture, aspect: w / 76 };
}

/** The liquid's name on a paper tag stuck on the glass. */
export function Tag({ text, x, y, z }: { text: string; x: number; y: number; z: number }) {
  const { texture, aspect } = useMemo(() => tagTexture(text), [text]);
  useEffect(() => () => texture.dispose(), [texture]);
  const h = 0.27;
  return (
    <mesh position={[x, y, z]} renderOrder={4}>
      <planeGeometry args={[h * aspect, h]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

function Glass({ v, h }: { v: VesselId; h: number }) {
  if (v === 'genis') {
    const w = SHAPE.genis.top * 2;
    return (
      <group position={[0, h / 2, 0]}>
        <mesh renderOrder={3}>
          <boxGeometry args={[w, h, 1.1]} />
          <meshPhysicalMaterial color="#dff6f8" transparent opacity={0.18} roughness={0.05} depthWrite={false} />
        </mesh>
        <lineSegments renderOrder={3}>
          <edgesGeometry args={[new BoxGeometry(w, h, 1.1)]} />
          <lineBasicMaterial color="#8fbfc4" />
        </lineSegments>
      </group>
    );
  }
  const { bottom, top } = SHAPE[v];
  const r = (y: number) => bottom + (top - bottom) * (y / VH);
  return (
    <group>
      <mesh position={[0, h / 2, 0]} renderOrder={3}>
        <cylinderGeometry args={[r(h), bottom, h, 40, 1, true]} />
        <meshPhysicalMaterial color="#dff6f8" transparent opacity={0.2} roughness={0.05} depthWrite={false} side={2} />
      </mesh>
      <mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r(h), 0.018, 8, 40]} />
        <meshStandardMaterial color="#a9d3d8" roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[bottom + 0.03, bottom + 0.05, 0.04, 40]} />
        <meshStandardMaterial color="#a9d3d8" roughness={0.3} />
      </mesh>
    </group>
  );
}

function Liquid({ s }: { s: LiquidSetup }) {
  const h = s.level * CM;
  const color = LIQUIDS[s.liquid].color;
  if (s.vessel === 'genis') {
    const w = SHAPE.genis.top * 2 - 0.04;
    return (
      <mesh position={[0, h / 2 + 0.01, 0]} renderOrder={1}>
        <boxGeometry args={[w, h, 1.06]} />
        <meshStandardMaterial color={color} transparent opacity={0.66} roughness={0.15} depthWrite={false} />
      </mesh>
    );
  }
  return (
    <mesh position={[0, h / 2 + 0.01, 0]} renderOrder={1}>
      <cylinderGeometry args={[radiusAt(s.vessel, h) - 0.02, SHAPE[s.vessel].bottom - 0.02, h, 40]} />
      <meshStandardMaterial color={color} transparent opacity={0.66} roughness={0.15} depthWrite={false} />
    </mesh>
  );
}

/** The sensor of the digital pressure probe (the group's origin is its pressure-sensitive face). */
export function Sensor() {
  return (
    <group>
      {/* drawn after the liquid, so it stays clear inside it */}
      <mesh position={[0, 0.04, 0]} renderOrder={5}>
        <cylinderGeometry args={[0.095, 0.11, 0.1, 20]} />
        <meshStandardMaterial color="#ff8a2e" emissive="#ff7a1a" emissiveIntensity={0.45} roughness={0.4} transparent depthTest={false} />
      </mesh>
      <mesh position={[0, -0.004, 0]} renderOrder={5}>
        <cylinderGeometry args={[0.095, 0.095, 0.012, 20]} />
        <meshStandardMaterial color="#2f363c" roughness={0.6} transparent depthTest={false} />
      </mesh>
    </group>
  );
}

/** The meter box on the bench in front of the vessel; its reading is the label above it. */
export function Meter({ z, label }: { z: number; label?: string }) {
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, 0.16, 0]} rotation={[-0.35, 0, 0]}>
        <boxGeometry args={[0.62, 0.32, 0.12]} />
        <meshStandardMaterial color="#2c6866" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.17, 0.065]} rotation={[-0.35, 0, 0]}>
        <planeGeometry args={[0.48, 0.2]} />
        <meshStandardMaterial color={label ? '#bff0d8' : '#1f3a3c'} emissive={label ? '#6fd6a6' : '#000000'} emissiveIntensity={label ? 0.4 : 0} />
      </mesh>
      {label && <Label text={label} y={0.2} />}
    </group>
  );
}

function VesselObject({ slot }: { slot: Slot }) {
  const s = slot.setup as LiquidSetup;
  const probe = useRef<Group>(null);
  const cable = useRef<Group>(null);
  const surface = s.level * CM;
  const up = Math.min(VH - 0.12, surface + 0.18);
  const down = (s.level - s.depth) * CM;
  const top = VH + 0.06;
  const t = useRef(slot.placed ? 1 : 0);
  useFrame((_, dt) => {
    const target = slot.placed ? 1 : 0;
    const d = Math.min(dt, 0.05) * 0.9;
    t.current = target > t.current ? Math.min(target, t.current + d) : Math.max(target, t.current - d * 2);
    const k = t.current * t.current * (3 - 2 * t.current);
    const y = up + (down - up) * k + (t.current === 0 ? Math.sin(runtime.time * 2.2) * 0.02 : 0);
    if (probe.current) probe.current.position.y = y;
    if (cable.current) {
      cable.current.position.y = (top + y + 0.08) / 2;
      cable.current.scale.y = Math.max(0.01, top - y - 0.08);
    }
  });
  const px = s.vessel === 'genis' ? -0.3 : 0;
  const rimZ = s.vessel === 'genis' ? 0 : 0;
  const rimX = s.vessel === 'genis' ? px : -radiusAt(s.vessel, VH);
  const front = s.vessel === 'genis' ? 0.56 : SHAPE[s.vessel].bottom + 0.02;
  // the tag sits on the glass near the bottom, right of the probe (the funnel's wall leans out, so further forward there)
  const tagY = s.vessel === 'genis' ? 0.3 : surface - 0.3;
  const tagX = s.vessel === 'genis' ? 0.38 : 0;
  const tagZ = (s.vessel === 'genis' ? 0.56 : radiusAt(s.vessel, tagY)) + 0.01;
  return (
    <group position={[slot.x + VESSEL_SHIFT, 0, -0.2]}>
      <Liquid s={s} />
      <Glass v={s.vessel} h={VH} />
      <Tag text={LIQUIDS[s.liquid].name} x={tagX} y={tagY} z={tagZ} />
      {/* the probe hangs on a thin cable from a clamp on the rim; marks on the glass every 10 cm under the surface */}
      <group position={[rimX, top, rimZ]}>
        <mesh>
          <boxGeometry args={[0.22, 0.14, 0.2]} />
          <meshStandardMaterial color="#2c6866" roughness={0.45} />
        </mesh>
      </group>
      {s.vessel !== 'genis' && (
        <mesh position={[(rimX + px) / 2, top + 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.025, 0.025, Math.abs(px - rimX), 8]} />
          <meshStandardMaterial color="#2c6866" roughness={0.45} />
        </mesh>
      )}
      <group ref={cable} position={[px, top, 0]}>
        <mesh renderOrder={5}>
          <cylinderGeometry args={[0.014, 0.014, 1, 6]} />
          <meshStandardMaterial color="#2f363c" roughness={0.6} transparent depthTest={false} />
        </mesh>
      </group>
      <group ref={probe} position={[px, up, 0]}>
        <Sensor />
      </group>
      {s.vessel === 'genis' &&
        [10, 20, 30].filter((cm) => cm < s.level).map((cm) => (
          <mesh key={cm} position={[-SHAPE.genis.top + 0.1, surface - cm * CM, 0.565]} renderOrder={4}>
            <planeGeometry args={[0.16, 0.025]} />
            <meshBasicMaterial color="#1d3566" />
          </mesh>
        ))}
      <Meter z={front + 0.45} label={slot.label} />
    </group>
  );
}

/** A block, or the nail, sinking into the sand. The group's y = 0 is where the object touches the sand. */
function SlotObject({ slot }: { slot: Slot }) {
  if ('liquid' in slot.setup) return <VesselObject slot={slot} />;
  if ('station' in slot.setup || 'kind' in slot.setup || 'block' in slot.setup || 'arch' in slot.setup || 'flow' in slot.setup) return null;
  return <SandObject slot={slot} setup={slot.setup} />;
}

function SandObject({ slot, setup }: { slot: Slot; setup: Setup }) {
  const g = useRef<Group>(null);
  const brick = useMemo(brickTexture, []);
  const sink = sinkOf(setup) / 100;
  // 0 = in the air, 1 = on the sand, 2 = sunk
  const t = useRef(slot.placed ? 2 : 0);
  useFrame((_, dt) => {
    const target = slot.placed ? 2 : 0;
    const d = Math.min(dt, 0.05) * 1.7;
    t.current = target > t.current ? Math.min(target, t.current + d) : Math.max(target, t.current - d * 2);
    const k = t.current;
    const ease = (x: number) => x * x * (3 - 2 * x);
    const y = k <= 1 ? LIFT * (1 - ease(k)) : -sink * ease(k - 1);
    if (g.current) g.current.position.y = SAND_TOP + y + (k === 0 ? Math.sin(runtime.time * 2.2) * 0.03 : 0);
  });
  if (setup.object === 'civi') {
    const len = NAIL_LENGTH / 100;
    return (
      <group position={[slot.x, SAND_TOP + LIFT, 0]} ref={g}>
        <mesh position={[0, len / 2 + 0.03, 0]}>
          <cylinderGeometry args={[0.035, 0.035, len - 0.06, 12]} />
          <meshStandardMaterial color="#b8c0c8" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.03, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.035, 0.06, 12]} />
          <meshStandardMaterial color="#b8c0c8" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, len + 0.01, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.03, 20]} />
          <meshStandardMaterial color="#a9b2ba" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, len + 0.12, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.22, 20]} />
          <meshStandardMaterial color="#c79a3a" metalness={0.7} roughness={0.3} />
        </mesh>
        {slot.label && <Label text={slot.label} y={len + 0.65} />}
      </group>
    );
  }
  const [w, h, dd] = FACES[setup.face].size.map((v) => v / 10);
  return (
    <group position={[slot.x, SAND_TOP + LIFT, 0]} ref={g}>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, dd]} />
        <meshStandardMaterial color="#ffffff" map={brick} roughness={0.85} />
      </mesh>
      <lineSegments position={[0, h / 2, 0]}>
        <edgesGeometry args={[new BoxGeometry(w, h, dd)]} />
        <lineBasicMaterial color="#6e2a17" />
      </lineSegments>
      {Array.from({ length: setup.extra }, (_, i) => (
        <WeightDisc key={i} y={h + i * 0.21} />
      ))}
      {slot.label && <Label text={slot.label} y={h + setup.extra * 0.21 + 0.45} />}
    </group>
  );
}

function Tray() {
  const sand = useMemo(sandTexture, []);
  const edges = useMemo(() => new EdgesGeometry(new BoxGeometry(TRAY_W, 1.0, TRAY_D)), []);
  return (
    <group>
      <mesh position={[0, SAND_TOP / 2, 0]}>
        <boxGeometry args={[TRAY_W - 0.06, SAND_TOP, TRAY_D - 0.06]} />
        <meshStandardMaterial color="#ffffff" map={sand} roughness={1} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[TRAY_W, 1.0, TRAY_D]} />
        <meshPhysicalMaterial color="#d9f4f4" transparent opacity={0.16} roughness={0.05} depthWrite={false} />
      </mesh>
      <lineSegments geometry={edges} position={[0, 0.5, 0]}>
        <lineBasicMaterial color="#9fc9cc" />
      </lineSegments>
    </group>
  );
}

/** A scale in millimetres on the front of the tray, from the sand's top down. */
function Ruler() {
  const tex = useMemo(
    () =>
      canvasTexture(64, 512, (g) => {
        g.fillStyle = '#fbf7e8';
        g.fillRect(0, 0, 64, 512);
        g.fillStyle = '#2b3440';
        for (let mm = 0; mm <= 60; mm++) {
          const y = 12 + mm * 8;
          g.fillRect(0, y, mm % 10 === 0 ? 40 : mm % 5 === 0 ? 28 : 16, 2);
        }
        g.font = '700 22px system-ui, sans-serif';
        for (let mm = 10; mm <= 60; mm += 10) g.fillText(String(mm), 32, 12 + mm * 8 + 8);
      }),
    [],
  );
  // 60 mm from the sand's top = 0.6 units; the texture's mark 0 is 12 px from its top (of 512 px over 0.64 + 0.04)
  const H = 512 / 8 / 100;
  return (
    <mesh position={[-TRAY_W / 2 - 0.2, SAND_TOP - H / 2 + 12 / 8 / 100, TRAY_D / 2 + 0.02]}>
      <planeGeometry args={[0.32, H]} />
      <meshStandardMaterial map={tex} roughness={0.8} />
    </mesh>
  );
}

function Bench() {
  const wood = useMemo(() => {
    const t = woodTexture('#c99a63', '#7a5230');
    t.repeat.set(2, 2);
    return t;
  }, []);
  return (
    <group>
      <mesh position={[0, -0.2, 2]}>
        <boxGeometry args={[16, 0.4, 10]} />
        <meshStandardMaterial color="#ffffff" map={wood} roughness={0.7} />
      </mesh>
      <mesh position={[0, -4.4, 2.2]}>
        <boxGeometry args={[15.4, 8, 9.4]} />
        <meshStandardMaterial color="#e8eef0" roughness={0.8} />
      </mesh>
      {[-5, 0, 5].map((x) => (
        <mesh key={x} position={[x, -1.6, 6.92]}>
          <boxGeometry args={[1.4, 0.16, 0.12]} />
          <meshStandardMaterial color="#9aa7ad" metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function Flask({ x, color, h = 1 }: { x: number; color: string; h?: number }) {
  return (
    <group position={[x, 0, 0]} scale={[h, h, h]}>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.13, 0.42, 0.7, 24, 1, true]} />
        <meshPhysicalMaterial color="#e6fbff" transparent opacity={0.3} roughness={0.05} depthWrite={false} side={2} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.24, 0.4, 0.38, 24]} />
        <meshStandardMaterial color={color} transparent opacity={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.32, 16, 1, true]} />
        <meshPhysicalMaterial color="#e6fbff" transparent opacity={0.3} roughness={0.05} depthWrite={false} side={2} />
      </mesh>
    </group>
  );
}

function Room({ board }: { board: string[] }) {
  const boardTex = useMemo(() => boardTexture(board), [board]);
  useEffect(() => () => boardTex.dispose(), [boardTex]);
  const win = useMemo(windowTexture, []);
  const shelfWood = useMemo(() => woodTexture('#b88a55', '#6e4826'), []);
  return (
    <group>
      {/* back wall and floor */}
      <mesh position={[0, 3, -5]}>
        <planeGeometry args={[60, 30]} />
        <meshStandardMaterial color="#e6efec" roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.45, -4.98]}>
        <planeGeometry args={[60, 0.5]} />
        <meshStandardMaterial color="#9cc7bf" roughness={0.9} />
      </mesh>
      {/* chalkboard */}
      <group position={[-3.6, 3.5, -4.9]}>
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[6.4, 3.9, 0.12]} />
          <meshStandardMaterial color="#9a7146" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[6, 3.5]} />
          <meshStandardMaterial map={boardTex} roughness={0.95} />
        </mesh>
      </group>
      {/* window */}
      <group position={[5.4, 3.75, -4.9]}>
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[4.4, 4.2, 0.12]} />
          <meshStandardMaterial color="#f8fbfb" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[3.9, 3.7]} />
          <meshBasicMaterial map={win} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <boxGeometry args={[0.14, 3.7, 0.06]} />
          <meshStandardMaterial color="#f8fbfb" />
        </mesh>
        <mesh position={[0, 0.2, 0.08]}>
          <boxGeometry args={[3.9, 0.14, 0.06]} />
          <meshStandardMaterial color="#f8fbfb" />
        </mesh>
      </group>
      {/* shelf with flasks under the window */}
      <group position={[5.4, 1.25, -4.6]}>
        <mesh>
          <boxGeometry args={[4.6, 0.14, 0.7]} />
          <meshStandardMaterial color="#ffffff" map={shelfWood} roughness={0.7} />
        </mesh>
        <group position={[0, 0.07, 0]}>
          <Flask x={-1.5} color="#4fb6e8" />
          <Flask x={-0.5} color="#f2a33a" h={0.8} />
          <Flask x={0.5} color="#6fd19a" h={1.1} />
          <Flask x={1.5} color="#e86f8a" h={0.75} />
        </group>
      </group>
    </group>
  );
}

/** Menti in a white lab coat with safety goggles, behind the bench on the right, looking at the tray. */
/** Spare weights and the nail lying on the bench (only the ones not in the tray). */
function Spares({ weights }: { weights: number }) {
  return (
    <group position={[-4.6, 0, 1.6]}>
      {Array.from({ length: weights }, (_, i) => (
        <WeightDisc key={i} y={i * 0.21} />
      ))}
    </group>
  );
}

function Clock() {
  useFrame((_, dt) => {
    runtime.time += Math.min(dt, 0.1);
  });
  return null;
}

function CameraAim() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  useEffect(() => {
    // far enough that Menti, the tray and the spare weights (about 11 units wide) fit the canvas's width
    const aspect = size.width / Math.max(1, size.height);
    const half = Math.tan(((38 / 2) * Math.PI) / 180);
    const d = Math.max(9, 5.6 / (half * aspect), 3.2 / half);
    camera.position.set(0.5, 1.6 + d * 0.36, d);
    camera.lookAt(0, 0.05, -0.8);
  }, [camera, size]);
  return null;
}

export default function LabScene({
  kind = 'sand',
  station = null,
  air = null,
  flow = null,
  slots,
  board,
  spareWeights,
  dpr,
  mood = 'idle',
}: {
  kind?: 'sand' | 'liquid' | 'daily' | 'air' | 'buoy' | 'arch' | 'flow';
  /** mission 4: which experiment is on the bench */
  air?: AirKind | null;
  /** mission 7: which experiment is on the bench */
  flow?: FlowKind | null;
  /** mission 3: the station on the bench (null: a small model of each, while the student chooses) */
  station?: StationId | null;
  slots: Slot[];
  board: string[];
  spareWeights: number;
  dpr: number;
  mood?: LabMood;
}) {
  const boardKey = useMemo(() => board, [board.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Canvas data-testid="lab-canvas" dpr={dpr} camera={{ fov: 38, near: 0.1, far: 120 }} gl={{ antialias: true }} onCreated={({ scene }) => (scene.background = new Color('#dfeae7'))}>
      <Clock />
      <CameraAim />
      <hemisphereLight args={['#ffffff', '#b9c7c3', 1.6]} />
      <directionalLight position={[4, 9, 6]} intensity={1.6} />
      <directionalLight position={[-6, 4, 3]} intensity={0.5} color="#dff3ff" />
      <Room board={boardKey} />
      <Bench />
      {kind === 'sand' && (
        <>
          <Tray />
          <Ruler />
          <Spares weights={spareWeights} />
        </>
      )}
      {kind === 'daily' ? (
        <Stations station={station} slots={slots} />
      ) : kind === 'air' ? (
        <AirBench kind={air ?? 'torricelli'} slots={slots} />
      ) : kind === 'buoy' ? (
        <BuoyBench slots={slots} />
      ) : kind === 'arch' ? (
        <ArchBench slots={slots} />
      ) : kind === 'flow' ? (
        <FlowBench kind={flow ?? 'hortum'} slots={slots} />
      ) : (
        slots.map((s) => <SlotObject key={s.key} slot={s} />)
      )}
      <group position={[5.0, 0, -2.2]} rotation={[0, -0.34, 0]} scale={[2.2, 2.2, 2.2]}>
        <LabMenti mood={mood} />
      </group>
    </Canvas>
  );
}
