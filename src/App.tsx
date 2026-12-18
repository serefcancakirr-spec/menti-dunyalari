import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gameAudio } from './audio/heartbeat';
import { keysVector } from './game/joystick';
import { CARDS, firstStep, goalReached, HEART_NOTES, ILK_DAMLA, kindOfStep, missionById, type CardId, type Mission, type TargetKind } from './game/mission';
import type { HeartEvent } from './game/heart';
import { problemOf, type Problem } from './game/problem';
import { clearProgress, deviceStore, missionKey, readProgress, saveProgress, withCard, withMission } from './game/progress';
import { chooseByHand, startState, type AutoState } from './game/quality';
import { input, meter, resetRuntime, runtime } from './game/runtime';
import { queryOf, routeFromQuery, type Grade, type Route, type World } from './game/worlds';
import { Hud, type MissionView } from './ui/Hud';
import { Hub } from './ui/Hub';
import { ArchiveOverlay, MissionDone, NewCard } from './ui/MissionUI';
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

const KEYS: Record<string, 'left' | 'right' | 'up' | 'down' | 'boost' | 'scan'> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'boost',
  KeyE: 'scan',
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

  // Oyun Aşaması 4–5: the missions "İlk Damla" and "Dört Oda" and the saved progress (only on this device)
  const [missionId, setMissionId] = useState(ILK_DAMLA.id);
  const mission = missionById(missionId) ?? ILK_DAMLA;
  const [saved, setSaved] = useState(() => readProgress(deviceStore()));
  // a short message from Menti in the heart (wrong exit, closed valve, lungs …), shown for a few seconds
  const [note, setNote] = useState('');
  const noteRef = useRef('');
  const noteTimer = useRef(0);
  const soundTold = useRef(false);
  const [step, setStep] = useState(0);
  const [modal, setModal] = useState<null | { kind: 'card'; card: CardId } | { kind: 'archive' } | { kind: 'done' }>(null);
  const stepRef = useRef(step);
  stepRef.current = step;
  const savedRef = useRef(saved);
  savedRef.current = saved;
  const found = useCallback((id: CardId) => !!saved.progress.archive[id], [saved]);

  // the 3D scene stops while the game is paused, a window is open or something went wrong
  useEffect(() => {
    runtime.paused = paused || modal !== null || problem !== null;
  }, [paused, modal, problem]);
  // what the current step wants scanned
  useEffect(() => {
    runtime.want = playing ? kindOfStep(mission, step) : null;
    runtime.scan = 0;
  }, [playing, step, mission]);

  const finishStep = useCallback(
    (s: number) => {
      const st = mission.steps[s];
      if (!st) return;
      runtime.paused = true;
      runtime.want = null;
      const date = new Date().toISOString();
      let p = withCard(savedRef.current.progress, st.card, date);
      if (s === mission.steps.length - 1) p = withMission(p, missionKey(mission.world, mission.id), date);
      const store = deviceStore();
      if (savedRef.current.readable) saveProgress(store, p);
      setSaved({ progress: p, readable: savedRef.current.readable });
      setStep(s + 1);
      setModal({ kind: 'card', card: st.card });
    },
    [mission],
  );
  const onScanned = useCallback(
    (kind: TargetKind) => {
      const st = mission.steps[stepRef.current];
      if (!st || st.goal || CARDS[st.card].kind !== kind) return;
      finishStep(stepRef.current);
    },
    [mission, finishStep],
  );
  const say = useCallback((text: string, seconds = 5) => {
    window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => {
      noteRef.current = '';
      setNote('');
    }, seconds * 1000);
    if (noteRef.current === text) return;
    noteRef.current = text;
    setNote(text);
  }, []);
  const onHeartEvent = useCallback(
    (e: HeartEvent) => {
      if (e.type === 'wrong' && e.exit.why) say(e.exit.why, 7);
      else if (e.type === 'wait') {
        if (!soundTold.current) {
          soundTold.current = true;
          say(HEART_NOTES.sound, 9);
        } else if (noteRef.current !== HEART_NOTES.sound) say(HEART_NOTES.wait, 3);
      } else if (e.type === 'wall') {
        if (!noteRef.current) say(HEART_NOTES.wall, 3);
      } else if (e.type === 'zone') {
        if (e.zone === 'lung') say(HEART_NOTES.lung, 6);
        else if (e.zone === 'body') say(HEART_NOTES.body, 6);
      } else if (e.type === 'pass' && e.exit.valve) say(HEART_NOTES.passed(e.exit.valve.name), 4);
      const st = mission.steps[stepRef.current];
      const ev = { type: e.type, room: e.type === 'enter' ? e.room : undefined, exitId: e.type === 'pass' ? e.exit.id : undefined };
      if (goalReached(st, ev)) finishStep(stepRef.current);
    },
    [mission, finishStep, say],
  );
  const closeCard = () => setModal(stepRef.current >= mission.steps.length ? { kind: 'done' } : null);
  const eraseProgress = () => {
    clearProgress(deviceStore());
    setSaved(readProgress(deviceStore()));
  };

  const stopGame = useCallback(() => {
    window.clearTimeout(noteTimer.current);
    noteRef.current = '';
    setNote('');
    runtime.paused = false;
    runtime.want = null;
    setPaused(false);
    setProblem(null);
    setModal(null);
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

  const start = (m: Mission) => {
    setMissionId(m.id);
    soundTold.current = false;
    resetRuntime();
    runtime.started = true;
    gameAudio.start();
    setAuto(startState('medium'));
    setPaused(false);
    setProblem(null);
    setModal(null);
    setStep(firstStep(m, (id) => !!savedRef.current.progress.archive[id]));
    if (m.scene === 'heart') say(HEART_NOTES.start, 7);
    setPlaying(true);
  };

  const pause = useCallback((on: boolean) => {
    setPaused(on);
    if (on) gameAudio.suspend();
    else gameAudio.resume();
  }, []);

  const report = useCallback((p: Problem) => {
    runtime.paused = true;
    gameAudio.suspend();
    setPaused(false);
    setModal(null);
    setProblem(p);
  }, []);
  const onLost = useCallback(() => report(problemOf('lost')), [report]);
  const onError = useCallback((e: Error) => report(problemOf('error', `${e.name}: ${e.message}`)), [report]);
  const retryLow = () => {
    meter.reset();
    setAuto(chooseByHand('low'));
    setProblem(null);
    setAttempt((a) => a + 1);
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
        if ((e.code === 'Escape' || e.code === 'KeyP') && !problem && !modal) pause(!paused);
        return;
      }
      e.preventDefault();
      if (k === 'boost') input.boostKey = true;
      else if (k === 'scan') input.scanKey = true;
      else held[k] = true;
      apply();
    };
    const up = (e: KeyboardEvent) => {
      const k = KEYS[e.code];
      if (!k) return;
      if (k === 'boost') input.boostKey = false;
      else if (k === 'scan') input.scanKey = false;
      else held[k] = false;
      apply();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [playing, pause, paused, problem, modal]);

  // a hidden tab pauses the game (and its sound)
  useEffect(() => {
    if (!playing) return;
    const onHide = () => {
      if (document.hidden && !problem) pause(true);
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [playing, pause, problem]);

  if (route.screen === 'hub') return <Hub grade={route.grade} onGrade={chooseGrade} onOpen={openWorld} progress={saved.progress} />;
  const world = route.world;
  if (!playing)
    return (
      <WorldIntro
        world={world}
        onStart={start}
        onBack={() => backToWorlds(world.grade)}
        webgl={webgl}
        progress={saved.progress}
        readable={saved.readable}
        onErase={eraseProgress}
      />
    );

  const total = mission.steps.length;
  const foundCount = mission.steps.filter((s) => found(s.card)).length;
  const current = mission.steps[step];
  const view: MissionView = current
    ? { title: mission.name, task: current.task, hint: current.hint, step, found: foundCount, total, scanning: !current.goal, place: mission.place, note }
    : {
        title: `${mission.name} tamamlandı`,
        task: mission.scene === 'heart' ? 'Kalpte ve damarlarda serbestçe dolaşabilirsin.' : 'Damarda serbestçe dolaşabilirsin.',
        hint: mission.next,
        step,
        found: foundCount,
        total,
        scanning: false,
        place: mission.place,
        note,
      };

  return (
    <main className="play" data-testid="play-screen" data-world={world.id} data-mission={mission.id}>
      {!problem && (
        <SceneGuard key={attempt} onError={onError}>
          <Suspense fallback={<div className="loading">{mission.scene === 'heart' ? 'Kalp yükleniyor…' : 'Damar yükleniyor…'}</div>}>
            <GameCanvas quality={auto.quality} scene={mission.scene} onLost={onLost} onScanned={onScanned} onHeartEvent={onHeartEvent} />
          </Suspense>
        </SceneGuard>
      )}
      <div className="vignette" aria-hidden="true" />
      <Hud auto={auto} setAuto={setAuto} onPause={() => pause(true)} mission={view} onArchive={() => setModal({ kind: 'archive' })} />
      {modal?.kind === 'card' && !problem && <NewCard id={modal.card} mission={mission} count={Math.min(step, total)} onClose={closeCard} />}
      {modal?.kind === 'archive' && !problem && <ArchiveOverlay mission={mission} found={found} onClose={() => setModal(null)} />}
      {modal?.kind === 'done' && !problem && (
        <MissionDone mission={mission} note={mission.next} onContinue={() => setModal(null)} onIntro={stopGame} />
      )}
      {paused && !problem && !modal && (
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
