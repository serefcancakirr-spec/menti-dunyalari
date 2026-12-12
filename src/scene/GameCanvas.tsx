import { useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Noise } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { Color, FogExp2 } from 'three';
import { gameAudio } from '../audio/heartbeat';
import type { Look, MentiForm } from '../game/looks';
import { QUALITY_SETTINGS, type Quality } from '../game/quality';
import { meter, runtime } from '../game/runtime';
import { createVessel } from '../game/vessel';
import { RedCells, Specks, WhiteCells } from './BloodCells';
import { Player } from './Player';
import { Vessel } from './Vessel';

function Probe() {
  useFrame((_, delta) => {
    if (!runtime.paused) meter.add(delta);
    gameAudio.flow(runtime.paused ? 0 : runtime.speed);
  });
  return null;
}

/** Background and fog of the chosen look (the far end of the tunnel). */
function SceneLook({ look }: { look: Look }) {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    scene.background = new Color(look.deep);
    scene.fog = new FogExp2(look.deep, look.fogDensity);
  }, [scene, look]);
  return null;
}

export default function GameCanvas({ quality, look, menti }: { quality: Quality; look: Look; menti: MentiForm }) {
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
        scene.background = new Color(look.deep);
        scene.fog = new FogExp2(look.deep, look.fogDensity);
      }}
    >
      <SceneLook look={look} />
      <ambientLight color="#ff9a9a" intensity={look.lights.ambient} />
      <hemisphereLight args={['#ff8f7a', '#2a0006', look.lights.hemisphere]} />
      <Vessel vessel={vessel} segments={q.tubeSegments} radial={q.radialSegments} look={look} />
      <RedCells key={`red-${q.redCells}-${look.id}`} vessel={vessel} count={q.redCells} look={look} />
      <WhiteCells key={`white-${q.whiteCells}`} vessel={vessel} count={q.whiteCells} />
      <Specks key={`specks-${q.specks}`} vessel={vessel} count={q.specks} />
      <Player vessel={vessel} look={look} menti={menti} onBeat={(s) => gameAudio.beat(s)} />
      <Probe />
      {q.bloom && (
        <EffectComposer key={`fx-${look.id}`} multisampling={0}>
          <Bloom mipmapBlur intensity={look.bloom.intensity} luminanceThreshold={look.bloom.threshold} luminanceSmoothing={0.2} />
          {look.grain > 0 ? <Noise blendFunction={BlendFunction.OVERLAY} opacity={look.grain} /> : <></>}
        </EffectComposer>
      )}
    </Canvas>
  );
}
