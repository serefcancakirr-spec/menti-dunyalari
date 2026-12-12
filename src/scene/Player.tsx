/**
 * Moves the capsule along the vessel, steers it inside the tube and drives the camera.
 * The flow (and every heartbeat) carries the capsule forward; the stick moves it sideways and up/down.
 * Start: the camera looks at Menti's face for a moment, then swings behind the capsule.
 */

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Group, Matrix4, PerspectiveCamera, PointLight, Quaternion, Vector3 } from 'three';
import { beatPhase, capsuleSpeed, crossed, DUB_AT, LUB_AT, pulse } from '../game/flow';
import { boosting, runtime, steering } from '../game/runtime';
import { clampOffset, frameAt, makeFrame, type Vessel } from '../game/vessel';
import { MentiCapsule } from './MentiCapsule';

const STEER_SPEED = 3.4;
const INTRO_SECONDS = 2.8;

export function Player({ vessel, onBeat }: { vessel: Vessel; onBeat?: (strength: number) => void }) {
  const capsule = useRef<Group>(null);
  const headLight = useRef<PointLight>(null);
  const aheadLight = useRef<PointLight>(null);
  const fillLight = useRef<PointLight>(null);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const frame = useMemo(makeFrame, []);
  const ahead = useMemo(makeFrame, []);
  const tmp = useMemo(
    () => ({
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
    [],
  );

  useFrame((_, delta) => {
    const dt = runtime.paused ? 0 : Math.min(delta, 0.05);
    const prevPhase = runtime.phase;
    runtime.time += dt;
    runtime.phase = beatPhase(runtime.time);
    if (dt > 0 && onBeat) {
      if (crossed(prevPhase, runtime.phase, LUB_AT)) onBeat(1);
      else if (crossed(prevPhase, runtime.phase, DUB_AT)) onBeat(0.55);
    }

    // forward with the flow
    const boost = boosting();
    runtime.speed = capsuleSpeed(runtime.phase, boost);
    runtime.distance += runtime.speed * dt;

    // steering inside the tube (smoothed so it feels like a vehicle)
    const st = steering();
    const k = 1 - Math.exp(-dt * 8);
    tmp.vx += (st.x * STEER_SPEED - tmp.vx) * k;
    tmp.vy += (st.y * STEER_SPEED - tmp.vy) * k;
    const c = clampOffset(runtime.offsetX + tmp.vx * dt, runtime.offsetY + tmp.vy * dt);
    runtime.offsetX = c.x;
    runtime.offsetY = c.y;
    runtime.atWall = c.atWall;

    // capsule position and direction
    frameAt(vessel, runtime.distance, frame);
    tmp.pos.copy(frame.point).addScaledVector(frame.right, runtime.offsetX).addScaledVector(frame.up, runtime.offsetY);
    const g = capsule.current;
    if (g) {
      g.position.copy(tmp.pos);
      tmp.side.crossVectors(frame.up, frame.forward);
      tmp.m.makeBasis(tmp.side, frame.up, frame.forward);
      tmp.q.setFromRotationMatrix(tmp.m);
      tmp.roll.setFromAxisAngle(frame.forward, -tmp.vx * 0.1);
      g.quaternion.copy(tmp.roll.multiply(tmp.q));
    }

    // lights: one on the capsule, one a little ahead so the tunnel in front is visible
    const p = pulse(runtime.phase);
    if (headLight.current) {
      headLight.current.position.copy(tmp.pos).addScaledVector(frame.forward, 2.4).addScaledVector(frame.up, 0.5);
      headLight.current.intensity = 6 + 3 * p;
    }
    if (aheadLight.current) {
      frameAt(vessel, runtime.distance + 9, ahead);
      aheadLight.current.position.copy(ahead.point);
      aheadLight.current.intensity = 14 + 12 * p;
    }

    // camera: behind and a little above, following part of the sideways movement
    tmp.want
      .copy(frame.point)
      .addScaledVector(frame.right, runtime.offsetX * 0.55)
      .addScaledVector(frame.up, runtime.offsetY * 0.55 + 0.95)
      .addScaledVector(frame.forward, -3.6);
    tmp.look.copy(tmp.pos).addScaledVector(frame.forward, 4).addScaledVector(frame.up, 0.35);
    const intro = Math.min(1, runtime.time / INTRO_SECONDS);
    if (intro < 1) {
      const e = intro * intro * (3 - 2 * intro);
      tmp.front.copy(tmp.pos).addScaledVector(frame.forward, 2.3).addScaledVector(frame.up, 0.15).addScaledVector(frame.right, 0.5);
      tmp.want.lerpVectors(tmp.front, tmp.want, e);
      // swing around the capsule (to the side and over it), never through it
      const arc = Math.sin(Math.PI * e);
      tmp.want.addScaledVector(frame.right, 1.7 * arc).addScaledVector(frame.up, 0.9 * arc);
      tmp.front.copy(tmp.pos).addScaledVector(frame.up, 0.05);
      tmp.look.lerpVectors(tmp.front, tmp.look, e);
    }
    // a small shake on the strong beat
    const shake = 0.035 * p * p;
    tmp.want.addScaledVector(frame.right, Math.sin(runtime.time * 53) * shake).addScaledVector(frame.up, Math.cos(runtime.time * 47) * shake);

    const follow = tmp.first || intro < 1 ? 1 : 1 - Math.exp(-dt * 7);
    camera.position.lerp(tmp.want, follow);
    tmp.lookNow.lerp(tmp.look, tmp.first || intro < 1 ? 1 : 1 - Math.exp(-dt * 10));
    camera.up.copy(frame.up);
    camera.lookAt(tmp.lookNow);
    tmp.first = false;
    // a soft light at the camera, so the back of the capsule is not a black shape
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
      <pointLight ref={fillLight} color="#9fd8e6" intensity={2.4} distance={7} decay={2} />
    </>
  );
}
