/**
 * Shared 3D parts of Menti (Oyun Aşaması 2): the head with the white blaze and cheek patches painted
 * on, blinking eyes, ears, horns and hair tuft, and an arm. Every part gets a thin dark-blue outline
 * (the colour of the lines in Menti's drawing), made by drawing the part again slightly larger and
 * inside out ("inverted hull"). No model files: only simple shapes, so it loads instantly.
 * The head faces +z, its centre is the origin.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BackSide,
  CanvasTexture,
  CapsuleGeometry,
  ConeGeometry,
  SRGBColorSpace,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
  type Group,
  MeshBasicMaterial,
  type Texture,
} from 'three';
import { eyeOpen } from '../game/looks';
import { runtime } from '../game/runtime';

export const M = {
  line: '#1d3566',
  body: '#8cc4ea',
  light: '#c6dcf6',
  muzzle: '#c9d6f3',
  white: '#ffffff',
  horn: '#efe2c2',
  hair: '#3f76c4',
  scarf: '#9cc6ee',
  bell: '#b7cbe6',
  teal: '#2c6866',
  tealDark: '#24504f',
  glow: '#5be0dc',
};

type V3 = [number, number, number];

export const SPHERE = new SphereGeometry(1, 32, 22);
const SMALL_SPHERE = new SphereGeometry(1, 14, 10);
const CONE = new ConeGeometry(1, 1, 16);
const SMILE = new TorusGeometry(0.045, 0.009, 6, 16, Math.PI);
const OUTLINE_WIDTH = 0.016;
let outline: MeshBasicMaterial | null = null;
export function outlineMaterial(): MeshBasicMaterial {
  if (!outline) outline = new MeshBasicMaterial({ color: M.line, side: BackSide });
  return outline;
}

/**
 * One shape with its outline. `size` = the shape's own half-size on each axis before scaling
 * (1 for the unit sphere), so the outline has the same thickness on big and small parts.
 */
export function Part({
  geometry = SPHERE,
  size = [1, 1, 1],
  color,
  position,
  rotation,
  scale = [1, 1, 1],
  line = true,
  roughness = 0.55,
  metalness = 0,
  map,
  emissive,
  emissiveIntensity = 0,
}: {
  geometry?: BufferGeometry;
  size?: V3;
  color: string;
  position?: V3;
  rotation?: V3;
  scale?: V3;
  line?: boolean;
  roughness?: number;
  metalness?: number;
  map?: Texture;
  emissive?: string;
  emissiveIntensity?: number;
}) {
  const o: V3 = [0, 1, 2].map((i) => 1 + OUTLINE_WIDTH / Math.max(0.01, size[i] * scale[i])) as V3;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geometry}>
        <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} map={map} emissive={emissive} emissiveIntensity={emissiveIntensity} />
      </mesh>
      {line && <mesh geometry={geometry} material={outlineMaterial()} scale={o} />}
    </group>
  );
}

/**
 * A texture for a sphere: the body colour with white marks. A sphere's picture is wrapped around it:
 * the left/right of the picture goes around (the front, +z, is at one quarter), top to bottom goes
 * from the top of the head to the chin. Marks near the top are drawn wider so they look even.
 */
