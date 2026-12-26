/**
 * Oyun Aşaması 6 "Nefes Teslimatı" in the 3D scene: the air sacs (alveoli) on the wall of the lung part
 * (they breathe in and out, faster while carbon dioxide is high), a ring on the air sac to go to, the
 * "Tara" / "Yükle" progress next to it, and the little gas dots of every load: oxygen (light) goes from
 * the air sac into the blood, carbon dioxide (grey) from the blood into the air sac. See game/breath.ts.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AdditiveBlending, BackSide, Color, InstancedMesh, Matrix4, Quaternion, Vector3, type Group, type Mesh, type MeshBasicMaterial, type MeshStandardMaterial } from 'three';
import { ALVEOLUS_OUT, ALVEOLUS_RADIUS, breathFill, breathSeconds, co2Of, gasTube, loadProgress, type Alveolus, type GasPlace } from '../game/breath';
import { sprintTimeLeft } from '../game/muscle';
import { makeTubeFrame, tubeFrameAt, type Heart } from '../game/heart';
import { scanProgress } from '../game/mission';
import { input, loading, runtime } from '../game/runtime';
import { makeWallTexture } from './wall-texture';

/** The air sacs' centres in the 3D world (Oyun Aşaması 7: or the muscle fibres', `out` from the tube's centre line). */
export function alveolusCentres(heart: Heart, alveoli: Alveolus[], place: GasPlace = 'lung', out = ALVEOLUS_OUT): Vector3[] {
  const tube = gasTube(heart, place);
  const f = makeTubeFrame();
  return alveoli.map((a) => {
    tubeFrameAt(tube, a.s, f);
    return f.point
      .clone()
      .addScaledVector(f.right, Math.cos(a.angle) * out)
      .addScaledVector(f.up, Math.sin(a.angle) * out);
  });
}

/** The way along the tube at each place (the muscle fibres lie along it). */
export function spotDirections(heart: Heart, spots: Alveolus[], place: GasPlace): Vector3[] {
  const tube = gasTube(heart, place);
  const f = makeTubeFrame();
  return spots.map((a) => {
    tubeFrameAt(tube, a.s, f);
    return f.forward.clone();
  });
}

