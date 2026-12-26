/**
 * Oyun Aşaması 7 "Kas Acil Durumu" in the 3D scene: muscle fibres on the wall of the leg muscle's capillaries
 * (the body part of the aorta's loop). Each is a bundle of three striped fibres lying along the vessel; they
 * contract slowly, faster in the runner's sprint. The fibre to go to glows and has a ring (like the air sacs).
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AdditiveBlending, CanvasTexture, CatmullRomCurve3, MeshStandardMaterial, TubeGeometry, Quaternion, RepeatWrapping, SRGBColorSpace, Vector3, type Group, type Mesh, type MeshBasicMaterial } from 'three';
import { seeded } from '../game/random';
import { fibreOpen } from '../game/muscle';
import { runtime } from '../game/runtime';

/** The fibres lie on the wall: their bundle's centre this far from the vessel's centre line (its radius is 3.2). */
export const FIBRE_OUT = 3.2;
const FIBRE_RADIUS = 0.36;
const FIBRE_LENGTH = 3;
/** The bundle's size for the ring around it. */
const BUNDLE_RADIUS = 1.5;

/**
 * A skeletal muscle fibre's surface: fine light and dark cross bands (its stripes), long lines along it
 * (myofibrils) and a few flat nuclei near the surface (a muscle fibre has many). Drawn once.
 */
function fibreTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const g = c.getContext('2d')!;
  const rand = seeded(17);
  g.fillStyle = '#c95561';
  g.fillRect(0, 0, 128, 512);
  // cross bands: fine, so they never look like rings up close
  for (let y = 0; y < 512; y += 6) {
    g.fillStyle = `rgba(255, 214, 220, ${0.16 + rand() * 0.06})`;
    g.fillRect(0, y, 128, 2);
    g.fillStyle = `rgba(110, 16, 30, ${0.12 + rand() * 0.05})`;
    g.fillRect(0, y + 3, 128, 1);
  }
  // myofibrils along the fibre
  for (let k = 0; k < 12; k++) {
    g.fillStyle = `rgba(120, 18, 32, ${0.12 + rand() * 0.08})`;
    g.fillRect(3 + k * 10.5 + rand() * 3, 0, 1.4, 512);
  }
  // nuclei: small flat ovals with a darker middle
  for (let k = 0; k < 9; k++) {
    const x = 8 + rand() * 112;
    const y = 20 + rand() * 472;
    for (const [rx, ry, colour] of [
      [5, 15, 'rgba(96, 44, 110, 0.55)'],
      [2.4, 8, 'rgba(60, 20, 76, 0.5)'],
    ] as [number, number, string][]) {
      g.fillStyle = colour;
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** A thin capillary winding around the bundle (blood reaches every fibre). */
function capillaryCurve(): CatmullRomCurve3 {
  const pts: Vector3[] = [];
  for (let k = 0; k <= 24; k++) {
    const t = k / 24;
    const a = t * Math.PI * 3.2;
    pts.push(new Vector3(Math.cos(a) * 0.78, -2 + 4 * t, Math.sin(a) * 0.62 + 0.05));
  }
  return new CatmullRomCurve3(pts);
}

export function MuscleFibres({ centres, directions }: { centres: Vector3[]; directions: Vector3[] }) {
  const texture = useMemo(fibreTexture, []);
  useEffect(() => () => texture.dispose(), [texture]);
  const capillary = useMemo(() => new TubeGeometry(capillaryCurve(), 64, 0.05, 6, false), []);
  useEffect(() => () => capillary.dispose(), [capillary]);
  const camera = useThree((s) => s.camera);
  const bundles = useRef<(Group | null)[]>([]);
  // one material per bundle (its three fibres glow and fade together)
  const mats = useMemo(
    () =>
      centres.map(
        () => new MeshStandardMaterial({ map: texture, bumpMap: texture, bumpScale: 1.2, color: '#ffd6da', emissive: '#ff5a68', emissiveIntensity: 0.3, roughness: 0.42, metalness: 0, transparent: true }),
      ),
    [centres, texture],
  );
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  const ring = useRef<Mesh>(null);
  const ringMat = useRef<MeshBasicMaterial>(null);
  const beat = useRef(0);
  // each bundle lies along the vessel (a capsule's long axis is its y axis)
  const turns = useMemo(() => {
    const y = new Vector3(0, 1, 0);
    return directions.map((d) => new Quaternion().setFromUnitVectors(y, d.clone().normalize()));
  }, [directions]);
  useFrame((_, delta) => {
    const dt = runtime.paused ? 0 : Math.min(delta, 0.05);
    const b = runtime.breath;
    // the muscle contracts with the runner's steps: faster in the sprint
    beat.current += dt * (b.timed || runtime.bpm > 100 ? 1.8 : 0.7);
    const squeeze = 0.5 - 0.5 * Math.cos(beat.current * Math.PI * 2);
    for (let i = 0; i < centres.length; i++) {
      const g = bundles.current[i];
      if (g) g.scale.set(1 + 0.08 * squeeze, 1 - 0.1 * squeeze, 1 + 0.08 * squeeze);
      const m = mats[i];
      {
        // a bundle right next to the camera fades, so it never covers the view
        const fade = Math.min(1, Math.max(0.25, (camera.position.distanceTo(centres[i]) - BUNDLE_RADIUS) / 2.5));
        m.opacity = fade;
        // in the sprint, a fibre that has had its red blood cells is calmer
        const full = b.timed && !fibreOpen(b.used, i, true);
        m.emissiveIntensity = (full ? 0.12 : 0.22 + 0.15 * squeeze) + (b.want && b.place === 'body' && b.near === i ? 0.5 + 0.3 * Math.sin(runtime.time * 6) : 0);
      }
    }
    const r = ring.current;
    if (!r) return;
    const show = !!b.want && b.place === 'body' && b.near >= 0 && b.near < centres.length;
    r.visible = show;
    if (!show) return;
    r.position.copy(centres[b.near]);
    r.quaternion.copy(camera.quaternion);
    const p = b.want === 'scan' ? runtime.scan : b.progress;
    r.scale.setScalar(BUNDLE_RADIUS * 1.1 * (1 + 0.06 * Math.sin(runtime.time * 6)) * (1 + 0.2 * p));
    if (ringMat.current) {
      ringMat.current.color.set(b.inRange ? '#b9fffb' : '#5be0dc');
      ringMat.current.opacity = b.inRange ? 0.95 : 0.7;
    }
  });
  return (
    <>
      {centres.map((c, i) => (
        <group key={i} position={c} quaternion={turns[i]}>
          <group
            ref={(g) => {
              bundles.current[i] = g;
            }}
          >
            {[
              [-0.36, 0, 0.1],
              [0.36, 0.18, 0.1],
              [0, -0.12, -0.26],
            ].map(([x, y, z], k) => (
              <mesh key={k} position={[x, y, z]} material={mats[i]}>
                <capsuleGeometry args={[FIBRE_RADIUS, FIBRE_LENGTH, 6, 16]} />
              </mesh>
            ))}
            <mesh geometry={capillary}>
              <meshStandardMaterial color="#8e1222" emissive="#ff3040" emissiveIntensity={0.35} roughness={0.5} metalness={0} />
            </mesh>
          </group>
        </group>
      ))}
      <mesh ref={ring} visible={false} renderOrder={10} frustumCulled={false}>
        <torusGeometry args={[1, 0.05, 8, 56]} />
        <meshBasicMaterial ref={ringMat} color="#5be0dc" transparent opacity={0.7} depthTest={false} depthWrite={false} fog={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
    </>
  );
}