function paint(draw: (g: CanvasRenderingContext2D, W: number, H: number) => void): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  draw(g, c.width, c.height);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** canvas x for a direction around the sphere (0 = straight ahead, positive = to Menti's left, +x) */
const xAt = (W: number, angle: number) => W * (0.25 + angle / (2 * Math.PI));
const yAt = (H: number, fromTop: number) => (H * fromTop) / Math.PI;

function headTexture(): CanvasTexture {
  return paint((g, W, H) => {
    g.fillStyle = M.body;
    g.fillRect(0, 0, W, H);
    g.fillStyle = M.white;
    // white blaze: from the hair tuft down between the eyes, narrowing
    g.beginPath();
    const steps = 24;
    const top = 0.32;
    const bottom = 1.32;
    const width = (th: number) => 0.2 - 0.15 * ((th - top) / (bottom - top));
    for (let i = 0; i <= steps; i++) {
      const th = top + ((bottom - top) * i) / steps;
      const half = width(th) / Math.max(0.25, Math.sin(th));
      const x = xAt(W, -half / 2);
      if (i === 0) g.moveTo(x, yAt(H, th));
      else g.lineTo(x, yAt(H, th));
    }
    for (let i = steps; i >= 0; i--) {
      const th = top + ((bottom - top) * i) / steps;
      const half = width(th) / Math.max(0.25, Math.sin(th));
      g.lineTo(xAt(W, half / 2), yAt(H, th));
    }
    g.closePath();
    g.fill();
    // cheek patches (a bigger one on Menti's right, a small one on the left, like the drawing)
    g.beginPath();
    g.ellipse(xAt(W, -0.62), yAt(H, 1.78), 15, 19, 0.3, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(xAt(W, 0.66), yAt(H, 1.9), 8, 10, -0.3, 0, Math.PI * 2);
    g.fill();
  });
}

/** Body texture: blue with a light belly (bottom) and white spots on the sides. */
export function bodyTexture(): CanvasTexture {
  return paint((g, W, H) => {
    g.fillStyle = M.body;
    g.fillRect(0, 0, W, H);
    const belly = g.createLinearGradient(0, H * 0.62, 0, H * 0.72);
    belly.addColorStop(0, M.body);
    belly.addColorStop(1, M.light);
    g.fillStyle = belly;
    g.fillRect(0, H * 0.62, W, H * 0.38);
    g.fillStyle = M.white;
    const spot = (angle: number, th: number, rx: number, ry: number) => {
      g.beginPath();
      g.ellipse(xAt(W, angle), yAt(H, th), rx, ry, 0.4, 0, Math.PI * 2);
      g.fill();
    };
    spot(Math.PI / 2 + 0.3, 1.3, 22, 15);
    spot(Math.PI * 1.5 - 0.5, 1.55, 18, 13);
    spot(Math.PI - 0.3, 1.05, 14, 10);
  });
}

function Eye({ side }: { side: number }) {
  return (
    <>
      <Part color={M.white} position={[0, 0, 0]} scale={[0.072, 0.088, 0.04]} roughness={0.25} />
      <mesh geometry={SMALL_SPHERE} position={[0.006 * side, -0.005, 0.03]} scale={[0.04, 0.046, 0.02]}>
        <meshStandardMaterial color={M.line} roughness={0.2} />
      </mesh>
      <mesh geometry={SMALL_SPHERE} position={[0.018, 0.022, 0.048]} scale={0.013}>
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </>
  );
}

/** Menti's head. `blink` false = eyes always open. */
export function MentiHead3D({ blink = true }: { blink?: boolean }) {
  const map = useMemo(headTexture, []);
  const eyes = useRef<Group>(null);
  useFrame(() => {
    if (eyes.current) eyes.current.scale.y = blink ? eyeOpen(runtime.time) : 1;
  });
  return (
    <group>
      {/* ears (behind the horns), with a light inside */}
      {[-1, 1].map((sx) => (
        <group key={`ear${sx}`} position={[0.36 * sx, 0.07, -0.03]} rotation={[0, 0.15 * sx, -0.3 * sx]}>
          <Part color={M.body} scale={[0.16, 0.06, 0.09]} />
          <Part color={M.light} line={false} position={[0.02 * sx, 0.002, 0.03]} scale={[0.11, 0.04, 0.06]} />
        </group>
      ))}
      {/* horns pointing out and up */}
      {[-1, 1].map((sx) => (
        <Part key={`horn${sx}`} geometry={CONE} size={[1, 0.5, 1]} color={M.horn} position={[0.2 * sx, 0.27, 0.02]} rotation={[0.15, 0, -0.75 * sx]} scale={[0.05, 0.2, 0.05]} />
      ))}
      {/* head: a little wider than tall, with the white blaze and cheek patches painted on */}
      <Part color="#ffffff" map={map} scale={[0.36, 0.31, 0.32]} />
      {/* hair tuft */}
      {[
        [-0.05, 0.295, 0.1],
        [0, 0.33, 0.115],
        [0.05, 0.295, 0.1],
      ].map((p, i) => (
        <Part key={`hair${i}`} color={M.hair} position={p as V3} scale={[0.05, 0.05, 0.05]} />
      ))}
      {/* brows */}
      {[-1, 1].map((sx) => (
        <mesh key={`brow${sx}`} geometry={SMALL_SPHERE} position={[0.125 * sx, 0.185, 0.265]} rotation={[0, 0, 0.18 * sx]} scale={[0.05, 0.012, 0.02]}>
          <meshStandardMaterial color={M.line} roughness={0.5} />
        </mesh>
      ))}
      {/* eyes (they blink by getting flat) */}
      <group ref={eyes} position={[0, 0.075, 0]}>
        {[-1, 1].map((sx) => (
          <group key={`eye${sx}`} position={[0.118 * sx, 0, 0.278]} rotation={[0, 0.38 * sx, 0]}>
            <Eye side={sx} />
          </group>
        ))}
      </group>
      {/* muzzle, nostrils and a small smile */}
      <Part color={M.muzzle} position={[0, -0.11, 0.24]} scale={[0.25, 0.15, 0.15]} roughness={0.45} />
      {[-1, 1].map((sx) => (
        <mesh key={`nose${sx}`} geometry={SMALL_SPHERE} position={[0.075 * sx, -0.07, 0.374]} scale={[0.02, 0.028, 0.012]}>
          <meshStandardMaterial color={M.line} roughness={0.5} />
        </mesh>
      ))}
      <mesh geometry={SMILE} position={[0, -0.14, 0.378]} rotation={[-0.35, 0, Math.PI]}>
        <meshStandardMaterial color={M.line} roughness={0.5} />
      </mesh>
    </group>
  );
}

const ARM = new CapsuleGeometry(0.065, 0.3, 6, 12);

/**
 * An arm from the shoulder (the group's origin) along +y of the group, with a white hand.
 * Turn the group so +y points where the arm should go.
 */
export function Arm({ length = 0.42 }: { length?: number }) {
  const k = length / 0.42;
  return (
    <>
      <Part geometry={ARM} size={[0.065, 0.215, 0.065]} color={M.body} position={[0, 0.2 * k, 0]} scale={[1, k, 1]} />
      <Part color={M.white} position={[0, 0.42 * k, 0]} scale={[0.075, 0.075, 0.075]} roughness={0.4} />
    </>
  );
}
