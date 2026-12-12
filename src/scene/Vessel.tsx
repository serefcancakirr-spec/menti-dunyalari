import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, MeshStandardMaterial, TubeGeometry } from 'three';
import { pulse } from '../game/flow';
import type { Look } from '../game/looks';
import { runtime } from '../game/runtime';
import { VESSEL_RADIUS, type Vessel as VesselData } from '../game/vessel';
import { makeWallTexture } from './wall-texture';

/** The inside of the blood vessel: a tube seen from inside, glowing a little with every heartbeat. */
export function Vessel({ vessel, segments, radial, look }: { vessel: VesselData; segments: number; radial: number; look: Look }) {
  const geometry = useMemo(() => new TubeGeometry(vessel.curve, segments, VESSEL_RADIUS, radial, true), [vessel, segments, radial]);
  const texture = useMemo(() => {
    const t = makeWallTexture(look.wall.base, look.wall.capillary);
    t.repeat.set(Math.round(vessel.length / 7), 1);
    return t;
  }, [vessel, look.wall.base, look.wall.capillary]);
  useEffect(() => () => texture.dispose(), [texture]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const material = useRef<MeshStandardMaterial>(null);

  useFrame(() => {
    if (material.current) material.current.emissiveIntensity = look.wall.glowBase + look.wall.glowPulse * pulse(runtime.phase);
  });

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        key={look.id}
        ref={material}
        side={BackSide}
        map={texture}
        bumpMap={texture}
        bumpScale={look.wall.bumpScale}
        emissiveMap={texture}
        emissive={look.wall.emissive}
        emissiveIntensity={look.wall.glowBase}
        roughness={look.wall.roughness}
        metalness={0}
      />
    </mesh>
  );
}
