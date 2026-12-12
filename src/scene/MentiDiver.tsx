/**
 * Menti 2 (Oyun Aşaması 2 sample): Menti in a diving suit, swimming through the blood.
 * Glass helmet with a teal neck ring and a small head lamp, a backpack with two thrusters that glow
 * brighter when going faster, flippers on the hooves, and the tail. Body lying forward (+z).
 * Built from simple shapes like Menti 1; same head (src/scene/menti-parts.tsx).
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import { runtime } from '../game/runtime';
import { Arm, bodyTexture, M, MentiHead3D, Part } from './menti-parts';

export function MentiDiver() {
  const body = useRef<Group>(null);
  const legs = useRef<(Group | null)[]>([]);
  const arms = useRef<(Group | null)[]>([]);
  const tail = useRef<Group>(null);
  const glows = useRef<(Mesh | null)[]>([]);
  const skin = useMemo(bodyTexture, []);

  useFrame(() => {
    const t = runtime.time;
    const fast = Math.min(1, runtime.speed / 14);
    if (body.current) {
      body.current.position.y = Math.sin(t * 1.8) * 0.03;
      body.current.rotation.z = Math.sin(t * 0.9) * 0.04;
    }
    // flutter kick, faster when boosting
    const kick = t * (5 + 5 * fast);
    legs.current.forEach((g, i) => {
      if (g) g.rotation.x = -Math.PI / 2 + 0.1 + 0.28 * Math.sin(kick + i * Math.PI);
    });
    arms.current.forEach((g, i) => {
      if (g) g.rotation.z = (i === 0 ? 1 : -1) * (0.75 + 0.08 * Math.sin(t * 1.6 + i));
    });
    if (tail.current) tail.current.rotation.y = Math.sin(t * 3.1) * 0.35;
    const k = 0.7 + runtime.speed / 14;
    glows.current.forEach((g) => g && g.scale.set(k, k, k * 1.6));
  });

  return (
    <group ref={body}>
      {/* body lying forward, with the light belly and white spots painted on */}
      <Part color="#ffffff" map={skin} position={[0, 0, -0.22]} scale={[0.36, 0.31, 0.6]} />
      {/* harness straps */}
      {[0.02, -0.46].map((z, i) => (
        <mesh key={`strap${i}`} position={[0, 0, z]} scale={[1, 0.86, 1]}>
          <torusGeometry args={[i === 0 ? 0.335 : 0.322, 0.032, 8, 32]} />
          <meshStandardMaterial color={M.teal} roughness={0.5} />
        </mesh>
      ))}
      {/* backpack with two thrusters */}
      <Part color={M.teal} position={[0, 0.33, -0.3]} scale={[0.24, 0.1, 0.3]} roughness={0.4} metalness={0.2} />
      <mesh position={[0, 0.43, -0.28]}>
        <boxGeometry args={[0.3, 0.02, 0.26]} />
        <meshStandardMaterial color={M.glow} emissive={M.glow} emissiveIntensity={1.4} />
      </mesh>
      {[-1, 1].map((sx, i) => (
        <group key={`jet${sx}`} position={[0.15 * sx, 0.33, -0.62]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.085, 0.11, 0.24, 18]} />
            <meshStandardMaterial color={M.tealDark} roughness={0.4} metalness={0.3} />
          </mesh>
          <mesh
            ref={(m) => {
              glows.current[i] = m;
            }}
            position={[0, 0, -0.16]}
          >
            <sphereGeometry args={[0.08, 14, 10]} />
            <meshStandardMaterial color="#9ff3ff" emissive="#7fe7ff" emissiveIntensity={3.2} />
          </mesh>
        </group>
      ))}
      {/* arms reaching forward like swimming */}
      {[-1, 1].map((sx, i) => (
        <group key={`arm${sx}`} position={[0.27 * sx, 0.0, 0.16]} rotation={[Math.PI / 2 - 0.25, 0, 0]}>
          <group
            ref={(g) => {
              arms.current[i] = g;
            }}
          >
            <Arm length={0.44} />
          </group>
        </group>
      ))}
      {/* legs trailing behind, with flippers */}
      {[-1, 1].map((sx, i) => (
        <group
          key={`leg${sx}`}
          ref={(g) => {
            legs.current[i] = g;
          }}
          position={[0.15 * sx, -0.08, -0.7]}
        >
          <Part color={M.body} position={[0, 0.16, 0]} scale={[0.1, 0.2, 0.1]} />
          <Part color={M.white} position={[0, 0.36, 0]} scale={[0.095, 0.07, 0.095]} roughness={0.4} />
          <Part color={M.teal} position={[0, 0.52, 0.02]} scale={[0.11, 0.17, 0.025]} roughness={0.5} />
        </group>
      ))}
      {/* tail with its tuft */}
      <group ref={tail} position={[0, 0.12, -0.8]}>
        <mesh position={[0, 0.06, -0.14]} rotation={[-1.1, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.03, 0.32, 8]} />
          <meshStandardMaterial color={M.body} roughness={0.6} />
        </mesh>
        <Part color={M.hair} position={[0, 0.13, -0.3]} scale={[0.07, 0.06, 0.08]} />
      </group>
      {/* head, a little raised to look ahead */}
      <group position={[0, 0.14, 0.52]} rotation={[-0.12, 0, 0]}>
        <MentiHead3D />
      </group>
      {/* helmet: glass bubble, a shine, the neck ring and a lamp */}
      <mesh position={[0, 0.15, 0.55]}>
        <sphereGeometry args={[0.55, 32, 24]} />
        <meshStandardMaterial color="#bfefff" transparent opacity={0.12} roughness={0.05} depthWrite={false} />
      </mesh>
      <mesh position={[-0.2, 0.48, 0.78]} rotation={[-0.7, -0.3, 0.4]} scale={[0.12, 0.05, 0.02]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.06, 0.13]} rotation={[0.25, 0, 0]}>
        <torusGeometry args={[0.36, 0.07, 12, 40]} />
        <meshStandardMaterial color={M.teal} roughness={0.35} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.06, 0.2]} rotation={[0.25, 0, 0]}>
        <torusGeometry args={[0.37, 0.016, 8, 40]} />
        <meshStandardMaterial color={M.glow} emissive={M.glow} emissiveIntensity={2.4} />
      </mesh>
      <mesh position={[0, 0.67, 0.6]} rotation={[0.9, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.05, 0.05, 14]} />
        <meshStandardMaterial color="#fff4d6" emissive="#fff0c8" emissiveIntensity={2.2} />
      </mesh>
      {/* soft lights so Menti is visible from the front and from behind */}
      <pointLight position={[0, 0.45, 1.25]} color="#cfefff" intensity={0.6} distance={2.4} decay={2} />
      <pointLight position={[0, 0.95, -1.3]} color="#cfefff" intensity={1.4} distance={3} decay={2} />
    </group>
  );
}
