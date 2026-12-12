/**
 * Oyun Aşaması 2: choose a visual sample (look A, B or C) and a Menti (1 or 2).
 * Shown on the title screen and in the pause window. Nothing is saved.
 */

import { LOOK_IDS, LOOKS, MENTI_FORMS, MENTI_IDS, type LookId, type MentiForm } from '../game/looks';

export function SamplePicker({
  look,
  menti,
  onLook,
  onMenti,
  compact = false,
}: {
  look: LookId;
  menti: MentiForm;
  onLook: (l: LookId) => void;
  onMenti: (m: MentiForm) => void;
  compact?: boolean;
}) {
  return (
    <div className={`samples${compact ? ' is-compact' : ''}`} data-testid="sample-picker">
      <div className="samples-row">
        <div className="samples-label" id="label-look">
          Görünüm
        </div>
        <div className="samples-buttons" role="group" aria-labelledby="label-look">
          {LOOK_IDS.map((id) => {
            const l = LOOKS[id];
            return (
              <button
                key={id}
                type="button"
                data-testid={`button-look-${id}`}
                aria-pressed={look === id}
                className={look === id ? 'is-on' : ''}
                onClick={() => onLook(id)}
              >
                <span className="swatch" aria-hidden="true" style={{ background: `radial-gradient(circle at 50% 50%, ${l.wall.base} 0 38%, ${l.deep} 72%)` }} />
                <span>
                  {l.letter} · {l.name}
                </span>
              </button>
            );
          })}
        </div>
        <p className="samples-note" data-testid="look-note">
          {LOOKS[look].note}
        </p>
      </div>
      <div className="samples-row">
        <div className="samples-label" id="label-menti">
          Menti
        </div>
        <div className="samples-buttons" role="group" aria-labelledby="label-menti">
          {MENTI_IDS.map((id) => {
            const m = MENTI_FORMS[id];
            return (
              <button
                key={id}
                type="button"
                data-testid={`button-menti-${id}`}
                aria-pressed={menti === id}
                className={menti === id ? 'is-on' : ''}
                onClick={() => onMenti(id)}
              >
                <span>
                  {m.number} · {m.name}
                </span>
              </button>
            );
          })}
        </div>
        <p className="samples-note" data-testid="menti-note">
          {MENTI_FORMS[menti].note}
        </p>
      </div>
    </div>
  );
}
