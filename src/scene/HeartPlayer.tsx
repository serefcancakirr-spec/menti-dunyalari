/**
 * Oyun Aşaması 5: Menti in the heart. The flow (and every heartbeat) carries the capsule forward; the stick
 * moves it across. In a room it stops at the wall: at the right exit it passes when the valve opens, at a
 * wrong exit it swims back a little (see game/heart.ts stepHeart). The camera follows like in the vessel.
 */

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Group, Matrix4, PerspectiveCamera, PointLight, Quaternion, Vector3 } from 'three';
import { cameraPlace } from '../game/avoid';
import { capsuleSpeed, crossed, DUB_AT, LUB_AT, pulse } from '../game/flow';
import {
  exitAcross,
  exitAt,
  heartFlowG,
  heartFrame,
  heartOxygen,
  heartPoint,
  heartStart,
  makeTubeFrame,
  ROOM_FLOW,
  stepHeart,
  valveOpen,
  type FlowLine,
  type Heart,
  type HeartEvent,
  type HeartPlace,
  zoneAt,
} from '../game/heart';
import { LOAD_SLOW, LUNG_SLOW, nearestAlveolus, type Alveolus, type GasPlace } from '../game/breath';
import { fibreOpen } from '../game/muscle';
import type { HeartStart } from '../game/mission';
import type { Look } from '../game/looks';
import { boosting, input, loading, runtime, steering } from '../game/runtime';
import { MentiCapsule } from './MentiCapsule';

const STEER_SPEED = 3.4;
const INTRO_SECONDS = 2.8;
/** Signposts of the next room show this far before its entry. */
const SIGNS_AHEAD = 14;

/**
 * Where a mission starts: in the vena cava (Dört Oda), in the neck just before the right ventricle (Nefes
 * Teslimatı) or in a pulmonary vein, after the lungs, on the way to the left atrium (Kas Acil Durumu).
 */
function startPlace(heart: Heart, start: HeartStart): HeartPlace {
  if (start === 'sag-karincik') {
    const rv = heart.pieces.indexOf(heart.rooms['sag-karincik']);
    return { piece: rv - 1, s: 0.5, x: 0, y: 0 };
  }
  if (start === 'akciger-toplardamari') {
    const la = heart.pieces.indexOf(heart.rooms['sol-kulakcik']);
    const veins = heart.pieces[la - 1];
    // the vein part after the lungs, about 30 units before the left atrium
    return { piece: la - 1, s: veins.kind === 'tube' ? Math.max(0, veins.length - 30) : 0, x: 0, y: 0 };
  }
  return heartStart(heart);
}

