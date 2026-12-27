/**
 * Oyun Aşaması 4 on the screen: the "Tara" button (its ring fills while scanning), the new archive card,
 * "Menti Arşivi" and the end of the mission. The ring is drawn from the shared game values 60 times a
 * second without redrawing the page (a CSS variable set directly).
 */

import { useEffect, useRef, useState } from 'react';
import { CARDS, type CardId, type Mission } from '../game/mission';
import { EVIDENCE } from '../game/breath';
import { BODY_MODEL } from '../game/muscle';
import { STOPS } from '../game/tour';
import { MapKey, TourMap } from './TourMap';
import { input, runtime } from '../game/runtime';
import { MentiArt } from '../menti/menti-art';

export function ScanButton() {
  const el = useRef<HTMLButtonElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    let id = 0;
    const tick = () => {
      const b = el.current;
      if (b) {
        b.style.setProperty('--scan', String(Math.round(runtime.scan * 1000) / 1000));
        b.classList.toggle('is-ready', runtime.scanReady);
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      input.scanTouch = false;
    };
  }, []);
  const set = (v: boolean) => {
    input.scanTouch = v;
    setOn(v);
  };
  return (
    <button
      ref={el}
      type="button"
      className={`scan${on ? ' is-on' : ''}`}
      data-testid="button-scan"
      aria-label="Tara (basılı tut)"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        set(true);
      }}
      onPointerUp={() => set(false)}
      onPointerCancel={() => set(false)}
      onLostPointerCapture={() => set(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="scan-ring" aria-hidden="true" />
      <span className="scan-label">Tara</span>
    </button>
  );
}

/**
 * Oyun Aşaması 6: "Yükle" (hold next to an air sac): its ring fills for every red blood cell loaded.
 * Oyun Aşaması 7 (`release`): "Bırak" next to a muscle fibre (the cell gives its oxygen to the muscle).
 */
export function LoadButton({ release = false }: { release?: boolean }) {
  const el = useRef<HTMLButtonElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    let id = 0;
    const tick = () => {
      const b = el.current;
      if (b) {
        b.style.setProperty('--scan', String(Math.round(runtime.breath.progress * 1000) / 1000));
        b.classList.toggle('is-ready', runtime.breath.inRange && !runtime.paused);
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      input.loadTouch = false;
    };
  }, []);
  const set = (v: boolean) => {
    input.loadTouch = v;
    setOn(v);
  };
  return (
    <button
      ref={el}
      type="button"
      className={`scan load${release ? ' release' : ''}${on ? ' is-on' : ''}`}
      data-testid={release ? 'button-release' : 'button-load'}
      aria-label={release ? 'Bırak (basılı tut)' : 'Yükle (basılı tut)'}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        set(true);
      }}
      onPointerUp={() => set(false)}
      onPointerCancel={() => set(false)}
      onLostPointerCapture={() => set(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="scan-ring" aria-hidden="true" />
      <span className="scan-label">{release ? 'Bırak' : 'Yükle'}</span>
    </button>
  );
}

/** Oyun Aşaması 6: the evidence notebook, its found observations and the ones still to find. */
export function EvidenceList({ found }: { found: number }) {
  return (
    <ol className="evidence" data-testid="evidence-list">
      {EVIDENCE.map((e, i) => (
        <li key={e} className={i < found ? 'is-found' : 'is-locked'} data-testid={`evidence-${i + 1}`}>
          {i < found ? e : 'Henüz bulunmadı.'}
        </li>
      ))}
    </ol>
  );
}

export function EvidenceOverlay({ found, onClose }: { found: number; onClose: () => void }) {
  return (
    <div className="pause" data-testid="evidence-overlay" role="dialog" aria-modal="true" aria-labelledby="evidence-title">
      <div className="pause-box archive-box">
        <h2 id="evidence-title">Kanıt defteri</h2>
        <p className="evidence-lead">Menti akciğerde gördüklerini buraya yazar. Bunlar, solunum sisteminin iç dengeyi nasıl koruduğunun kanıtlarıdır.</p>
        <EvidenceList found={found} />
        <button type="button" className="start" data-testid="button-evidence-close" onClick={onClose} autoFocus>
          Kapat
        </button>
      </div>
    </div>
  );
}

function CardBody({ id }: { id: CardId }) {
  const c = CARDS[id];
  return (
    <>
      <h3 className="card-name">{c.name}</h3>
      <p className="card-text">{c.text}</p>
    </>
  );
}

