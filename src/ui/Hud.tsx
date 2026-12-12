/**
 * Everything drawn on top of the 3D picture: where we are, the smoothness meter with the quality
 * buttons, sound and pause, the steering stick and the boost button. Reads the game values a few
 * times a second (src/game/runtime.ts). Nothing is saved.
 */

import { useEffect, useState } from 'react';
import { gameAudio } from '../audio/heartbeat';
import type { LookId, MentiForm } from '../game/looks';
import { autoAdjust, chooseByHand, QUALITIES, QUALITY_NAMES, type AutoState } from '../game/quality';
import { meter, runtime } from '../game/runtime';
import { BoostButton, Stick } from './Stick';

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
  look,
  menti,
  sample,
}: {
  auto: AutoState;
  setAuto: (s: AutoState | ((s: AutoState) => AutoState)) => void;
  onPause: () => void;
  look: LookId;
  menti: MentiForm;
  sample: string;
}) {
  const [stats, setStats] = useState({ now: 0, avg: 0, low: 0, seconds: 0, distance: 0, x: 0, y: 0, speed: 0 });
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
        <div>
          <div className="hud-place-name">Mikro Dünya · Atardamar</div>
          <div className="hud-place-note" data-testid="hud-sample">
            {sample} · henüz görev yok
          </div>
        </div>
      </div>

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
        </div>
      </div>

      <div className="controls">
        <Stick />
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
        data-look={look}
        data-menti={menti}
      />
    </div>
  );
}
