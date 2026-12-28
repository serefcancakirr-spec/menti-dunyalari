import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gameAudio } from './audio/heartbeat';
import { keysVector } from './game/joystick';
import {
  BREATH_NOTES,
  breathWant,
  CARDS,
  evidenceFound,
  firstStep,
  goalReached,
  HEART_NOTES,
  ILK_DAMLA,
  isMap,
  isSprint,
  kindOfStep,
  loadGoal,
  missionById,
  MUSCLE_NOTES,
  placeOfStep,
  TOUR_NOTES,
  type CardId,
  type Mission,
  type MissionStep,
  type TargetKind,
} from './game/mission';
import { EVIDENCE, extraAfterLoad, RUNNER_EXTRA } from './game/breath';
import { STOP_BY_ID } from './game/tour';
import { FIBRE_LIMIT, muscleAfterRelease, REST_BPM, SPRINT_BPM, SPRINT_SECONDS, SPRINT_START } from './game/muscle';
import type { BreathEvent } from './scene/Lungs';
import type { HeartEvent } from './game/heart';
import { problemOf, type Problem } from './game/problem';
import { clearProgress, deviceStore, missionKey, readProgress, saveProgress, withCard, withMission } from './game/progress';
import { chooseByHand, startState, type AutoState } from './game/quality';
import { input, meter, resetRuntime, runtime } from './game/runtime';
import { queryOf, routeFromQuery, type Grade, type Route, type World } from './game/worlds';
import { Hud, type MissionView } from './ui/Hud';
import { Hub } from './ui/Hub';
import { ArchiveOverlay, EvidenceOverlay, MissionDone, NewCard } from './ui/MissionUI';
import { ProblemPanel, SceneGuard } from './ui/Problem';
import { MapBuilder } from './ui/TourMap';
import { WorldIntro } from './ui/WorldIntro';
import { LabGame } from './lab/LabGame';

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

const KEYS: Record<string, 'left' | 'right' | 'up' | 'down' | 'boost' | 'scan' | 'load'> = {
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
  KeyR: 'load',
};

