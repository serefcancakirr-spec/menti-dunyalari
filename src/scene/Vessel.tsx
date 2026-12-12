import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, MeshStandardMaterial, TubeGeometry } from 'three';
import { pulse } from '../game/flow';
import { runtime } from '../game/runtime';
import { VESSEL_RADIUS, type Vessel as VesselData } from '../game/vessel';
import { makeWallTexture } from './wall-texture';

/** The inside of the blood vessel: a tube seen from inside, glowing a little with every heartbeat. */
export function Vessel({ vessel, segments, radial }: { vessel: VesselData; segments: number; radial: number }) {
  const geometry = useMemo(() => new TubeGeometry(vessel.curve, segments, VESSEL_RADIUS, radial, true), [vessel, segments, radial]);
  const texture = useMemo(() => {
    const t = makeWallTexture();
    t.repeat.set(Math.round(vessel.length / 7), 1);
    return t;
  }, [vessel]);
  const material = useRef<MeshStandardMaterial>(null);

  useFrame(() => {
    if (material.current) material.current.emissiveIntensity = 0.16 + 0.34 * pulse(runtime.phase);
  });

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        ref={material}
        side={BackSide}
        map={texture}
        bumpMap={texture}
        bumpScale={2.2}
        emissiveMap={texture}
        emissive="#ff3b3b"
        emissiveIntensity={0.2}
        roughness={0.62}
        metalness={0}
      />
    </mesh>
  );
}
