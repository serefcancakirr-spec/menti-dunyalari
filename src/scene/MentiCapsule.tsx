/**
 * Menti in the micro capsule, built from simple 3D shapes (no model file).
 * Colours and proportions come from Menti's drawing (src/menti/menti-art.tsx): blue head,
 * light muzzle, cream horns, blue ears and hair tuft, the scarf and the bell.
 * The model faces +z (forward along the vessel).
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import { runtime } from '../game/runtime';

const M = {
  line: '#1d3566',
  body: '#8cc4ea',
  muzzle: '#c9d6f3',
  horn: '#efe2c2',
  hair: '#3f76c4',
  scarf: '#9cc6ee',
  bell: '#b7cbe6',
};

function MentiHead() {
  return (
    <group>
      {/* shoulders, scarf and bell */}
      <mesh position={[0, -0.4, -0.06]} scale={[1.15, 0.62, 0.95]}>
        <sphereGeometry args={[0.32, 24, 16]} />
        <meshStandardMaterial color={M.body} roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.21, 0.0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.235, 0.06, 10, 28]} />
        <meshStandardMaterial color={M.scarf} roughness={0.7} />
      </mesh>
      <mesh position={[0, -0.31, 0.24]}>
        <sphereGeometry args={[0.055, 14, 10]} />
        <meshStandardMaterial color={M.bell} metalness={0.6} roughness={0.25} />
      </mesh>
      {/* head */}
      <mesh position={[0, 0.03, 0.08]}>
        <sphereGeometry args={[0.33, 28, 20]} />
        <meshStandardMaterial color={M.body} roughness={0.55} />
      </mesh>
      {/* muzzle and nostrils */}
      <mesh position={[0, -0.1, 0.33]} scale={[1.25, 0.82, 0.8]}>
        <sphereGeometry args={[0.2, 24, 16]} />
        <meshStandardMaterial color={M.muzzle} roughness={0.5} />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh key={`n${sx}`} position={[0.075 * sx, -0.08, 0.49]} scale={[1, 1.25, 0.6]}>
          <sphereGeometry args={[0.028, 10, 8]} />
          <meshStandardMaterial color={M.line} roughness={0.6} />
        </mesh>
      ))}
      {/* eyes */}
      {[-1, 1].map((sx) => (
        <group key={`e${sx}`} position={[0.13 * sx, 0.11, 0.33]}>
          <mesh>
            <sphereGeometry args={[0.085, 16, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.3} />
          </mesh>
          <mesh position={[0.005 * sx, 0, 0.06]}>
            <sphereGeometry args={[0.046, 14, 10]} />
            <meshStandardMaterial color={M.line} roughness={0.25} />
          </mesh>
          <mesh position={[0.02 * sx + 0.012, 0.022, 0.098]}>
            <sphereGeometry args={[0.014, 8, 6]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.6} />
          </mesh>
        </group>
      ))}
      {/* horns */}
      {[-1, 1].map((sx) => (
        <mesh key={`h${sx}`} position={[0.19 * sx, 0.36, 0.04]} rotation={[0, 0, -0.45 * sx]}>
          <coneGeometry args={[0.055, 0.2, 14]} />
          <meshStandardMaterial color={M.horn} roughness={0.5} />
        </mesh>
      ))}
      {/* ears */}
      {[-1, 1].map((sx) => (
        <mesh key={`r${sx}`} position={[0.36 * sx, 0.16, 0.02]} rotation={[0, 0, 0.35 * sx]} scale={[1.6, 0.6, 0.95]}>
          <sphereGeometry args={[0.1, 16, 10]} />
          <meshStandardMaterial color={M.body} roughness={0.6} />
        </mesh>
      ))}
      {/* hair tuft */}
      {[-0.06, 0, 0.06].map((x, i) => (
        <mesh key={`t${i}`} position={[x, 0.355 + (i === 1 ? 0.03 : 0), 0.16]}>
          <sphereGeometry args={[0.055, 12, 8]} />
          <meshStandardMaterial color={M.hair} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

export function MentiCapsule() {
  const head = useRef<Group>(null);
  const glow = useRef<Mesh>(null);
  useFrame(() => {
    const t = runtime.time;
    if (head.current) {
      head.current.rotation.y = Math.sin(t * 0.7) * 0.12;
      head.current.position.y = Math.sin(t * 2.1) * 0.015;
    }
    if (glow.current) {
      const k = 0.75 + runtime.speed / 16;
      glow.current.scale.set(k, k, k * 1.4);
    }
  });
  return (
    <group>
      <group ref={head}>
        <MentiHead />
      </group>
      {/* glass shell */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.64, 0.72, 10, 28]} />
        <meshStandardMaterial color="#bfefff" transparent opacity={0.13} roughness={0.08} metalness={0} depthWrite={false} />
      </mesh>
      {/* frame ring with a glowing line */}
      <mesh position={[0, 0, -0.18]}>
        <torusGeometry args={[0.655, 0.07, 12, 48]} />
        <meshStandardMaterial color="#2c6866" metalness={0.2} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, -0.08]}>
        <torusGeometry args={[0.66, 0.018, 8, 48]} />
        <meshStandardMaterial color="#5be0dc" emissive="#5be0dc" emissiveIntensity={2.6} />
      </mesh>
      {/* engine */}
      <mesh position={[0, 0, -1.02]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.4, 0.34, 24]} />
        <meshStandardMaterial color="#24504f" metalness={0.2} roughness={0.4} />
      </mesh>
      <mesh ref={glow} position={[0, 0, -1.22]}>
        <sphereGeometry args={[0.2, 16, 12]} />
        <meshStandardMaterial color="#9ff3ff" emissive="#7fe7ff" emissiveIntensity={3.2} />
      </mesh>
      {/* small fins */}
      {[-1, 1].map((sx) => (
        <mesh key={`f${sx}`} position={[0.62 * sx, 0, -0.78]} rotation={[0, 0.25 * sx, 0]}>
          <boxGeometry args={[0.28, 0.05, 0.42]} />
          <meshStandardMaterial color="#2c6866" metalness={0.2} roughness={0.4} />
        </mesh>
      ))}
      {/* soft light inside the capsule so Menti is always visible */}
      <pointLight position={[0, 0.5, 0.6]} color="#cfefff" intensity={1.1} distance={2} decay={2} />
    </group>
  );
}
