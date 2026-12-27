/**
 * Menti in the laboratory (Oyun Aşaması 9, redrawn at the teacher's request "Menti oyun içinde çok kötü duruyor"):
 * a whole standing Menti like the drawing — round blue body with the light belly, short legs with dark hooves, a tail,
 * the scarf and bell — wearing an open white lab coat (lapels, pocket with a pen, sleeves), safety goggles pushed up
 * on the forehead, and a clipboard. Faces the student and turns to the tray. Moods: `idle` (points at the tray),
 * `watch` (leans and looks at the tray while a measurement runs), `happy` (hops with both arms up).
 * Feet at y = 0, faces +z. Only simple shapes (no model files).
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, CapsuleGeometry, CylinderGeometry, DoubleSide, type Group, Shape, ShapeGeometry } from 'three';
import { runtime } from '../game/runtime';
import { bodyTexture, M, MentiHead3D, Part } from '../scene/menti-parts';

export type LabMood = 'idle' | 'watch' | 'happy';

const LEG = new CapsuleGeometry(0.075, 0.12, 6, 12);
const SLEEVE = new CapsuleGeometry(0.07, 0.2, 6, 12);
const HOOF = new CylinderGeometry(0.085, 0.095, 0.07, 16);
const COAT = new CylinderGeometry(0.3, 0.39, 0.5, 28);
const COAT_TOP = new CylinderGeometry(0.2, 0.3, 0.12, 28);
const LENS = new CylinderGeometry(0.068, 0.068, 0.05, 20);
const BOX = new BoxGeometry(1, 1, 1);
const HALF: [number, number, number] = [0.5, 0.5, 0.5];
const COAT_WHITE = '#fbfdfd';
const HOOF_COLOR = '#2f416a';

/** the V-shaped opening of the coat: the blue body shows through (a flat triangle on the coat's front) */
function openingShape(grow = 0) {
  const s = new Shape();
  s.moveTo(-0.12 - grow, 0.19 + grow * 0.5);
  s.lineTo(0.12 + grow, 0.19 + grow * 0.5);
  s.lineTo(0, -0.17 - grow * 1.6);
  s.closePath();
  return new ShapeGeometry(s);
}

/** An arm in a coat sleeve with a white hand, from the shoulder (origin) along +y. */
function SleeveArm({ children }: { children?: React.ReactNode }) {
  return (
    <>
      <Part geometry={SLEEVE} size={[0.07, 0.17, 0.07]} color={COAT_WHITE} position={[0, 0.16, 0]} />
      <mesh position={[0, 0.3, 0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.068, 0.018, 8, 20]} />
        <meshStandardMaterial color={M.scarf} roughness={0.6} />
      </mesh>
      <Part color={M.white} position={[0, 0.37, 0]} scale={[0.072, 0.072, 0.072]} roughness={0.4} />
      {children}
    </>
  );
}

