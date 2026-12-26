/**
 * Oyun Aşaması 8 "Tam Tur": the circulation map. `TourMap` draws the two loops (lungs above the heart, the body
 * below it) with the ten stops; `MapBuilder` is the window at the end where the student puts the stops in order
 * (a wrong tap shows a hint, nothing is lost). Pure drawing: the logic is in game/tour.ts.
 */
import { useState } from 'react';
import { mapDone, OFFERED, startMap, STOP_BY_ID, STOPS, tapStop, type StopId } from '../game/tour';

/** Blood colour by oxygen (the poor end is lighter than the cells' dark red, so the lines show on the dark window). */
export const mapColour = (o: number) => `color-mix(in srgb, #e8303a ${Math.round(o * 100)}%, #7a2a52)`;
const colour = mapColour;

/**
 * The map. `lit` = stops shown in colour (the others are grey outlines); `here` = where Menti is now (a pulsing
 * ring); `next` = the stop the student is to find (a "?"); `labels` = names next to the lit stops.
 */
export function TourMap({ lit, here = null, next = null, labels = false, small = false }: { lit: StopId[]; here?: StopId | null; next?: StopId | null; labels?: boolean; small?: boolean }) {
  const on = new Set(lit);
  // the way: every stop to the next, the last back to the first
  const lines = STOPS.map((s, i) => [s, STOPS[(i + 1) % STOPS.length]] as const);
  return (
    <svg
      className={`tour-map${small ? ' is-small' : ''}`}
      viewBox={labels ? '-52 -16 304 296' : '0 0 200 260'}
      role="img"
      aria-label={`Dolaşım haritası: ${lit.length}/${STOPS.length} durak`}
      data-testid={small ? 'tour-minimap' : 'tour-map'}
      data-lit={lit.length}
      data-here={here ?? ''}
    >
      {/* the heart behind the four rooms */}
      <rect x="40" y="94" width="120" height="80" rx="30" className="tour-heart" />
      <line x1="100" y1="98" x2="100" y2="170" className="tour-septum" />
      {lines.map(([a, b]) => (
        <line key={`${a.id}-${b.id}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={`tour-way${on.has(a.id) && on.has(b.id) ? ' is-on' : ''}`} style={on.has(a.id) && on.has(b.id) ? { stroke: colour((a.oxygen + b.oxygen) / 2) } : undefined} />
      ))}
      <text x="100" y={labels ? -6 : 9} className="tour-area">
        Akciğerler
      </text>
      <text x="100" y={labels ? 276 : 258} className="tour-area">
        Vücut
      </text>
      {STOPS.map((s) => (
        <g key={s.id} data-stop={s.id} data-on={String(on.has(s.id))}>
          {here === s.id && <circle cx={s.x} cy={s.y} r={small ? 14 : 13} className="tour-here" />}
          <circle cx={s.x} cy={s.y} r={small ? 9 : 8} className={`tour-stop${on.has(s.id) ? ' is-on' : ''}${next === s.id ? ' is-next' : ''}`} style={on.has(s.id) ? { fill: colour(s.oxygen) } : undefined} />
          {next === s.id && (
            <text x={s.x} y={s.y + 4} className="tour-q">
              ?
            </text>
          )}
          {labels && on.has(s.id) && (
            <text x={s.x} y={s.y + (s.y < 130 ? -13 : 21)} className="tour-label">
              {s.name}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

/** The window at the end of Tam Tur: the student taps the stops in the blood's order. */
export function MapBuilder({ onDone }: { onDone: () => void }) {
  const [placed, setPlaced] = useState<StopId[]>(startMap);
  const [hint, setHint] = useState('');
  const [wrong, setWrong] = useState<StopId | null>(null);
  const done = mapDone(placed);
  const next = done ? null : STOPS[placed.length].id;
  const tap = (id: StopId) => {
    const r = tapStop(placed, id);
    setPlaced(r.placed);
    setHint(r.hint);
    setWrong(r.ok ? null : id);
  };
  return (
    <div className="pause" data-testid="map-builder" role="dialog" aria-modal="true" aria-labelledby="map-title">
      <div className="pause-box map-box">
        <p className="card-kicker">Tam Tur · son adım</p>
        <h2 id="map-title">Dolaşım haritasını kur</h2>
        <p className="map-lead">Kan sağ kulakçıktan başlıyor. Sıradaki durağa dokun; kanın yolunu sırayla kur.</p>
        <div className="map-body">
          <div>
            <TourMap lit={placed} next={next} labels />
            <MapKey />
          </div>
          <div className="map-side">
            <p className="map-count" data-testid="map-count">
              {placed.length}/{STOPS.length} durak
            </p>
            {!done && (
              <div className="map-choices" data-testid="map-choices">
                {OFFERED.filter((id) => !placed.includes(id)).map((id) => (
                  <button key={id} type="button" className={`map-choice${wrong === id ? ' is-wrong' : ''}`} data-testid={`map-stop-${id}`} onClick={() => tap(id)}>
                    {STOP_BY_ID[id].name}
                  </button>
                ))}
              </div>
            )}
            {hint && !done && (
              <p className="map-hint" data-testid="map-hint" role="status">
                İpucu: {hint}
              </p>
            )}
            {done && (
              <p className="map-hint is-done" data-testid="map-done" role="status">
                Harita tamam! Kan sol karıncıktan vücuda, sağ karıncıktan akciğerlere gider ve hep kalbe döner.
              </p>
            )}
          </div>
        </div>
        {done && (
          <button type="button" className="start" data-testid="button-map-done" onClick={onDone} autoFocus>
            Devam
          </button>
        )}
      </div>
    </div>
  );
}

/** The colour key under the large map. */
export function MapKey() {
  return (
    <p className="model-key map-key">
      <span className="model-blood" style={{ background: colour(1) }} aria-hidden="true" /> oksijeni çok
      <span className="model-blood" style={{ background: colour(0) }} aria-hidden="true" /> oksijeni az
    </p>
  );
}