/** Nefes Teslimatı: the step where the runner speeds up (more carbon dioxide in the blood). */
const isRunner = (st: MissionStep | undefined) => !!st?.goal && 'load' in st.goal && !!st.goal.runner;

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
  const [modal, setModal] = useState<null | { kind: 'card'; card: CardId } | { kind: 'archive' } | { kind: 'evidence' } | { kind: 'map' } | { kind: 'done' }>(null);
  // Oyun Aşaması 6: red blood cells loaded in the current step, and a note to show when the card closes
  const [loads, setLoads] = useState(0);
  const loadsRef = useRef(0);
  const afterCard = useRef('');
  const stepRef = useRef(step);
  stepRef.current = step;
  // Oyun Aşaması 11: in a mission where the student picks the order (Baraj ve Su Kulesi), the steps finished so far;
  // `step` is then how many are finished
  const [picked, setPicked] = useState<number[]>([]);
  const pickedRef = useRef(picked);
  pickedRef.current = picked;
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
    const gas = !!mission.breath || !!mission.muscle || !!mission.tour;
    runtime.breath.on = playing && gas;
    // Tam Tur: the lungs first, then the muscle
    runtime.breath.place = placeOfStep(mission, step);
    runtime.breath.want = playing && gas ? breathWant(mission.steps[step]) : null;
    runtime.breath.progress = 0;
    loadsRef.current = 0;
    setLoads(0);
  }, [playing, step, mission]);

  const finishStep = useCallback(
    (s: number) => {
      const st = mission.steps[s];
      if (!st) return;
      runtime.paused = true;
      runtime.want = null;
      const date = new Date().toISOString();
      const done = mission.pick ? [...pickedRef.current.filter((x) => x !== s), s] : [];
      const last = mission.pick ? done.length === mission.steps.length : s === mission.steps.length - 1;
      let p = withCard(savedRef.current.progress, st.card, date);
      if (last) p = withMission(p, missionKey(mission.world, mission.id), date);
      const store = deviceStore();
      if (savedRef.current.readable) saveProgress(store, p);
      setSaved({ progress: p, readable: savedRef.current.readable });
      if (mission.pick) setPicked(done);
      setStep(mission.pick ? done.length : s + 1);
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
      const tourWant = mission.tour ? breathWant(mission.steps[stepRef.current]) : null;
      if (e.type === 'wrong' && e.exit.why) say(e.exit.why, 7);
      else if (mission.tour && e.type === 'enter') say(TOUR_NOTES.room(STOP_BY_ID[e.room].name), 5);
      else if (mission.tour && e.type === 'wall') {
        if (!noteRef.current) say(TOUR_NOTES.wall, 3);
      } else if (mission.tour && e.type === 'zone' && e.zone === 'lung' && tourWant) say(TOUR_NOTES.lung, 6);
      else if (mission.tour && e.type === 'zone' && e.zone === 'body' && tourWant) say(TOUR_NOTES.body, 6);
      else if (e.type === 'wait') {
        if (!soundTold.current) {
          soundTold.current = true;
          say(HEART_NOTES.sound, 9);
        } else if (noteRef.current !== HEART_NOTES.sound) say(HEART_NOTES.wait, 3);
      } else if (e.type === 'wall') {
        if (!noteRef.current) say(HEART_NOTES.wall, 3);
      } else if (e.type === 'zone') {
        if (e.zone === 'lung') say(mission.breath ? BREATH_NOTES.lung : HEART_NOTES.lung, 6);
        else if (e.zone === 'body') say(mission.muscle ? MUSCLE_NOTES.body : HEART_NOTES.body, 6);
        else if (mission.breath && runtime.breath.s >= 0 && breathWant(mission.steps[stepRef.current])) say(BREATH_NOTES.left, 6);
        else if (mission.muscle && e.zone === 'vein' && runtime.breath.s >= 0 && breathWant(mission.steps[stepRef.current])) say(MUSCLE_NOTES.left, 6);
      } else if (e.type === 'pass' && e.exit.valve) say(HEART_NOTES.passed(e.exit.valve.name), 4);
      const st = mission.steps[stepRef.current];
      const ev = { type: e.type, room: e.type === 'enter' ? e.room : undefined, exitId: e.type === 'pass' ? e.exit.id : undefined };
      if (goalReached(st, ev)) finishStep(stepRef.current);
    },
    [mission, finishStep, say],
  );
  /** Nefes Teslimatı: when the runner's step begins, carbon dioxide rises and breathing speeds up. */
  const runnerStarts = useCallback(() => {
    runtime.breath.extra = RUNNER_EXTRA;
    say(BREATH_NOTES.runner, 9);
  }, [say]);
  /** Kas Acil Durumu: the runner sprints: the heart beats faster, the muscle needs oxygen before the time is up. */
  const sprintStarts = useCallback(
    (tired = false) => {
      const b = runtime.breath;
      runtime.bpm = SPRINT_BPM;
      b.muscle = SPRINT_START;
      b.timeLeft = SPRINT_SECONDS;
      b.timed = true;
      b.used = [];
      loadsRef.current = 0;
      setLoads(0);
      say(tired ? MUSCLE_NOTES.tired : MUSCLE_NOTES.sprint, 9);
    },
    [say],
  );
  const onBreath = useCallback(
    (e: BreathEvent) => {
      const s = stepRef.current;
      const st = mission.steps[s];
      const want = breathWant(st);
      if (e.type === 'timeout') {
        // no penalty: the time and the count start again, nothing is erased
        if (isSprint(st)) sprintStarts(true);
        return;
      }
      if (e.type === 'scanned') {
        if (want === 'scan') finishStep(s);
        return;
      }
      if (want !== 'load') return;
      const goal = loadGoal(st);
      const n = loadsRef.current + 1;
      loadsRef.current = n;
      setLoads(n);
      if (mission.tour) {
        if (n >= goal) finishStep(s);
        else say(runtime.breath.place === 'body' ? TOUR_NOTES.released(n, goal) : TOUR_NOTES.loaded(n, goal), 3);
        return;
      }
      if (mission.muscle) {
        runtime.breath.muscle = muscleAfterRelease(runtime.breath.muscle);
        if (n >= goal) {
          runtime.breath.timed = false;
          finishStep(s);
        } else if (n === 1 && !isSprint(st)) say(MUSCLE_NOTES.darker, 5);
        else if (isSprint(st) && runtime.breath.near >= 0 && (runtime.breath.used[runtime.breath.near] ?? 0) >= FIBRE_LIMIT) say(MUSCLE_NOTES.next, 3);
        else if (!noteRef.current || noteRef.current.startsWith('Oksijen kasa geçti')) say(MUSCLE_NOTES.released(n, goal), 3);
        return;
      }
      if (isRunner(st)) runtime.breath.extra = extraAfterLoad(runtime.breath.extra);
      if (n >= goal) {
        // the next evidence is told when the card closes
        afterCard.current = BREATH_NOTES.evidence(EVIDENCE[isRunner(st) ? 2 : 1]);
        finishStep(s);
      } else if (!isRunner(st) && n === 1) say(BREATH_NOTES.evidence(EVIDENCE[0]), 5);
      // the count is in the task too: it never hides an evidence note or the runner's note
      else if (!noteRef.current || noteRef.current.startsWith('Alyuvar oksijen aldı')) say(BREATH_NOTES.loaded(n, goal), 3);
    },
    [mission, finishStep, say, sprintStarts],
  );
  const closeCard = () => {
    const done = stepRef.current >= mission.steps.length;
    setModal(done ? { kind: 'done' } : null);
    if (done) {
      // after the sprint the runner slows down and the heart calms
      runtime.bpm = REST_BPM;
      return;
    }
    if (afterCard.current) {
      say(afterCard.current, 5);
      afterCard.current = '';
    }
    if (isRunner(mission.steps[stepRef.current])) runnerStarts();
    if (mission.muscle && isSprint(mission.steps[stepRef.current])) sprintStarts();
    if (mission.tour && isMap(mission.steps[stepRef.current])) openMap();
  };
  /** Tam Tur: the loop is done, the student builds the map of the blood's way (the game waits meanwhile). */
  const openMap = () => {
    setModal({ kind: 'map' });
    say(TOUR_NOTES.map, 6);
  };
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
    // the laboratory has no heartbeat sound
    if (m.scene !== 'lab') gameAudio.start();
    setAuto(startState('medium'));
    setPaused(false);
    setProblem(null);
    setModal(null);
    afterCard.current = '';
    const first = firstStep(m, (id) => !!savedRef.current.progress.archive[id]);
    // a mission with stations goes on with the stations whose cards are still missing (all of them once it is finished)
    const had = m.steps.map((st, i) => (savedRef.current.progress.archive[st.card] ? i : -1)).filter((i) => i >= 0);
    const resumed = m.pick && had.length < m.steps.length ? had : [];
    setPicked(resumed);
    setStep(m.pick ? resumed.length : first);
    if (m.breath && isRunner(m.steps[first])) runnerStarts();
    else if (m.muscle && isSprint(m.steps[first])) sprintStarts();
    else if (m.tour && isMap(m.steps[first])) {
      setModal({ kind: 'map' });
      say(TOUR_NOTES.map, 6);
    } else if (m.scene === 'heart') say(m.breath ? BREATH_NOTES.start : m.muscle ? MUSCLE_NOTES.start : m.tour ? TOUR_NOTES.start : HEART_NOTES.start, 7);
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

  // keyboard steering while playing (not in the laboratory: there the keyboard works the buttons)
  useEffect(() => {
    if (!playing || mission.scene === 'lab') return;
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
      else if (k === 'load') input.loadKey = true;
      else held[k] = true;
      apply();
    };
    const up = (e: KeyboardEvent) => {
      const k = KEYS[e.code];
      if (!k) return;
      if (k === 'boost') input.boostKey = false;
      else if (k === 'scan') input.scanKey = false;
      else if (k === 'load') input.loadKey = false;
      else held[k] = false;
      apply();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [playing, pause, paused, problem, modal, mission.scene]);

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
  const pauseBox = paused && !problem && !modal && (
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
  );

  // Oyun Aşaması 9: the laboratory (9th grade Physics)
  if (mission.scene === 'lab')
    return (
      <main className="play lab-play" data-testid="play-screen" data-world={world.id} data-mission={mission.id}>
        {!problem && (
          <LabGame
            key={`${attempt}-${step}`}
            mission={mission}
            step={step}
            done={mission.pick ? picked : undefined}
            found={foundCount}
            dpr={auto.quality === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)}
            onSolved={(s) => finishStep(s)}
            onArchive={() => setModal({ kind: 'archive' })}
            onPause={() => pause(true)}
            onError={onError}
          />
        )}
        {modal?.kind === 'card' && !problem && <NewCard id={modal.card} mission={mission} count={Math.min(step, total)} onClose={closeCard} />}
        {modal?.kind === 'archive' && !problem && <ArchiveOverlay mission={mission} found={found} onClose={() => setModal(null)} />}
        {modal?.kind === 'done' && !problem && (
          <MissionDone mission={mission} note={mission.next} continueLabel="Laboratuvarda kal" onContinue={() => setModal(null)} onIntro={stopGame} />
        )}
        {pauseBox}
        {problem && <ProblemPanel problem={problem} onRetry={retryLow} onBack={() => backToWorlds(world.grade)} />}
      </main>
    );

  const current = mission.steps[step];
  const want = mission.breath || mission.muscle || mission.tour ? breathWant(current) : null;
  const goal = loadGoal(current);
  const breath = mission.breath ? { evidence: evidenceFound(found, current ? current.card : null, loads), total: EVIDENCE.length } : undefined;
  const view: MissionView = current
    ? {
        title: mission.name,
        task: goal ? `${current.task} (${loads}/${goal})` : current.task,
        hint: current.hint,
        step,
        found: foundCount,
        total,
        scanning: !current.goal || want === 'scan',
        loading: want === 'load',
        place: mission.place,
        note,
        breath,
        muscle: !!mission.muscle,
        release: placeOfStep(mission, step) === 'body',
        tour: !!mission.tour,
      }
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
        breath,
        muscle: !!mission.muscle,
        tour: !!mission.tour,
      };

  return (
    <main className="play" data-testid="play-screen" data-world={world.id} data-mission={mission.id}>
      {!problem && (
        <SceneGuard key={attempt} onError={onError}>
          <Suspense fallback={<div className="loading">{mission.scene === 'heart' ? 'Kalp yükleniyor…' : 'Damar yükleniyor…'}</div>}>
            <GameCanvas
              quality={auto.quality}
              scene={mission.scene}
              onLost={onLost}
              onScanned={onScanned}
              onHeartEvent={onHeartEvent}
              breath={!!mission.breath}
              muscle={!!mission.muscle}
              tour={!!mission.tour}
              start={mission.start ?? 'vena-cava'}
              onBreath={onBreath}
            />
          </Suspense>
        </SceneGuard>
      )}
      <div className="vignette" aria-hidden="true" />
      <Hud
        auto={auto}
        setAuto={setAuto}
        onPause={() => pause(true)}
        mission={view}
        onArchive={() => setModal({ kind: 'archive' })}
        onEvidence={() => setModal({ kind: 'evidence' })}
      />
      {modal?.kind === 'card' && !problem && <NewCard id={modal.card} mission={mission} count={Math.min(step, total)} onClose={closeCard} />}
      {modal?.kind === 'map' && !problem && <MapBuilder onDone={() => finishStep(stepRef.current)} />}
      {modal?.kind === 'archive' && !problem && <ArchiveOverlay mission={mission} found={found} onClose={() => setModal(null)} />}
      {modal?.kind === 'evidence' && !problem && breath && <EvidenceOverlay found={breath.evidence} onClose={() => setModal(null)} />}
      {modal?.kind === 'done' && !problem && (
        <MissionDone mission={mission} note={mission.next} onContinue={() => setModal(null)} onIntro={stopGame} />
      )}
      {pauseBox}
      {problem && <ProblemPanel problem={problem} onRetry={retryLow} onBack={() => backToWorlds(world.grade)} />}
    </main>
  );
}