export function LabMenti({ mood }: { mood: LabMood }) {
  const body = useMemo(bodyTexture, []);
  const opening = useMemo(() => openingShape(), []);
  const openingLine = useMemo(() => openingShape(0.014), []);
  const root = useRef<Group>(null);
  const upper = useRef<Group>(null);
  const head = useRef<Group>(null);
  const point = useRef<Group>(null);
  const hold = useRef<Group>(null);
  const tail = useRef<Group>(null);
  const k = useRef(0); // 0 = idle, 1 = happy (eased)
  const w = useRef(0); // 0 = idle, 1 = watching the tray (eased)

  useFrame((_, dt) => {
    const t = runtime.time;
    const step = Math.min(1, dt * 5);
    k.current += ((mood === 'happy' ? 1 : 0) - k.current) * step;
    w.current += ((mood === 'watch' ? 1 : 0) - w.current) * step;
    const happy = k.current;
    const watch = w.current;
    if (root.current) root.current.position.y = happy * Math.abs(Math.sin(t * 6)) * 0.09;
    if (upper.current) {
      upper.current.rotation.z = Math.sin(t * 1.3) * 0.02 + watch * 0.12; // leans toward the tray (−x)
      upper.current.scale.y = 1 + Math.sin(t * 2) * 0.012; // breathing
    }
    if (head.current) {
      head.current.rotation.y = -0.18 - watch * 0.45 + Math.sin(t * 0.6) * 0.07 * (1 - watch);
      head.current.rotation.x = 0.06 + watch * 0.22 - happy * 0.12;
      head.current.rotation.z = Math.sin(t * 0.9) * 0.04 + happy * Math.sin(t * 6) * 0.06;
    }
    if (point.current) {
      // idle: points at the tray; happy: both arms up
      point.current.rotation.z = 1.2 + Math.sin(t * 1.4) * 0.06 * (1 - happy) + happy * (0.5 - 1.2 + Math.sin(t * 6) * 0.15);
      point.current.rotation.x = 0.55 * (1 - happy);
    }
    if (hold.current) {
      hold.current.rotation.z = -0.35 - happy * (0.2 + Math.sin(t * 6) * 0.15);
      hold.current.rotation.x = 0.35 * (1 - happy);
    }
    if (tail.current) tail.current.rotation.z = 0.35 + Math.sin(t * 2.4) * 0.25;
  });

  return (
    <group ref={root}>
      {/* legs with dark hooves */}
      {[-1, 1].map((sx) => (
        <group key={`leg${sx}`} position={[0.13 * sx, 0, 0.02]}>
          <Part geometry={LEG} size={[0.075, 0.135, 0.075]} color={M.body} position={[0, 0.17, 0]} />
          <Part geometry={HOOF} size={[0.09, 0.035, 0.09]} color={HOOF_COLOR} position={[0, 0.035, 0.01]} roughness={0.4} />
        </group>
      ))}
      {/* tail with a dark tuft */}
      <group ref={tail} position={[0.05, 0.42, -0.3]} rotation={[-0.6, 0, 0.35]}>
        <mesh position={[0, -0.12, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.24, 8]} />
          <meshStandardMaterial color={M.body} />
        </mesh>
        <Part color={M.hair} position={[0, -0.26, 0]} scale={[0.045, 0.06, 0.045]} />
      </group>

      <group ref={upper} position={[0, 0.28, 0]}>
        {/* the round blue body (seen in the coat's opening) */}
        <Part color="#ffffff" map={body} position={[0, 0.25, 0]} scale={[0.27, 0.32, 0.22]} />
        {/* lab coat: shoulders and an open coat to the knees */}
        <Part geometry={COAT} size={[0.39, 0.25, 0.39]} color={COAT_WHITE} position={[0, 0.17, -0.02]} scale={[1, 1, 0.86]} roughness={0.7} />
        <Part geometry={COAT_TOP} size={[0.3, 0.06, 0.3]} color={COAT_WHITE} position={[0, 0.47, -0.02]} scale={[1, 1, 0.86]} roughness={0.7} />
        {/* the opening: blue body and light belly between the lapels */}
        <group position={[0, 0.34, 0.262]} rotation={[-0.3, 0, 0]}>
          <mesh geometry={openingLine}>
            <meshBasicMaterial color={M.line} side={DoubleSide} />
          </mesh>
          <mesh geometry={opening} position={[0, 0, 0.004]}>
            <meshStandardMaterial color={M.body} side={DoubleSide} roughness={0.6} />
          </mesh>
        </group>
        {/* buttons on one side, a pocket with a pen on the other */}
        {[0.2, 0.06].map((y) => (
          <mesh key={y} position={[0.1, y, 0.322]}>
            <sphereGeometry args={[0.018, 10, 8]} />
            <meshStandardMaterial color="#7d93a0" />
          </mesh>
        ))}
        <group position={[-0.16, 0.25, 0.292]} rotation={[-0.1, -0.35, 0]}>
          <Part geometry={BOX} size={HALF} color={COAT_WHITE} scale={[0.13, 0.11, 0.02]} />
          <mesh position={[0.02, 0.07, -0.005]}>
            <cylinderGeometry args={[0.011, 0.011, 0.12, 8]} />
            <meshStandardMaterial color="#e8833a" roughness={0.4} />
          </mesh>
          <mesh position={[-0.025, 0.06, -0.005]}>
            <cylinderGeometry args={[0.011, 0.011, 0.1, 8]} />
            <meshStandardMaterial color={M.teal} roughness={0.4} />
          </mesh>
        </group>
        {/* scarf and bell, like the drawing */}
        <mesh position={[0, 0.53, 0.01]} rotation={[Math.PI / 2 + 0.08, 0, 0]}>
          <torusGeometry args={[0.17, 0.045, 10, 28]} />
          <meshStandardMaterial color={M.scarf} roughness={0.7} />
        </mesh>
        <Part color={M.bell} position={[0, 0.47, 0.2]} scale={[0.045, 0.045, 0.045]} metalness={0.6} roughness={0.25} />

        {/* Menti's right arm (−x, toward the tray): points */}
        <group ref={point} position={[-0.3, 0.42, 0.04]} rotation={[0.55, 0, 1.2]}>
          <SleeveArm />
        </group>
        {/* the left arm holds a clipboard against the body */}
        <group ref={hold} position={[0.3, 0.42, 0.04]} rotation={[0.35, 0, -0.35]}>
          <SleeveArm>
            <group position={[-0.05, 0.4, 0.07]} rotation={[0.2, 0.5, 0.25]}>
              <Part geometry={BOX} size={HALF} color="#a8794a" scale={[0.23, 0.31, 0.02]} roughness={0.6} />
              <mesh position={[0, -0.01, 0.014]}>
                <planeGeometry args={[0.2, 0.26]} />
                <meshStandardMaterial color="#ffffff" />
              </mesh>
              {[0.06, 0.02, -0.02, -0.06].map((y) => (
                <mesh key={y} position={[0, y, 0.016]}>
                  <planeGeometry args={[0.15, 0.012]} />
                  <meshBasicMaterial color="#9fb3bf" />
                </mesh>
              ))}
              <mesh position={[0, 0.15, 0.02]}>
                <boxGeometry args={[0.08, 0.035, 0.02]} />
                <meshStandardMaterial color="#9aa7ad" metalness={0.6} roughness={0.3} />
              </mesh>
            </group>
          </SleeveArm>
        </group>

        {/* head with the safety goggles pushed up on the forehead */}
        <group ref={head} position={[0, 0.83, 0.03]}>
          <MentiHead3D />
          <group position={[0, 0.2, 0.02]} rotation={[-0.38, 0, 0]}>
            {/* strap around the head */}
            <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.0, 0.9, 1]}>
              <torusGeometry args={[0.305, 0.017, 8, 40]} />
              <meshStandardMaterial color={M.teal} roughness={0.5} />
            </mesh>
            {[-1, 1].map((sx) => (
              <group key={`lens${sx}`} position={[0.085 * sx, 0.01, 0.27]} rotation={[Math.PI / 2 - 0.25, 0, 0]}>
                <mesh geometry={LENS}>
                  <meshStandardMaterial color={M.teal} roughness={0.35} />
                </mesh>
                <mesh position={[0, 0.027, 0]}>
                  <cylinderGeometry args={[0.052, 0.052, 0.006, 20]} />
                  <meshStandardMaterial color="#bfeff2" roughness={0.05} metalness={0.2} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}
