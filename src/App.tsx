import { lazy, Suspense, useCallback, useEffect, useState, type CSSProperties } from 'react';
import { gameAudio } from './audio/heartbeat';
import { keysVector } from './game/joystick';
import { LOOKS, sampleLabel, samplesFromQuery, type LookId, type MentiForm } from './game/looks';
import { startState, type AutoState } from './game/quality';
import { input, resetRuntime, runtime } from './game/runtime';
import { Hud } from './ui/Hud';
import { SamplePicker } from './ui/SamplePicker';
import { TitleScreen } from './ui/TitleScreen';

// The 3D part is loaded only when the game starts, so the title screen opens fast.
const GameCanvas = lazy(() => import('./scene/GameCanvas'));

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

const KEYS: Record<string, 'left' | 'right' | 'up' | 'down' | 'boost'> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'boost',
};

export default function App() {
  const [screen, setScreen] = useState<'title' | 'play'>('title');
  const [paused, setPaused] = useState(false);
  const [auto, setAuto] = useState<AutoState>(() => startState('medium'));
  const [webgl] = useState(hasWebGL);
  const [look, setLook] = useState<LookId>(() => samplesFromQuery(window.location.search).look);
  const [menti, setMenti] = useState<MentiForm>(() => samplesFromQuery(window.location.search).menti);

  const start = () => {
    resetRuntime();
    runtime.started = true;
    gameAudio.start();
    setAuto(startState('medium'));
    setPaused(false);
    setScreen('play');
  };

  const pause = useCallback((on: boolean) => {
    runtime.paused = on;
    setPaused(on);
    if (on) gameAudio.suspend();
    else gameAudio.resume();
  }, []);

  // keyboard steering while playing
  useEffect(() => {
    if (screen !== 'play') return;
    const held = { left: false, right: false, up: false, down: false };
    const apply = () => {
      const v = keysVector(held);
      input.keyX = v.x;
      input.keyY = v.y;
    };
    const down = (e: KeyboardEvent) => {
      const k = KEYS[e.code];
      if (!k) {
        if (e.code === 'Escape' || e.code === 'KeyP') pause(!runtime.paused);
        return;
      }
      e.preventDefault();
      if (k === 'boost') input.boostKey = true;
      else held[k] = true;
      apply();
    };
    const up = (e: KeyboardEvent) => {
      const k = KEYS[e.code];
      if (!k) return;
      if (k === 'boost') input.boostKey = false;
      else held[k] = false;
      apply();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [screen, pause]);

  // a hidden tab pauses the game (and its sound)
  useEffect(() => {
    if (screen !== 'play') return;
    const onHide = () => {
      if (document.hidden) pause(true);
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [screen, pause]);

  if (screen === 'title') return <TitleScreen onStart={start} webgl={webgl} look={look} menti={menti} onLook={setLook} onMenti={setMenti} />;

  return (
    <main className="play" data-testid="play-screen" data-look={look} data-menti={menti}>
      <Suspense fallback={<div className="loading">Damar yükleniyor…</div>}>
        <GameCanvas quality={auto.quality} look={LOOKS[look]} menti={menti} />
      </Suspense>
      <div className="vignette" aria-hidden="true" style={{ '--vignette': LOOKS[look].vignette } as CSSProperties} />
      <Hud auto={auto} setAuto={setAuto} onPause={() => pause(true)} look={look} menti={menti} sample={sampleLabel(look, menti)} />
      {paused && (
        <div className="pause" data-testid="pause-overlay" role="dialog" aria-modal="true" aria-labelledby="pause-title">
          <div className="pause-box">
            <h2 id="pause-title">Duraklatıldı</h2>
            <SamplePicker look={look} menti={menti} onLook={setLook} onMenti={setMenti} compact />
            <button type="button" className="start" data-testid="button-resume" onClick={() => pause(false)}>
              Devam et
            </button>
            <button
              type="button"
              className="secondary"
              data-testid="button-title"
              onClick={() => {
                runtime.paused = false;
                setPaused(false);
                gameAudio.suspend();
                resetRuntime();
                setScreen('title');
              }}
            >
              Başlangıç ekranı
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
