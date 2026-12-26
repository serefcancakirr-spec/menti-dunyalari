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
import { Alveoli, alveolusCentres, BreathDriver, GasPuffs, spotDirections, type BreathEvent } from './Lungs';
import { createSpots } from '../game/breath';
import { FIBRE_OUT, MuscleFibres } from './Muscle';
import { Platelets, RedCells, Specks, WhiteCells } from './BloodCells';
import { ScanDriver, TargetMarker } from './Mission3D';
import type { HeartStart, TargetKind } from '../game/mission';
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

/**
 * The heart of Dört Oda (Oyun Aşaması 5), Nefes Teslimatı (Oyun Aşaması 6: with the air sacs in the lungs)
 * and Kas Acil Durumu (Oyun Aşaması 7: with the muscle fibres in the leg muscle's capillaries).
 */
function HeartWorld({
  quality,
  onHeartEvent,
  breath,
  muscle,
  tour,
  start,
  onBreath,
}: {
  quality: Quality;
  onHeartEvent: (e: HeartEvent) => void;
  breath: boolean;
  muscle: boolean;
  tour: boolean;
  start: HeartStart;
  onBreath: (e: BreathEvent) => void;
}) {
  const heart = useMemo(createHeart, []);
  const line = useMemo(() => createFlowLine(heart), [heart]);
  // the air sacs (Nefes Teslimatı), the muscle fibres (Kas Acil Durumu) or both (Tam Tur, Oyun Aşaması 8)
  const lungs = breath || tour;
  const legs = muscle || tour;
  const places = useMemo(() => {
    const lung = lungs ? createSpots(heart, 'lung') : undefined;
    const body = legs ? createSpots(heart, 'body') : undefined;
    return {
      spots: lung || body ? { lung, body } : undefined,
      lungCentres: lung ? alveolusCentres(heart, lung, 'lung') : [],
      bodyCentres: body ? alveolusCentres(heart, body, 'body', FIBRE_OUT) : [],
      bodyDirections: body ? spotDirections(heart, body, 'body') : [],
      angles: lung || body ? { lung: lung?.map((a) => a.angle), body: body?.map((a) => a.angle) } : undefined,
    };
  }, [heart, lungs, legs]);
  const q = QUALITY_SETTINGS[quality];
  const cells = Math.round(q.redCells * 0.6);
  return (
    <>
      <HeartWalls heart={heart} perUnit={q.tubeSegments / 300} radial={q.radialSegments} muscle={legs} signs={!tour} />
      <HeartCells key={`heart-cells-${cells}`} line={line} count={cells} spotAngles={places.angles} />
      {lungs && (
        <>
          <Alveoli centres={places.lungCentres} />
          <GasPuffs centres={places.lungCentres} place="lung" />
        </>
      )}
      {legs && (
        <>
          <MuscleFibres centres={places.bodyCentres} directions={places.bodyDirections} />
          <GasPuffs centres={places.bodyCentres} place="body" />
        </>
      )}
      {places.spots && <BreathDriver onBreath={onBreath} />}
      <HeartPlayer heart={heart} line={line} look={LOOK} onBeat={(s) => gameAudio.beat(s)} onEvent={onHeartEvent} start={start} spots={places.spots} />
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
  muscle = false,
  tour = false,
  start = 'vena-cava',
  onBreath = () => {},
}: {
  quality: Quality;
  scene: 'vessel' | 'heart';
  onLost: () => void;
  onScanned: (kind: TargetKind) => void;
  onHeartEvent: (e: HeartEvent) => void;
  breath?: boolean;
  muscle?: boolean;
  /** Tam Tur (Oyun Aşaması 8): no signposts, the air sacs and the muscle fibres. */
  tour?: boolean;
  start?: HeartStart;
  onBreath?: (e: BreathEvent) => void;
}) {
  const q = QUALITY_SETTINGS[quality];
  const dpr = Math.min(q.dpr, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);
  return (
    <Canvas
      key={`canvas-${q.antialias}`}
      data-testid="game-canvas"
      data-scene={scene}
      data-signs={String(scene === 'heart' && !tour)}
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
      {scene === 'heart' ? <HeartWorld quality={quality} onHeartEvent={onHeartEvent} breath={breath} muscle={muscle} tour={tour} start={start} onBreath={onBreath} /> : <VesselWorld quality={quality} onScanned={onScanned} />}
      <Probe />
      {q.bloom && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={LOOK.bloom.intensity} luminanceThreshold={LOOK.bloom.threshold} luminanceSmoothing={0.2} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
