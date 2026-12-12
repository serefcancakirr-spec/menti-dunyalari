/**
 * Menti 1: Menti in the micro capsule, built from simple 3D shapes (no model file).
 * Oyun Aşaması 2: the head now has the white blaze and cheek patches of the drawing, blinking eyes,
 * dark-blue outlines, and arms holding a control handle. The model faces +z (forward along the vessel).
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import { runtime } from '../game/runtime';
import { Arm, M, MentiHead3D, Part } from './menti-parts';

export function MentiCapsule() {
  const head = useRef<Group>(null);
  const glow = useRef<Mesh>(null);
  useFrame(() => {
    const t = runtime.time;
    if (head.current) {
      head.current.rotation.y = Math.sin(t * 0.7) * 0.12;
      head.current.position.y = 0.03 + Math.sin(t * 2.1) * 0.015;
    }
    if (glow.current) {
      const k = 0.75 + runtime.speed / 16;
      glow.current.scale.set(k, k, k * 1.4);
    }
  });
  return (
    <group>
      {/* shoulders, scarf and bell */}
      <Part color={M.body} position={[0, -0.42, -0.06]} scale={[0.37, 0.2, 0.3]} />
      <mesh position={[0, -0.23, 0.0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.235, 0.06, 10, 28]} />
        <meshStandardMaterial color={M.scarf} roughness={0.7} />
      </mesh>
      <Part color={M.bell} position={[0, -0.33, 0.24]} scale={[0.055, 0.055, 0.055]} metalness={0.6} roughness={0.25} />
      {/* arms to the control handle */}
      {[-1, 1].map((sx) => (
        <group key={`arm${sx}`} position={[0.27 * sx, -0.42, 0.06]} rotation={[Math.PI / 2 - 0.05, 0, 0.33 * sx]}>
          <Arm length={0.4} />
        </group>
      ))}
      <mesh position={[0, -0.43, 0.46]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.024, 0.024, 0.42, 10]} />
        <meshStandardMaterial color={M.teal} roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, -0.56, 0.46]}>
        <cylinderGeometry args={[0.03, 0.05, 0.26, 10]} />
        <meshStandardMaterial color={M.tealDark} roughness={0.4} />
      </mesh>
      {/* head */}
      <group ref={head} position={[0, 0.03, 0.08]}>
        <MentiHead3D />
      </group>
      {/* glass shell */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.64, 0.72, 10, 28]} />
        <meshStandardMaterial color="#bfefff" transparent opacity={0.13} roughness={0.08} metalness={0} depthWrite={false} />
      </mesh>
      {/* frame ring with a glowing line */}
      <mesh position={[0, 0, -0.18]}>
        <torusGeometry args={[0.655, 0.07, 12, 48]} />
        <meshStandardMaterial color={M.teal} metalness={0.2} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, -0.08]}>
        <torusGeometry args={[0.66, 0.018, 8, 48]} />
        <meshStandardMaterial color={M.glow} emissive={M.glow} emissiveIntensity={2.6} />
      </mesh>
      {/* engine */}
      <mesh position={[0, 0, -1.02]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.4, 0.34, 24]} />
        <meshStandardMaterial color={M.tealDark} metalness={0.2} roughness={0.4} />
      </mesh>
      <mesh ref={glow} position={[0, 0, -1.22]}>
        <sphereGeometry args={[0.2, 16, 12]} />
        <meshStandardMaterial color="#9ff3ff" emissive="#7fe7ff" emissiveIntensity={3.2} />
      </mesh>
      {/* small fins */}
      {[-1, 1].map((sx) => (
        <mesh key={`f${sx}`} position={[0.62 * sx, 0, -0.78]} rotation={[0, 0.25 * sx, 0]}>
          <boxGeometry args={[0.28, 0.05, 0.42]} />
          <meshStandardMaterial color={M.teal} metalness={0.2} roughness={0.4} />
        </mesh>
      ))}
      {/* soft light inside the capsule so Menti is always visible */}
      <pointLight position={[0, 0.5, 0.6]} color="#cfefff" intensity={1.1} distance={2} decay={2} />
    </group>
  );
}