/** A card just added to the archive. */
export function NewCard({ id, mission, count, onClose }: { id: CardId; mission: Mission; count: number; onClose: () => void }) {
  return (
    <div className="pause" data-testid="new-card" data-card={id} role="dialog" aria-modal="true" aria-labelledby="new-card-title">
      <div className="pause-box archive-card">
        <p className="card-kicker" id="new-card-title">
          Menti Arşivi · yeni kart {count}/{mission.steps.length}
        </p>
        <CardBody id={id} />
        <button type="button" className="start" data-testid="button-card-close" onClick={onClose} autoFocus>
          Devam
        </button>
      </div>
    </div>
  );
}

/** All cards of the mission: found ones with their text, the others as "Henüz taranmadı". */
export function ArchiveList({ mission, found }: { mission: Mission; found: (id: CardId) => boolean }) {
  return (
    <ul className="archive" data-testid="archive-list">
      {mission.steps.map((s) => (
        <li key={s.card} className={found(s.card) ? 'is-found' : 'is-locked'} data-testid={`archive-${s.card}`}>
          {found(s.card) ? (
            <CardBody id={s.card} />
          ) : (
            <>
              <h3 className="card-name">?</h3>
              <p className="card-text">{mission.scene === 'lab' ? 'Henüz bulunmadı.' : 'Henüz taranmadı.'}</p>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

export function ArchiveOverlay({ mission, found, onClose }: { mission: Mission; found: (id: CardId) => boolean; onClose: () => void }) {
  return (
    <div className="pause" data-testid="archive-overlay" role="dialog" aria-modal="true" aria-labelledby="archive-title">
      <div className="pause-box archive-box">
        <h2 id="archive-title">Menti Arşivi</h2>
        <ArchiveList mission={mission} found={found} />
        <button type="button" className="start" data-testid="button-archive-close" onClick={onClose} autoFocus>
          Kapat
        </button>
      </div>
    </div>
  );
}

export function MissionDone({
  mission,
  note,
  continueLabel = 'Dolaşmaya devam et',
  onContinue,
  onIntro,
}: {
  mission: Mission;
  note: string;
  continueLabel?: string;
  onContinue: () => void;
  onIntro: () => void;
}) {
  return (
    <div className="pause" data-testid="mission-done" role="dialog" aria-modal="true" aria-labelledby="done-title">
      <div className="pause-box done-box">
        <div className="done-menti" aria-hidden="true">
          <MentiArt pose="cheer" title="Menti" />
        </div>
        <p className="card-kicker">Görev tamamlandı</p>
        <h2 id="done-title">{mission.name}</h2>
        <p className="done-summary" data-testid="done-summary">
          {mission.summary}
        </p>
        {mission.breath && (
          <div className="done-evidence" data-testid="done-evidence">
            <p className="card-kicker">Kanıt defteri</p>
            <EvidenceList found={EVIDENCE.length} />
          </div>
        )}
        {mission.muscle && <BodyModel />}
        {mission.tour && (
          <div className="done-model" data-testid="done-map">
            <p className="card-kicker">Senin kurduğun dolaşım haritası</p>
            <TourMap lit={STOPS.map((x) => x.id)} labels />
            <MapKey />
          </div>
        )}
        <p className="outcome" data-testid="done-outcome">
          Öğrenme çıktısı: {mission.outcome.code}
        </p>
        <p className="done-next">{note}</p>
        <button type="button" className="start" data-testid="button-done-continue" onClick={onContinue} autoFocus>
          {continueLabel}
        </button>
        <button type="button" className="secondary" data-testid="button-done-intro" onClick={onIntro}>
          Dünya girişine dön
        </button>
      </div>
    </div>
  );
}

/**
 * Oyun Aşaması 7: the model of the systemic circulation at the end of Kas Acil Durumu (BİY.11.2.6 "bilimsel
 * model oluşturabilme"): the blood's way, its colour (oxygen) on the way and where the gases go in the muscle.
 */
export function BodyModel() {
  const colour = (o: number) => `color-mix(in srgb, #e0242f ${Math.round(o * 100)}%, #4a0a1c)`;
  return (
    <div className="done-model" data-testid="done-model">
      <p className="card-kicker">Büyük dolaşım modeli</p>
      <ol className="model-way">
        {BODY_MODEL.map((m, i) => (
          <li key={m.name} className="model-step" data-testid={`model-${i + 1}`}>
            <span className="model-blood" style={{ background: colour(m.oxygen) }} aria-hidden="true" />
            <span className="model-name">{m.name}</span>
            {m.note && <span className="model-note">{m.note}</span>}
          </li>
        ))}
      </ol>
      <p className="model-key">
        <span className="model-blood" style={{ background: colour(1) }} aria-hidden="true" /> oksijeni çok
        <span className="model-blood" style={{ background: colour(0) }} aria-hidden="true" /> oksijeni az
      </p>
    </div>
  );
}