export function HeartPlayer({
  heart,
  line,
  look,
  onBeat,
  onEvent,
  start = 'vena-cava',
  spots,
}: {
  heart: Heart;
  line: FlowLine;
  look: Look;
  onBeat?: (strength: number) => void;
  onEvent: (e: HeartEvent) => void;
  start?: HeartStart;
  /**
   * Nefes Teslimatı: the air sacs (Menti slows down in the lungs and finds the air sac to go to); Kas Acil Durumu:
   * the muscle fibres; Tam Tur: both. The step's place (`runtime.breath.place`) says which ones count now.
   */
  spots?: Partial<Record<GasPlace, Alveolus[]>>;
}) {
  const tubeOf = useMemo(
    () => ({
      lung: heart.pieces.findIndex((p) => p.kind === 'tube' && p.zones.some((z) => z.kind === 'lung')),
      body: heart.pieces.findIndex((p) => p.kind === 'tube' && p.zones.some((z) => z.kind === 'body')),
    }),
    [heart],
  );
  const capsule = useRef<Group>(null);
  const headLight = useRef<PointLight>(null);
  const aheadLight = useRef<PointLight>(null);
  const fillLight = useRef<PointLight>(null);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const frame = useMemo(makeTubeFrame, []);
  const tmp = useMemo(
    () => ({
      at: startPlace(heart, start),
      pos: new Vector3(),
      want: new Vector3(),
      front: new Vector3(),
      look: new Vector3(),
      lookNow: new Vector3(),
      side: new Vector3(),
      m: new Matrix4(),
      q: new Quaternion(),
      roll: new Quaternion(),
      vx: 0,
      vy: 0,
      first: true,
    }),
    [heart, start],
  );

  useFrame((_, delta) => {
    const dt = runtime.paused ? 0 : Math.min(delta, 0.05);
    const prevPhase = runtime.phase;
    runtime.time += dt;
    // the beat follows the heart rate (Oyun Aşaması 7: faster in the runner's sprint, without a jump)
    runtime.beats += (dt * runtime.bpm) / 60;
    runtime.phase = runtime.beats - Math.floor(runtime.beats);
    if (dt > 0 && onBeat) {
      if (crossed(prevPhase, runtime.phase, LUB_AT)) onBeat(1);
      else if (crossed(prevPhase, runtime.phase, DUB_AT)) onBeat(0.55);
    }

    // forward with the flow (slower in the wide rooms), across with the stick
    const boost = boosting();
    const piece = heart.pieces[tmp.at.piece];
    let speed = capsuleSpeed(runtime.phase, boost) * (piece.kind === 'room' ? ROOM_FLOW : 1);
    // Nefes Teslimatı: the blood is slowest in the lung capillaries, and Menti almost stops while it works at an air sac
    // (Kas Acil Durumu: the same in the leg muscle's capillaries)
    const b = runtime.breath;
    const place = b.place;
    const alveoli = spots?.[place];
    const lungIndex = tubeOf[place];
    if (alveoli && piece.kind === 'tube' && tmp.at.piece === lungIndex && zoneAt(piece, tmp.at.s) === place) {
      const working = !!b.want && b.inRange && (loading() || input.scanTouch || input.scanKey);
      speed *= working ? LOAD_SLOW : LUNG_SLOW;
    }
    const st = steering();
    const k = 1 - Math.exp(-dt * 8);
    tmp.vx += (st.x * STEER_SPEED - tmp.vx) * k;
    tmp.vy += (st.y * STEER_SPEED - tmp.vy) * k;
    if (dt > 0) {
      const r = stepHeart(heart, tmp.at, speed * dt, tmp.vx * dt, tmp.vy * dt, runtime.phase);
      tmp.at = r.at;
      runtime.atWall = r.atWall;
      runtime.speed = r.atWall ? 0 : speed;
      if (r.event) onEvent(r.event);
    }
    const at = tmp.at;
    if (alveoli && at.piece === lungIndex) {
      b.s = at.s;
      const n = nearestAlveolus(alveoli, at.s, at.x, at.y, (i) => fibreOpen(b.used, i, b.timed));
      b.near = n ? n.index : -1;
      b.inRange = !!n && n.inRange;
      b.along = n ? n.along : 0;
      b.dx = n ? n.dx : 0;
      b.dy = n ? n.dy : 0;
    } else {
      b.s = -1;
      b.near = -1;
      b.inRange = false;
    }
    runtime.offsetX = at.x;
    runtime.offsetY = at.y;
    runtime.flowG = heartFlowG(heart, line, at);
    runtime.distance = runtime.flowG;

    // what the screen and the tests read: the room, the wall, the exits
    const here = heart.pieces[at.piece];
    const h = runtime.heart;
    h.piece = here.id;
    h.zone = here.kind === 'tube' ? zoneAt(here, at.s) : '';
    h.atWall = runtime.atWall;
    h.oxygen = heartOxygen(heart, at);
    if (here.kind === 'room') {
      runtime.heartRoom = here.id;
      const e = runtime.atWall ? exitAt(here, at.s, at.x, at.y) : null;
      h.exit = e ? e.id : '';
      h.valve = here.out.valve ? valveOpen(here.out.valve.type, runtime.phase) : 1;
      const w = exitAcross(here, here.out);
      h.wantDx = w.x - at.x;
      h.wantDy = w.y - at.y;
      const wrong = here.exits.find((x) => !x.correct)!;
      const v = exitAcross(here, wrong);
      h.wrongDx = v.x - at.x;
      h.wrongDy = v.y - at.y;
    } else {
      const next = heart.pieces[(at.piece + 1) % heart.pieces.length];
      runtime.heartRoom = next.kind === 'room' && here.length - at.s < SIGNS_AHEAD ? next.id : '';
      h.exit = '';
      h.valve = 1;
      h.wantDx = -at.x;
      h.wantDy = -at.y;
      h.wrongDx = -at.x;
      h.wrongDy = -at.y;
    }

    // capsule position and direction
    heartPoint(heart, at, tmp.pos, frame);
    heartFrame(heart, at, frame);
    runtime.menti.x = tmp.pos.x;
    runtime.menti.y = tmp.pos.y;
    runtime.menti.z = tmp.pos.z;
    const g = capsule.current;
    if (g) {
      g.position.copy(tmp.pos);
      tmp.side.crossVectors(frame.up, frame.forward);
      tmp.m.makeBasis(tmp.side, frame.up, frame.forward);
      tmp.q.setFromRotationMatrix(tmp.m);
      tmp.roll.setFromAxisAngle(frame.forward, -tmp.vx * 0.1);
      g.quaternion.copy(tmp.roll.multiply(tmp.q));
    }

    const p = pulse(runtime.phase);
    if (headLight.current) {
      headLight.current.position.copy(tmp.pos).addScaledVector(frame.forward, 2.4).addScaledVector(frame.up, 0.5);
      headLight.current.intensity = look.lights.head * (1 + 0.5 * p);
    }
    if (aheadLight.current) {
      aheadLight.current.position.copy(tmp.pos).addScaledVector(frame.forward, here.kind === 'room' ? 6 : 9);
      aheadLight.current.intensity = (look.lights.ahead + look.lights.aheadPulse * p) * (here.kind === 'room' ? 1.6 : 1);
    }

    // camera: behind and a little above Menti (at the start in front of Menti, then swinging around)
    const intro = Math.min(1, runtime.time / INTRO_SECONDS);
    const lateral = here.kind === 'room' ? 0.8 : 0.55;
    const cam = cameraPlace(at.x, at.y, intro);
    const cx = intro >= 1 ? at.x * lateral : cam.x;
    const cy = intro >= 1 ? at.y * lateral + 0.95 : cam.y;
    runtime.camAlong = cam.along;
    runtime.camX = cx;
    runtime.camY = cy;
    tmp.want.copy(frame.point).addScaledVector(frame.right, cx).addScaledVector(frame.up, cy).addScaledVector(frame.forward, cam.along);
    tmp.look.copy(tmp.pos).addScaledVector(frame.forward, 4).addScaledVector(frame.up, 0.35);
    if (intro < 1) {
      const e = intro * intro * (3 - 2 * intro);
      tmp.front.copy(tmp.pos).addScaledVector(frame.up, 0.05);
      tmp.look.lerpVectors(tmp.front, tmp.look, e);
    }
    const shake = 0.035 * p * p;
    tmp.want.addScaledVector(frame.right, Math.sin(runtime.time * 53) * shake).addScaledVector(frame.up, Math.cos(runtime.time * 47) * shake);
    const follow = tmp.first || intro < 1 ? 1 : 1 - Math.exp(-dt * 6);
    camera.position.lerp(tmp.want, follow);
    tmp.lookNow.lerp(tmp.look, tmp.first || intro < 1 ? 1 : 1 - Math.exp(-dt * 8));
    camera.up.lerp(frame.up, tmp.first ? 1 : 1 - Math.exp(-dt * 6)).normalize();
    camera.lookAt(tmp.lookNow);
    tmp.first = false;
    if (fillLight.current) fillLight.current.position.copy(camera.position);
    const fov = boost ? 80 : 68;
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 4));
      camera.updateProjectionMatrix();
    }
  });

  return (
    <>
      <group ref={capsule}>
        <MentiCapsule />
      </group>
      <pointLight ref={headLight} color="#ffd8c8" intensity={6} distance={0} decay={2} />
      <pointLight ref={aheadLight} color="#ff6b5c" intensity={14} distance={0} decay={2} />
      {/* a little stronger than in the vessel: the heart's rooms are wide and darker, Menti's capsule must stay visible */}
      <pointLight ref={fillLight} color="#9fd8e6" intensity={look.lights.fill * 1.8} distance={8} decay={2} />
    </>
  );
}
