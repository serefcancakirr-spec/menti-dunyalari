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
import { ScanButton } from './MissionUI';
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
}: {
  auto: AutoState;
  setAuto: (s: AutoState | ((s: AutoState) => AutoState)) => void;
  onPause: () => void;
  mission: MissionView;
  onArchive: () => void;
}) {
  const [stats, setStats] = useState({ now: 0, avg: 0, low: 0, seconds: 0, distance: 0, x: 0, y: 0, speed: 0, scan: 0, ready: false, slowed: false, target: '', tdist: 0, tdx: 0, tdy: 0, talong: 0, piece: '', wall: false, exit: '', valve: 0, wdx: 0, wdy: 0, xdx: 0, xdy: 0, oxygen: 0, room: '' });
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
    <div className="hud">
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
          <button type="button" className="hud-archive" data-testid="button-archive" onClick={onArchive}>
            Menti Arşivi · {mission.found}/{mission.total}
          </button>
        </div>
      </div>

      <div className="controls">
        <Stick />
        {mission.scanning && <ScanButton />}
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
        data-wall={String(stats.wall)}
        data-exit={stats.exit}
        data-valve={stats.valve.toFixed(2)}
        data-exit-dx={stats.wdx.toFixed(2)}
        data-exit-dy={stats.wdy.toFixed(2)}
        data-wrong-dx={stats.xdx.toFixed(2)}
        data-wrong-dy={stats.xdy.toFixed(2)}
        data-oxygen={stats.oxygen.toFixed(2)}
      />
    </div>
  );
}
