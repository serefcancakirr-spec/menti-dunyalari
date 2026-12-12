import { useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { Color, FogExp2 } from 'three';
import { gameAudio } from '../audio/heartbeat';
import { QUALITY_SETTINGS, type Quality } from '../game/quality';
import { meter, runtime } from '../game/runtime';
import { createVessel } from '../game/vessel';
import { RedCells, Specks, WhiteCells } from './BloodCells';
import { Player } from './Player';
import { Vessel } from './Vessel';

const DEEP = '#16030a';

function Probe() {
  useFrame((_, delta) => {
    if (!runtime.paused) meter.add(delta);
    gameAudio.flow(runtime.paused ? 0 : runtime.speed);
  });
  return null;
}

export default function GameCanvas({ quality }: { quality: Quality }) {
  const vessel = useMemo(createVessel, []);
  const q = QUALITY_SETTINGS[quality];
  const dpr = Math.min(q.dpr, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);
  return (
    <Canvas
      key={`canvas-${q.antialias}`}
      data-testid="game-canvas"
      dpr={dpr}
      gl={{ antialias: q.antialias, powerPreference: 'high-performance' }}
      camera={{ fov: 68, near: 0.05, far: 140 }}
      onCreated={({ scene }) => {
        scene.background = new Color(DEEP);
        scene.fog = new FogExp2(DEEP, 0.05);
      }}
    >
      <ambientLight color="#ff9a9a" intensity={0.35} />
      <hemisphereLight args={['#ff8f7a', '#2a0006', 0.35]} />
      <Vessel vessel={vessel} segments={q.tubeSegments} radial={q.radialSegments} />
      <RedCells key={`red-${q.redCells}`} vessel={vessel} count={q.redCells} />
      <WhiteCells key={`white-${q.whiteCells}`} vessel={vessel} count={q.whiteCells} />
      <Specks key={`specks-${q.specks}`} vessel={vessel} count={q.specks} />
      <Player vessel={vessel} onBeat={(s) => gameAudio.beat(s)} />
      <Probe />
      {q.bloom && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={0.7} luminanceThreshold={0.82} luminanceSmoothing={0.2} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
