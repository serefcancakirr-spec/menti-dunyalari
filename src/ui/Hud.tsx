/**
 * Everything drawn on top of the 3D picture: where we are, the smoothness meter with the quality
 * buttons, sound and pause, the steering stick and the boost button. Reads the game values a few
 * times a second (src/game/runtime.ts). Nothing is saved.
 */

import { useEffect, useState } from 'react';
import { gameAudio } from '../audio/heartbeat';
import { autoAdjust, chooseByHand, QUALITIES, QUALITY_NAMES, type AutoState } from '../game/quality';
import { meter, runtime } from '../game/runtime';
import { BoostButton, Stick } from './Stick';
import { LoadButton, ScanButton } from './MissionUI';
import { breathingFast, co2Of, levelOf } from '../game/breath';
import { muscleLevel, secondsShown } from '../game/muscle';
import { stopAt, type StopId } from '../game/tour';
import { TourMap } from './TourMap';
import { MentiArt } from '../menti/menti-art';

/** What the mission box shows (Oyun Aşaması 4). */
export interface MissionView {
  title: string;
  task: string;
  hint: string;
  step: number;
  found: number;
  total: number;
  /** A scan is wanted (the "Tara" button is shown). */
  scanning: boolean;
  /** "Atardamar" or "Kalp". */
  place: string;
  /** Oyun Aşaması 5: a short message from Menti ('' = none). */
  note: string;
  /** Oyun Aşaması 6: the "Yükle" button is shown. */
  loading?: boolean;
  /** Oyun Aşaması 6: Menti's meter (oxygen, carbon dioxide, breathing) and the evidence notebook (found / total). */
  breath?: { evidence: number; total: number };
  /** Oyun Aşaması 7: Kas Acil Durumu (the muscle's meter; the third button is "Bırak"). */
  muscle?: boolean;
  /** The third button gives oxygen away ("Bırak", in the muscle) instead of loading it ("Yükle"). */
  release?: boolean;
  /** Oyun Aşaması 8: Tam Tur (the small circulation map lights up the places Menti has been). */
  tour?: boolean;
}

const TICK_MS = 250;

function fpsClass(fps: number): string {
  if (fps >= 45) return 'is-good';
  if (fps >= 28) return 'is-ok';
  return 'is-slow';
}