export function Alveoli({ centres }: { centres: Vector3[] }) {
  const texture = useMemo(() => {
    // a thin membrane with capillaries all around it
    const t = makeWallTexture('#d98a98', '150, 20, 45');
    t.repeat.set(2, 1);
    return t;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  const sacs = useRef<(Group | null)[]>([]);
  const mats = useRef<(MeshStandardMaterial | null)[]>([]);
  const rims = useRef<(MeshBasicMaterial | null)[]>([]);
  const ring = useRef<Mesh>(null);
  const ringMat = useRef<MeshBasicMaterial>(null);
  const camera = useThree((s) => s.camera);
  const breath = useRef(0);
  useFrame((_, delta) => {
    const dt = runtime.paused ? 0 : Math.min(delta, 0.05);
    const b = runtime.breath;
    const co2 = co2Of(runtime.heart.oxygen, b.extra);
    breath.current += dt / breathSeconds(co2);
    const fill = breathFill(breath.current);
    const scale = 0.88 + 0.24 * fill;
    for (let i = 0; i < centres.length; i++) {
      const g = sacs.current[i];
      if (g) g.scale.setScalar(scale * (1 + 0.02 * Math.sin(i * 1.7)));
      // an air sac right next to the camera fades, so it never covers the view
      const fade = Math.min(1, Math.max(0.2, (camera.position.distanceTo(centres[i]) - ALVEOLUS_RADIUS - 0.2) / 2.5));
      const m = mats.current[i];
      if (m) {
        m.emissiveIntensity = 0.25 + 0.35 * fill + (b.want && b.place === 'lung' && b.near === i ? 0.35 + 0.25 * Math.sin(runtime.time * 6) : 0);
        m.opacity = 0.82 * fade;
      }
      const rim = rims.current[i];
      if (rim) rim.opacity = 0.55 * fade;
    }
    // a ring on the air sac to go to (like the marked cell of İlk Damla)
    const r = ring.current;
    if (!r) return;
    const show = !!b.want && b.place === 'lung' && b.near >= 0 && b.near < centres.length;
    r.visible = show;
    if (!show) return;
    r.position.copy(centres[b.near]);
    r.quaternion.copy(camera.quaternion);
    const near = b.inRange;
    const p = b.want === 'scan' ? runtime.scan : b.progress;
    r.scale.setScalar(ALVEOLUS_RADIUS * 1.12 * scale * (1 + 0.06 * Math.sin(runtime.time * 6)) * (1 + 0.2 * p));
    if (ringMat.current) {
      ringMat.current.color.set(near ? '#b9fffb' : '#5be0dc');
      ringMat.current.opacity = near ? 0.95 : 0.7;
    }
  });
  return (
    <>
      {centres.map((c, i) => (
        <group
          key={i}
          position={c}
          ref={(g) => {
            sacs.current[i] = g;
          }}
        >
          <mesh>
            <sphereGeometry args={[ALVEOLUS_RADIUS, 32, 20]} />
            <meshStandardMaterial
              ref={(m) => {
                mats.current[i] = m;
              }}
              map={texture}
              color="#ffd6dc"
              emissive="#ff9fb0"
              emissiveMap={texture}
              emissiveIntensity={0.4}
              roughness={0.28}
              metalness={0}
              transparent
              opacity={0.82}
              depthWrite={false}
            />
          </mesh>
          {/* a light rim, so the air sac stands out from the wall */}
          <mesh scale={1.07}>
            <sphereGeometry args={[ALVEOLUS_RADIUS, 32, 20]} />
            <meshBasicMaterial
              ref={(m) => {
                rims.current[i] = m;
              }}
              color="#ffe3e8"
              side={BackSide} transparent opacity={0.55} depthWrite={false} toneMapped={false} />
          </mesh>
          {/* the air inside: a soft light */}
          <mesh>
            <sphereGeometry args={[ALVEOLUS_RADIUS * 0.72, 20, 14]} />
            <meshBasicMaterial color="#ffeef2" transparent opacity={0.22} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh ref={ring} visible={false} renderOrder={10} frustumCulled={false}>
        <torusGeometry args={[1, 0.05, 8, 56]} />
        <meshBasicMaterial ref={ringMat} color="#5be0dc" transparent opacity={0.7} depthTest={false} depthWrite={false} fog={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
    </>
  );
}

export type BreathEvent = { type: 'scanned' } | { type: 'loaded' } | { type: 'timeout' };

/** Fills "Tara" or "Yükle" next to the air sac; tells the app when a scan or a load is finished. */
export function BreathDriver({ onBreath }: { onBreath: (e: BreathEvent) => void }) {
  useFrame((_, delta) => {
    const b = runtime.breath;
    const ready = !!b.want && b.inRange && !runtime.paused;
    runtime.scanReady = b.want === 'scan' && ready;
    if (!b.want) {
      runtime.scan = 0;
      b.progress = 0;
      return;
    }
    if (runtime.paused) return;
    // Kas Acil Durumu: the sprint's clock runs while Menti is in the muscle's capillaries
    if (b.timed) {
      b.timeLeft = sprintTimeLeft(b.timeLeft, Math.min(delta, 0.05), runtime.heart.zone === 'body');
      if (b.timeLeft <= 0) {
        b.timed = false;
        onBreath({ type: 'timeout' });
        return;
      }
    }
    if (b.want === 'scan') {
      runtime.scan = scanProgress(runtime.scan, (input.scanTouch || input.scanKey) && ready, delta);
      if (runtime.scan >= 1) {
        runtime.scan = 0;
        onBreath({ type: 'scanned' });
      }
      return;
    }
    b.progress = loadProgress(b.progress, loading() && ready, delta);
    if (b.progress >= 1) {
      b.progress = 0;
      // Kas Acil Durumu: count the cells each fibre had in the sprint
      if (b.timed && b.near >= 0) b.used[b.near] = (b.used[b.near] ?? 0) + 1;
      b.loads++;
      onBreath({ type: 'loaded' });
    }
  });
  return null;
}

const O2_DOTS = 9;
const CO2_DOTS = 6;
const PUFF_SECONDS = 0.9;
const O2_COLOUR = new Color('#e6fbff');
const CO2_COLOUR = new Color('#8d86a8');

/**
 * The gas dots of a load: oxygen from the air sac to the red blood cell, carbon dioxide the other way.
 * Oyun Aşaması 7 (`toWall`): in the muscle the other way round: oxygen from the cell to the muscle fibre.
 */
export function GasPuffs({ centres, place = 'lung' }: { centres: Vector3[]; place?: GasPlace }) {
  const toWall = place === 'body';
  const count = O2_DOTS + CO2_DOTS;
  const mesh = useRef<InstancedMesh>(null);
  const state = useRef({ loads: runtime.breath.loads, t: -1, from: new Vector3(), to: new Vector3() });
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => ({ a: i * 2.39996, r: 0.25 + ((i * 37) % 10) / 22, d: ((i * 53) % 10) / 30 })), [count]);
  const colours = useMemo(() => {
    const c = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) (i < O2_DOTS ? O2_COLOUR : CO2_COLOUR).toArray(c, i * 3);
    return c;
  }, [count]);
  const tmp = useMemo(() => ({ p: new Vector3(), m: new Matrix4(), q: new Quaternion(), s: new Vector3(), side: new Vector3(), up: new Vector3(0, 1, 0) }), []);
  useFrame((_, delta) => {
    const im = mesh.current;
    if (!im) return;
    const st = state.current;
    const b = runtime.breath;
    if (b.loads !== st.loads) {
      st.loads = b.loads;
      if (b.place === place && b.near >= 0 && b.near < centres.length) {
        st.t = 0;
        st.from.copy(centres[b.near]);
        st.to.set(runtime.menti.x, runtime.menti.y, runtime.menti.z);
      }
    }
    if (st.t < 0) {
      im.visible = false;
      return;
    }
    im.visible = true;
    st.t += runtime.paused ? 0 : Math.min(delta, 0.05);
    const k = st.t / PUFF_SECONDS;
    if (k >= 1) {
      st.t = -1;
      im.visible = false;
      return;
    }
    tmp.side.subVectors(st.to, st.from).cross(tmp.up).normalize();
    for (let i = 0; i < count; i++) {
      const sd = seeds[i];
      const o2 = i < O2_DOTS;
      const u = Math.min(1, Math.max(0, (k - sd.d) / (1 - sd.d)));
      const e = u * u * (3 - 2 * u);
      // oxygen: air sac → blood; carbon dioxide: blood → air sac (in the muscle the other way round); a little wave on the way
      const fromWall = o2 !== toWall;
      tmp.p.lerpVectors(fromWall ? st.from : st.to, fromWall ? st.to : st.from, e);
      const wave = Math.sin(e * Math.PI) * sd.r;
      tmp.p.addScaledVector(tmp.side, Math.cos(sd.a) * wave).addScaledVector(tmp.up, Math.sin(sd.a) * wave);
      const size = u <= 0 || u >= 1 ? 0 : (o2 ? 0.13 : 0.11) * Math.sin(Math.PI * Math.min(1, u * 1.2));
      tmp.s.setScalar(Math.max(0, size));
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      im.setMatrixAt(i, tmp.m);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false} visible={false} renderOrder={11}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.95} depthWrite={false} toneMapped={false} fog={false} />
      <instancedBufferAttribute attach="instanceColor" args={[colours, 3]} />
    </instancedMesh>
  );
}
