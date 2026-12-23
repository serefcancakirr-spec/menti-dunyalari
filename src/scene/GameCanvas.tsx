import { useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { Color, FogExp2 } from 'three';
import { gameAudio } from '../audio/heartbeat';
import { LOOK } from '../game/looks';
import { QUALITY_SETTINGS, type Quality } from '../game/quality';
import { meter, runtime } from '../game/runtime';
import { createVessel } from '../game/vessel';
import { createFlowLine, createHeart, type HeartEvent } from '../game/heart';
import { HeartCells, HeartWalls } from './Heart';
import { HeartPlayer } from './HeartPlayer';
import { Alveoli, alveolusCentres, BreathDriver, GasPuffs, type BreathEvent } from './Lungs';
import { createAlveoli } from '../game/breath';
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

/** The blood vessel of İlk Damla (Oyun Aşaması 1–4). */
function VesselWorld({ quality, onScanned }: { quality: Quality; onScanned: (kind: TargetKind) => void }) {
  const vessel = useMemo(createVessel, []);
  const q = QUALITY_SETTINGS[quality];
  return (
    <>
      <Vessel vessel={vessel} segments={q.tubeSegments} radial={q.radialSegments} look={LOOK} />
      <RedCells key={`red-${q.redCells}`} vessel={vessel} count={q.redCells} look={LOOK} />
      <WhiteCells key={`white-${q.whiteCells}`} vessel={vessel} count={q.whiteCells} />
      <Platelets key={`platelets-${q.platelets}`} vessel={vessel} count={q.platelets} />
      <Specks key={`specks-${q.specks}`} vessel={vessel} count={q.specks} />
      <TargetMarker />
      <ScanDriver onScanned={onScanned} />
      <Player vessel={vessel} look={LOOK} onBeat={(s) => gameAudio.beat(s)} />
    </>
  );
}

/** The heart of Dört Oda (Oyun Aşaması 5) and Nefes Teslimatı (Oyun Aşaması 6: with the air sacs in the lungs). */
function HeartWorld({
  quality,
  onHeartEvent,
  breath,
  start,
  onBreath,
}: {
  quality: Quality;
  onHeartEvent: (e: HeartEvent) => void;
  breath: boolean;
  start: 'vena-cava' | 'sag-karincik';
  onBreath: (e: BreathEvent) => void;
}) {
  const heart = useMemo(createHeart, []);
  const line = useMemo(() => createFlowLine(heart), [heart]);
  const alveoli = useMemo(() => (breath ? createAlveoli(heart) : undefined), [heart, breath]);
  const centres = useMemo(() => (alveoli ? alveolusCentres(heart, alveoli) : []), [heart, alveoli]);
  const angles = useMemo(() => alveoli?.map((a) => a.angle), [alveoli]);
  const q = QUALITY_SETTINGS[quality];
  const cells = Math.round(q.redCells * 0.6);
  return (
    <>
      <HeartWalls heart={heart} perUnit={q.tubeSegments / 300} radial={q.radialSegments} />
      <HeartCells key={`heart-cells-${cells}`} line={line} count={cells} alveolusAngles={angles} />
      {alveoli && (
        <>
          <Alveoli centres={centres} />
          <GasPuffs centres={centres} />
          <BreathDriver onBreath={onBreath} />
        </>
      )}
      <HeartPlayer heart={heart} line={line} look={LOOK} onBeat={(s) => gameAudio.beat(s)} onEvent={onHeartEvent} start={start} alveoli={alveoli} />
    </>
  );
}

export default function GameCanvas({
  quality,
  scene,
  onLost,
  onScanned,
  onHeartEvent,
  breath = false,
  start = 'vena-cava',
  onBreath = () => {},
}: {
  quality: Quality;
  scene: 'vessel' | 'heart';
  onLost: () => void;
  onScanned: (kind: TargetKind) => void;
  onHeartEvent: (e: HeartEvent) => void;
  breath?: boolean;
  start?: 'vena-cava' | 'sag-karincik';
  onBreath?: (e: BreathEvent) => void;
}) {
  const q = QUALITY_SETTINGS[quality];
  const dpr = Math.min(q.dpr, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);
  return (
    <Canvas
      key={`canvas-${q.antialias}`}
      data-testid="game-canvas"
      data-scene={scene}
      dpr={dpr}
      gl={{ antialias: q.antialias, powerPreference: 'high-performance' }}
      camera={{ fov: 68, near: 0.05, far: 160 }}
      onCreated={({ scene: s }) => {
        s.background = new Color(LOOK.deep);
        s.fog = new FogExp2(LOOK.deep, scene === 'heart' ? 0.035 : LOOK.fogDensity);
      }}
    >
      <ContextWatch onLost={onLost} />
      <ambientLight color="#ff9a9a" intensity={LOOK.lights.ambient} />
      <hemisphereLight args={['#ff8f7a', '#2a0006', LOOK.lights.hemisphere]} />
      {scene === 'heart' ? <HeartWorld quality={quality} onHeartEvent={onHeartEvent} breath={breath} start={start} onBreath={onBreath} /> : <VesselWorld quality={quality} onScanned={onScanned} />}
      <Probe />
      {q.bloom && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={LOOK.bloom.intensity} luminanceThreshold={LOOK.bloom.threshold} luminanceSmoothing={0.2} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