export function Hud({
  auto,
  setAuto,
  onPause,
  mission,
  onArchive,
  onEvidence,
}: {
  auto: AutoState;
  setAuto: (s: AutoState | ((s: AutoState) => AutoState)) => void;
  onPause: () => void;
  mission: MissionView;
  onArchive: () => void;
  onEvidence?: () => void;
}) {
  const [stats, setStats] = useState({ now: 0, avg: 0, low: 0, seconds: 0, distance: 0, x: 0, y: 0, speed: 0, scan: 0, ready: false, slowed: false, target: '', tdist: 0, tdx: 0, tdy: 0, talong: 0, piece: '', wall: false, exit: '', valve: 0, wdx: 0, wdy: 0, xdx: 0, xdy: 0, oxygen: 0, room: '', zone: '', co2: 0, alvNear: -1, alvIn: false, alvAlong: 0, alvDx: 0, alvDy: 0, alvS: -1, loads: 0, muscle: 0, bpm: 75, timed: false, timeLeft: 0, fibreMost: 0 });
  const [muted, setMuted] = useState(gameAudio.muted);

  useEffect(() => {
    let ticks = 0;
    const id = window.setInterval(() => {
      if (runtime.paused) return;
      setStats({
        now: meter.average(2),
        avg: meter.average(10),
        low: meter.lowest(),
        seconds: meter.seconds(),
        distance: runtime.distance,
        x: runtime.offsetX,
        y: runtime.offsetY,
        speed: runtime.speed,
        scan: runtime.scan,
        ready: runtime.scanReady,
        slowed: runtime.slowed,
        target: runtime.target.active && runtime.target.kind ? runtime.target.kind : '',
        tdist: runtime.target.dist,
        tdx: runtime.target.dx,
        tdy: runtime.target.dy,
        talong: runtime.target.along,
        piece: runtime.heart.piece,
        wall: runtime.heart.atWall,
        exit: runtime.heart.exit,
        valve: runtime.heart.valve,
        wdx: runtime.heart.wantDx,
        wdy: runtime.heart.wantDy,
        xdx: runtime.heart.wrongDx,
        xdy: runtime.heart.wrongDy,
        oxygen: runtime.heart.oxygen,
        room: runtime.heartRoom,
        zone: runtime.heart.zone,
        co2: co2Of(runtime.heart.oxygen, runtime.breath.extra),
        alvNear: runtime.breath.near,
        alvIn: runtime.breath.inRange,
        alvAlong: runtime.breath.along,
        alvDx: runtime.breath.dx,
        alvDy: runtime.breath.dy,
        alvS: runtime.breath.s,
        loads: runtime.breath.loads,
        muscle: runtime.breath.muscle,
        bpm: runtime.bpm,
        timed: runtime.breath.timed,
        timeLeft: runtime.breath.timeLeft,
        fibreMost: runtime.breath.used.reduce((a, v) => Math.max(a, v ?? 0), 0),
      });
      ticks++;
      if (ticks % 2 === 0) {
        setAuto((s) => {
          const next = autoAdjust(s, meter.average(2), 0.5);
          if (next.quality !== s.quality) meter.reset();
          return next;
        });
      }
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [setAuto]);

  const enough = stats.seconds >= 2;

  return (
    <div className={`hud${mission.scanning || mission.loading ? ' has-action' : ''}`}>
      <div className="hud-place" data-testid="hud-place">
        <span className="heart" aria-hidden="true" />
        <div className="hud-mission" data-testid="hud-mission">
          <div className="hud-place-name">
            {mission.title}
            <span className="hud-count" data-testid="hud-count">
              {' '}
              · {mission.found}/{mission.total}
            </span>
          </div>
          <div className="hud-task" data-testid="hud-task">
            {mission.task}
          </div>
          {mission.hint && (
            <div className="hud-place-note" data-testid="hud-hint">
              {mission.hint}
            </div>
          )}
          {mission.breath && <BreathMeter oxygen={stats.oxygen} co2={stats.co2} />}
          {mission.tour && <MiniMap piece={stats.piece} zone={stats.zone} />}
          {mission.muscle && <MuscleMeter muscle={stats.muscle} fast={stats.bpm > 100} timed={stats.timed} left={stats.timeLeft} />}
          <div className="hud-where">Mikro Dünya · {mission.place}</div>
        </div>
      </div>
      {mission.note && (
        <div className="hud-note" data-testid="hud-note" role="status">
          <span className="hud-note-menti" aria-hidden="true">
            <MentiArt pose="point" title="Menti" />
          </span>
          <span>{mission.note}</span>
        </div>
      )}

      <div className="hud-panel">
        <div className="fps" data-testid="fps">
          <div className="fps-label">Akıcılık</div>
          <div className={`fps-value ${enough ? fpsClass(stats.now) : ''}`} data-testid="fps-value">
            {enough ? Math.round(stats.now) : '…'} <span>kare/sn</span>
          </div>
          <div className="fps-detail" data-testid="fps-detail">
            {stats.seconds >= 10
              ? `Son 10 sn ort. ${Math.round(stats.avg)} · en düşük ${Math.round(stats.low)}`
              : 'Ölçülüyor…'}
          </div>
        </div>
        <div className="quality" role="group" aria-label="Görüntü kalitesi">
          {QUALITIES.map((q) => (
            <button
              key={q}
              type="button"
              data-testid={`button-quality-${q}`}
              aria-pressed={auto.quality === q}
              className={auto.quality === q ? 'is-on' : ''}
              onClick={() => {
                meter.reset();
                setAuto(chooseByHand(q));
              }}
            >
              {QUALITY_NAMES[q]}
            </button>
          ))}
        </div>
        <div className="quality-note" data-testid="quality-note">
          {auto.auto ? 'Kalite otomatik seçiliyor' : 'Kaliteyi sen seçtin'}
        </div>
        <div className="hud-buttons">
          <button
            type="button"
            data-testid="button-sound"
            aria-pressed={!muted}
            onClick={() => {
              gameAudio.setMuted(!muted);
              setMuted(!muted);
            }}
          >
            {muted ? 'Ses kapalı' : 'Ses açık'}
          </button>
          <button type="button" data-testid="button-pause" onClick={onPause}>
            Duraklat
          </button>
          {mission.breath ? (
            <>
              <button type="button" data-testid="button-archive" onClick={onArchive}>
                Arşiv · {mission.found}/{mission.total}
              </button>
              <button type="button" data-testid="button-evidence" onClick={onEvidence}>
                Kanıt · {mission.breath.evidence}/{mission.breath.total}
              </button>
            </>
          ) : (
            <button type="button" className="hud-archive" data-testid="button-archive" onClick={onArchive}>
              Menti Arşivi · {mission.found}/{mission.total}
            </button>
          )}
        </div>
      </div>

      <div className="controls">
        <Stick />
        {mission.scanning && <ScanButton />}
        {mission.loading && <LoadButton release={mission.release ?? mission.muscle} />}
        <BoostButton />
      </div>

      <output
        className="sr-only"
        data-testid="game-state"
        data-distance={stats.distance.toFixed(2)}
        data-x={stats.x.toFixed(3)}
        data-y={stats.y.toFixed(3)}
        data-speed={stats.speed.toFixed(2)}
        data-quality={auto.quality}
        data-auto={String(auto.auto)}
        data-audio={String(gameAudio.started)}
        data-step={mission.step}
        data-scan={stats.scan.toFixed(2)}
        data-ready={String(stats.ready)}
        data-slowed={String(stats.slowed)}
        data-target={stats.target}
        data-target-dist={stats.tdist.toFixed(2)}
        data-target-along={stats.talong.toFixed(2)}
        data-target-dx={stats.tdx.toFixed(2)}
        data-target-dy={stats.tdy.toFixed(2)}
        data-piece={stats.piece}
        data-room={stats.room}
        data-zone={stats.zone}
        data-wall={String(stats.wall)}
        data-exit={stats.exit}
        data-valve={stats.valve.toFixed(2)}
        data-exit-dx={stats.wdx.toFixed(2)}
        data-exit-dy={stats.wdy.toFixed(2)}
        data-wrong-dx={stats.xdx.toFixed(2)}
        data-wrong-dy={stats.xdy.toFixed(2)}
        data-oxygen={stats.oxygen.toFixed(2)}
        data-co2={stats.co2.toFixed(2)}
        data-alv={stats.alvNear}
        data-alv-in={String(stats.alvIn)}
        data-alv-along={stats.alvAlong.toFixed(2)}
        data-alv-dx={stats.alvDx.toFixed(2)}
        data-alv-dy={stats.alvDy.toFixed(2)}
        data-lung-s={stats.alvS.toFixed(2)}
        data-loads={stats.loads}
        data-muscle={stats.muscle.toFixed(2)}
        data-bpm={Math.round(stats.bpm)}
        data-timed={String(stats.timed)}
        data-time={stats.timeLeft.toFixed(1)}
        data-fibre-most={stats.fibreMost}
      />
    </div>
  );
}

/**
 * Oyun Aşaması 6: Menti's meter for the blood around it. It is the game's own simple model, so it shows
 * only "az / normal / çok" (never numbers), and whether breathing is normal or fast.
 */
function BreathMeter({ oxygen, co2 }: { oxygen: number; co2: number }) {
  const o2 = levelOf(oxygen);
  const c = levelOf(co2);
  const fast = breathingFast(co2);
  return (
    <div className="meter" data-testid="breath-meter" data-o2={o2} data-co2={c} data-breathing={fast ? 'hızlı' : 'normal'}>
      <div className="meter-row">
        <span className="meter-name">Oksijen</span>
        <span className="meter-bar" aria-hidden="true">
          <span className="meter-fill is-o2" style={{ width: `${Math.round(8 + 92 * oxygen)}%` }} />
        </span>
        <span className="meter-level" data-testid="meter-o2">
          {o2}
        </span>
      </div>
      <div className="meter-row">
        <span className="meter-name">Karbondioksit</span>
        <span className="meter-bar" aria-hidden="true">
          <span className="meter-fill is-co2" style={{ width: `${Math.round(8 + 92 * co2)}%` }} />
        </span>
        <span className="meter-level" data-testid="meter-co2">
          {c}
        </span>
      </div>
      <div className={`meter-breath${fast ? ' is-fast' : ''}`} data-testid="meter-breathing">
        Soluk alma: {fast ? 'hızlı' : 'normal'}
      </div>
    </div>
  );
}

/**
 * Oyun Aşaması 7: Menti's meter in Kas Acil Durumu: the muscle's oxygen ("az / normal", never numbers), the
 * heartbeat (normal or fast) and, in the sprint, the seconds left (the clock waits outside the muscle).
 */
function MuscleMeter({ muscle, fast, timed, left }: { muscle: number; fast: boolean; timed: boolean; left: number }) {
  const level = muscleLevel(muscle);
  return (
    <div className="meter" data-testid="muscle-meter" data-muscle={level} data-heart={fast ? 'hızlı' : 'normal'}>
      <div className="meter-row">
        <span className="meter-name">Kasın oksijeni</span>
        <span className="meter-bar" aria-hidden="true">
          <span className="meter-fill is-o2" style={{ width: `${Math.round(8 + 92 * muscle)}%` }} />
        </span>
        <span className="meter-level" data-testid="meter-muscle">
          {level}
        </span>
      </div>
      <div className={`meter-breath${fast ? ' is-fast' : ''}`} data-testid="meter-heart">
        Kalp atışı: {fast ? 'hızlı' : 'normal'}
      </div>
      {timed && (
        <div className={`meter-time${left <= 10 ? ' is-low' : ''}`} data-testid="meter-time">
          Süre: {secondsShown(left)} sn
        </div>
      )}
    </div>
  );
}

/**
 * Oyun Aşaması 8: the small circulation map in Tam Tur: every place Menti has been lights up (in this mission's
 * play only, nothing is saved); a ring shows where Menti is.
 */
function MiniMap({ piece, zone }: { piece: string; zone: string }) {
  const [seen, setSeen] = useState<StopId[]>([]);
  const here = stopAt(piece, zone);
  useEffect(() => {
    if (here && !seen.includes(here)) setSeen((s) => (s.includes(here) ? s : [...s, here]));
  }, [here, seen]);
  return (
    <div className="minimap" data-testid="hud-minimap">
      <TourMap lit={seen} here={here} small />
    </div>
  );
}
