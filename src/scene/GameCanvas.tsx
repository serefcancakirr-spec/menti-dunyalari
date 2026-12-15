import { useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { Color, FogExp2 } from 'three';
import { gameAudio } from '../audio/heartbeat';
import { LOOK } from '../game/looks';
import { QUALITY_SETTINGS, type Quality } from '../game/quality';
import { meter, runtime } from '../game/runtime';
import { createVessel } from '../game/vessel';
import { Platelets, RedCells, Specks, WhiteCells } from './BloodCells';
import { ScanDriver, TargetMarker } from './Mission3D';
import type { TargetKind } from '../game/mission';
import { Player } from './Player';
import { Vessel } from './Vessel';

function Probe() {
  useFrame((_, delta) => {
    if (!runtime.paused) meter.add(delta);
    gameAudio.flow(runtime.paused ? 0 : runtime.speed);
  });
  return null;
}

/**
 * Tells the game when the tablet's graphics card stops the 3D picture ("context lost").
 * Removed before the picture is closed on purpose, so a quality change is never reported.
 */
function ContextWatch({ onLost }: { onLost: () => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      onLost();
    };
    canvas.addEventListener('webglcontextlost', lost);
    return () => canvas.removeEventListener('webglcontextlost', lost);
  }, [gl, onLost]);
  return null;
}

export default function GameCanvas({ quality, onLost, onScanned }: { quality: Quality; onLost: () => void; onScanned: (kind: TargetKind) => void }) {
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
        scene.background = new Color(LOOK.deep);
        scene.fog = new FogExp2(LOOK.deep, LOOK.fogDensity);
      }}
    >
      <ContextWatch onLost={onLost} />
      <ambientLight color="#ff9a9a" intensity={LOOK.lights.ambient} />
      <hemisphereLight args={['#ff8f7a', '#2a0006', LOOK.lights.hemisphere]} />
      <Vessel vessel={vessel} segments={q.tubeSegments} radial={q.radialSegments} look={LOOK} />
      <RedCells key={`red-${q.redCells}`} vessel={vessel} count={q.redCells} look={LOOK} />
      <WhiteCells key={`white-${q.whiteCells}`} vessel={vessel} count={q.whiteCells} />
      <Platelets key={`platelets-${q.platelets}`} vessel={vessel} count={q.platelets} />
      <Specks key={`specks-${q.specks}`} vessel={vessel} count={q.specks} />
      <TargetMarker />
      <ScanDriver onScanned={onScanned} />
      <Player vessel={vessel} look={LOOK} onBeat={(s) => gameAudio.beat(s)} />
      <Probe />
      {q.bloom && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={LOOK.bloom.intensity} luminanceThreshold={LOOK.bloom.threshold} luminanceSmoothing={0.2} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
