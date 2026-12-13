import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { gameAudio } from './audio/heartbeat';
import { keysVector } from './game/joystick';
import { problemOf, type Problem } from './game/problem';
import { chooseByHand, startState, type AutoState } from './game/quality';
import { input, meter, resetRuntime, runtime } from './game/runtime';
import { queryOf, routeFromQuery, type Grade, type Route, type World } from './game/worlds';
import { Hud } from './ui/Hud';
import { Hub } from './ui/Hub';
import { ProblemPanel, SceneGuard } from './ui/Problem';
import { WorldIntro } from './ui/WorldIntro';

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

/** Changes the address without loading the page again (so the browser's back button works). */
function setAddress(route: Route, push: boolean) {
  const url = window.location.pathname + queryOf(route) + window.location.hash;
  if (push) window.history.pushState({ menti: route.screen }, '', url);
  else window.history.replaceState({ menti: route.screen }, '', url);
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => routeFromQuery(window.location.search));
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [auto, setAuto] = useState<AutoState>(() => startState('medium'));
  const [webgl] = useState(hasWebGL);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [attempt, setAttempt] = useState(0);
  // The 3D part is loaded only when the game starts, so the first screen opens fast.
  // A new attempt loads it again (after a file that could not be loaded).
  const GameCanvas = useMemo(() => lazy(() => import('./scene/GameCanvas')), [attempt]);

  const stopGame = useCallback(() => {
    runtime.paused = false;
    setPaused(false);
    setProblem(null);
    gameAudio.suspend();
    resetRuntime();
    setPlaying(false);
  }, []);

  // the browser's back and forward buttons
  useEffect(() => {
    const onPop = () => {
      stopGame();
      setRoute(routeFromQuery(window.location.search));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [stopGame]);

  const chooseGrade = (grade: Grade) => {
    const r: Route = { screen: 'hub', grade };
    setAddress(r, false);
    setRoute(r);
  };
  const openWorld = (world: World) => {
    const r: Route = { screen: 'world', world };
    setAddress(r, true);
    setRoute(r);
  };
  const backToWorlds = (grade: Grade) => {
    stopGame();
    if (window.history.state?.menti === 'world') {
      window.history.back(); // the page we came from (popstate shows it)
      return;
    }
    const r: Route = { screen: 'hub', grade };
    setAddress(r, false);
    setRoute(r);
  };

  const start = () => {
    resetRuntime();
    runtime.started = true;
    gameAudio.start();
    setAuto(startState('medium'));
    setPaused(false);
    setProblem(null);
    setPlaying(true);
  };

  const pause = useCallback((on: boolean) => {
    runtime.paused = on;
    setPaused(on);
    if (on) gameAudio.suspend();
    else gameAudio.resume();
  }, []);

  const report = useCallback((p: Problem) => {
    runtime.paused = true;
    gameAudio.suspend();
    setPaused(false);
    setProblem(p);
  }, []);
  const onLost = useCallback(() => report(problemOf('lost')), [report]);
  const onError = useCallback((e: Error) => report(problemOf('error', `${e.name}: ${e.message}`)), [report]);
  const retryLow = () => {
    meter.reset();
    setAuto(chooseByHand('low'));
    setProblem(null);
    setAttempt((a) => a + 1);
    runtime.paused = false;
    gameAudio.resume();
  };

  // keyboard steering while playing
  useEffect(() => {
    if (!playing) return;
    const held = { left: false, right: false, up: false, down: false };
    const apply = () => {
      const v = keysVector(held);
      input.keyX = v.x;
      input.keyY = v.y;
    };
    const down = (e: KeyboardEvent) => {
      const k = KEYS[e.code];
      if (!k) {
        if ((e.code === 'Escape' || e.code === 'KeyP') && !problem) pause(!runtime.paused);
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
  }, [playing, pause, problem]);

  // a hidden tab pauses the game (and its sound)
  useEffect(() => {
    if (!playing) return;
    const onHide = () => {
      if (document.hidden && !problem) pause(true);
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [playing, pause, problem]);

  if (route.screen === 'hub') return <Hub grade={route.grade} onGrade={chooseGrade} onOpen={openWorld} />;
  const world = route.world;
  if (!playing) return <WorldIntro world={world} onStart={start} onBack={() => backToWorlds(world.grade)} webgl={webgl} />;

  return (
    <main className="play" data-testid="play-screen" data-world={world.id}>
      {!problem && (
        <SceneGuard key={attempt} onError={onError}>
          <Suspense fallback={<div className="loading">Damar yükleniyor…</div>}>
            <GameCanvas quality={auto.quality} onLost={onLost} />
          </Suspense>
        </SceneGuard>
      )}
      <div className="vignette" aria-hidden="true" />
      <Hud auto={auto} setAuto={setAuto} onPause={() => pause(true)} />
      {paused && !problem && (
        <div className="pause" data-testid="pause-overlay" role="dialog" aria-modal="true" aria-labelledby="pause-title">
          <div className="pause-box">
            <h2 id="pause-title">Duraklatıldı</h2>
            <button type="button" className="start" data-testid="button-resume" onClick={() => pause(false)}>
              Devam et
            </button>
            <button type="button" className="secondary" data-testid="button-title" onClick={stopGame}>
              Dünya girişine dön
            </button>
            <button type="button" className="secondary" data-testid="button-pause-worlds" onClick={() => backToWorlds(world.grade)}>
              Dünyalara dön
            </button>
          </div>
        </div>
      )}
      {problem && <ProblemPanel problem={problem} onRetry={retryLow} onBack={() => backToWorlds(world.grade)} />}
    </main>
  );
}
