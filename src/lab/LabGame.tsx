/**
 * Oyun Aşaması 9: the laboratory screen. Left (or on top on a phone): the 3D bench (LabScene, loaded only here).
 * Right (or below): the experiment in three phases, "Tahmin et → Ölç → Sonuç" (teacher's choice, 27 Dec 2026),
 * Menti's note and the "Deney defteri" (notebook). Nothing here is saved: only the archive card at the end of an
 * experiment is (by the App, with the same key as every mission).
 */

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  areaParts,
  BATMAYAN_EXPERIMENTS,
  EXTRA_WEIGHT,
  forceOf,
  FREE_ROWS,
  LAB_NOTES,
  labPhase,
  pa,
  pressureOf,
  sinkOf,
  sinkText,
  type Experiment,
  type LabRow,
  type Setup,
} from '../game/lab';
import {
  DERINLIK_EXPERIMENTS,
  densityText,
  depthParts,
  formulaText,
  LIQUID_FREE_ROWS,
  LIQUID_NOTES,
  LIQUIDS,
  liquidPressure,
  type LiquidSetup,
} from '../game/lab-liquid';
import type { Mission } from '../game/mission';
import { MentiArt, type MentiPose } from '../menti/menti-art';
import { SceneGuard } from '../ui/Problem';
import type { Slot } from './LabScene';
import type { LabMood } from './LabMenti';

const LabScene = lazy(() => import('./LabScene'));

type AnySetup = Setup | LiquidSetup;
const isLiquid = (s: AnySetup): s is LiquidSetup => 'liquid' in s;

/** The experiments of each laboratory mission: blocks on sand (mission 1) or liquids and the pressure probe (mission 2). */
const KITS: Record<string, { kind: 'sand' | 'liquid'; experiments: Experiment<AnySetup>[]; free: LabRow<AnySetup>[]; formulaStep: number }> = {
  'batmayan-ayakkabi': { kind: 'sand', experiments: BATMAYAN_EXPERIMENTS, free: FREE_ROWS, formulaStep: 3 },
  derinlik: { kind: 'liquid', experiments: DERINLIK_EXPERIMENTS, free: LIQUID_FREE_ROWS, formulaStep: 4 },
};

/** What the probe shows, or how deep the block sank (written above the set-up once it is measured). */
const resultText = (s: AnySetup) => (isLiquid(s) ? pa(liquidPressure(s)) : sinkText(s));

/** How long the set-up takes to come down and sink before the result is written (ms). */
const MEASURE_MS = 1700;
const SOLVED_MS = 1400;

function slotX(i: number, n: number): number {
  if (n === 1) return 0;
  if (n === 2) return i === 0 ? -1.7 : 1.7;
  return (i - (n - 1) / 2) * 2.35;
}

function SandNotebook({ rows, measured, showPressure }: { rows: LabRow[]; measured: string[]; showPressure: boolean }) {
  const done = measured.map((id) => rows.find((r) => r.id === id)).filter((r): r is LabRow => !!r);
  return (
    <section className="lab-notebook" data-testid="lab-notebook" aria-labelledby="notebook-title">
      <h3 id="notebook-title">Deney defteri</h3>
      {done.length === 0 ? (
        <p className="lab-empty">Henüz ölçüm yok.</p>
      ) : (
        <div className="lab-table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Düzenek</th>
                <th scope="col">Kuvvet</th>
                <th scope="col">Yüzey alanı</th>
                <th scope="col">Basınç</th>
                <th scope="col">Batma</th>
              </tr>
            </thead>
            <tbody>
              {done.map((r) => (
                <tr key={r.id} data-testid={`notebook-${r.id}`} data-sink={sinkOf(r.setup)} data-pressure={pressureOf(r.setup)}>
                  <th scope="row">{r.short}</th>
                  <td>{forceOf(r.setup)} N</td>
                  <td>
                    {areaParts(r.setup)[0]}
                    <span className="lab-m2">{areaParts(r.setup)[1]}</span>
                  </td>
                  <td>{showPressure ? pa(pressureOf(r.setup)) : '?'}</td>
                  <td>{sinkText(r.setup)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!showPressure && done.length > 0 && <p className="lab-small">Basınç sütununu 3. deneyde dolduracaksın.</p>}
      <p className="lab-small" data-testid="lab-model-note">
        {LAB_NOTES.model}
      </p>
    </section>
  );
}

function LiquidNotebook({ rows, measured, showFormula }: { rows: LabRow<LiquidSetup>[]; measured: string[]; showFormula: boolean }) {
  const done = measured.map((id) => rows.find((r) => r.id === id)).filter((r): r is LabRow<LiquidSetup> => !!r);
  return (
    <section className="lab-notebook" data-testid="lab-notebook" aria-labelledby="notebook-title">
      <h3 id="notebook-title">Deney defteri</h3>
      {done.length === 0 ? (
        <p className="lab-empty">Henüz ölçüm yok.</p>
      ) : (
        <div className="lab-table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Düzenek</th>
                <th scope="col">Sıvı</th>
                <th scope="col">Derinlik</th>
                <th scope="col">Basınç</th>
              </tr>
            </thead>
            <tbody>
              {done.map((r) => (
                <tr key={r.id} data-testid={`notebook-${r.id}`} data-pressure={liquidPressure(r.setup)}>
                  <th scope="row">{r.short}</th>
                  <td>
                    {LIQUIDS[r.setup.liquid].name}
                    <span className="lab-m2">{densityText(r.setup.liquid)}</span>
                  </td>
                  <td>
                    {depthParts(r.setup)[0]}
                    <span className="lab-m2">{depthParts(r.setup)[1]}</span>
                  </td>
                  <td>{pa(liquidPressure(r.setup))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showFormula && done.length > 0 && (
        <p className="lab-formula" data-testid="lab-formula">
          {formulaText(done[0].setup)}
        </p>
      )}
      <p className="lab-small" data-testid="lab-model-note">
        {LIQUID_NOTES.tool}
      </p>
    </section>
  );
}

export function LabGame({
  mission,
  step,
  found,
  dpr,
  onSolved,
  onArchive,
  onPause,
  onError,
}: {
  mission: Mission;
  step: number;
  found: number;
  dpr: number;
  onSolved: (step: number) => void;
  onArchive: () => void;
  onPause: () => void;
  onError: (e: Error) => void;
}) {
  const kit = KITS[mission.id] ?? KITS['batmayan-ayakkabi'];
  const free = step >= mission.steps.length;
  const exp: Experiment<AnySetup> | null = free ? null : kit.experiments[step];
  const rows = exp ? exp.rows : kit.free;
  const [predicted, setPredicted] = useState<number | null>(null);
  const [measured, setMeasured] = useState<string[]>([]);
  const [chosen, setChosen] = useState<string>(rows[0].id);
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [freeShown, setFreeShown] = useState<string | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const phase = exp ? labPhase(exp, predicted, measured, solved) : 'measure';
  const left = rows.filter((r) => !measured.includes(r.id)).length;

  const measure = () => {
    if (busy) return;
    if (exp && measured.includes(chosen)) return;
    setBusy(true);
    if (free) setFreeShown(chosen);
    timer.current = window.setTimeout(() => {
      setBusy(false);
      setMeasured((m) => (free ? [chosen, ...m.filter((x) => x !== chosen)].slice(0, 6) : [...m, chosen]));
      if (exp) {
        const next = rows.find((r) => r.id !== chosen && !measured.includes(r.id));
        if (next) setChosen(next.id);
      }
    }, MEASURE_MS);
  };
  const conclude = (i: number) => {
    if (!exp || solved || wrong.includes(i)) return;
    if (exp.conclusions[i].ok) {
      setSolved(true);
      timer.current = window.setTimeout(() => onSolved(step), SOLVED_MS);
    } else setWrong((w) => [...w, i]);
  };

  // what is in the tray
  const slots: Slot[] = useMemo(() => {
    if (free) {
      const id = freeShown ?? chosen;
      const r = rows.find((x) => x.id === id) ?? rows[0];
      const placed = freeShown !== null && (busy || measured[0] === id);
      return [{ key: `free-${r.id}`, setup: r.setup, x: 0, placed, label: placed && !busy ? resultText(r.setup) : undefined }];
    }
    if (phase === 'predict') return [];
    return rows
      .map((r, i) => {
        const done = measured.includes(r.id);
        const now = r.id === chosen && (phase === 'measure' || busy);
        if (!done && !now) return null;
        return { key: r.id, setup: r.setup, x: slotX(i, rows.length), placed: done || busy, label: done ? resultText(r.setup) : undefined };
      })
      .filter((s): s is NonNullable<typeof s> => !!s);
  }, [free, freeShown, chosen, rows, phase, measured, busy]);
  const used = slots.reduce((n, s) => n + (!isLiquid(s.setup) && s.setup.object === 'blok' ? s.setup.extra : 0), 0);
  const knowsFormula = free || step >= kit.formulaStep;
  const board =
    kit.kind === 'liquid'
      ? knowsFormula
        ? ['Sıvı basıncı', 'P = h · d · g', 'h: m · d: kg/m³ · g: 10 N/kg']
        : ['Sıvı basıncı', 'P = ?', 'Derinlik · Sıvının cinsi · Kabın şekli']
      : knowsFormula
        ? ['Basınç', 'P = F / A', '1 Pa = 1 N/m²']
        : ['Basınç', 'P = ?', 'Kuvvet: N · Yüzey: m²'];

  let note: string;
  let pose: MentiPose = 'think';
  if (free) {
    note = LAB_NOTES.free;
    pose = 'cheer';
  } else if (phase === 'predict') note = LAB_NOTES.predict;
  else if (phase === 'measure') note = busy ? 'Ölçülüyor…' : measured.length === 0 ? LAB_NOTES.measure : LAB_NOTES.left(left);
  else if (phase === 'solved') {
    note = LAB_NOTES.right;
    pose = 'cheer';
  } else {
    note = exp!.right === predicted ? LAB_NOTES.agree : LAB_NOTES.differ;
    pose = exp!.right === predicted ? 'clap' : 'encourage';
  }

  const mood: LabMood = busy ? 'watch' : phase === 'solved' ? 'happy' : 'idle';

  return (
    <div className="lab" data-testid="lab-screen" data-mood={mood} data-board={board.join('|')} data-step={step} data-phase={free ? 'free' : phase} data-measured={measured.length} data-busy={String(busy)}>
      <div className="lab-view">
        <SceneGuard onError={onError}>
          <Suspense fallback={<div className="loading">Laboratuvar hazırlanıyor…</div>}>
            <LabScene kind={kit.kind} slots={slots} board={board} spareWeights={kit.kind === 'sand' ? Math.max(0, 2 - used) : 0} dpr={dpr} mood={mood} />
          </Suspense>
        </SceneGuard>
      </div>

      <aside className="lab-panel" aria-label="Deney">
        <header className="lab-head">
          <div>
            <p className="card-kicker" data-testid="lab-count">
              {mission.name} · {free ? 'tamamlandı' : `Deney ${step + 1}/${mission.steps.length}`}
            </p>
            <h2 data-testid="lab-task">{free ? 'Serbest deney' : mission.steps[step].task}</h2>
          </div>
          <div className="lab-tools">
            <button type="button" className="secondary" data-testid="button-archive" onClick={onArchive}>
              Menti Arşivi · {found}/{mission.steps.length}
            </button>
            <button type="button" className="secondary" data-testid="button-pause" onClick={onPause}>
              Duraklat
            </button>
          </div>
        </header>

        <div className="lab-note" data-testid="lab-note" aria-live="polite">
          <span className="lab-note-menti" aria-hidden="true">
            <MentiArt pose={pose} />
          </span>
          <span>{note}</span>
        </div>

        {exp && (
          <ol className="lab-phases" aria-label="Deney adımları">
            {(['predict', 'measure', 'conclude'] as const).map((p, i) => (
              <li key={p} className={phase === p || (p === 'conclude' && phase === 'solved') ? 'is-now' : ['predict', 'measure', 'conclude', 'solved'].indexOf(phase) > i ? 'is-done' : ''}>
                {['Tahmin et', 'Ölç', 'Sonuç'][i]}
              </li>
            ))}
          </ol>
        )}

        {exp && (
          <p className="lab-question" data-testid="lab-question">
            {exp.question}
          </p>
        )}

        {exp && phase === 'predict' && (
          <div className="lab-choices" role="group" aria-label="Tahminin">
            {exp.predictions.map((p, i) => (
              <button key={p} type="button" className="lab-choice" data-testid={`button-predict-${i}`} onClick={() => setPredicted(i)}>
                {p}
              </button>
            ))}
          </div>
        )}

        {exp && predicted !== null && (
          <p className="lab-predicted" data-testid="lab-predicted">
            Senin tahminin: <strong>{exp.predictions[predicted]}</strong>
            {phase !== 'measure' && (exp.right === predicted ? ' · ölçümle uyuştu ✓' : ' · ölçüm farklı çıktı')}
          </p>
        )}

        {(free || phase === 'measure') && (
          <div className="lab-measure">
            <div className="lab-choices" role="group" aria-label="Düzenek">
              {rows.map((r) => {
                const done = !free && measured.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    className={`lab-choice${chosen === r.id ? ' is-picked' : ''}${done ? ' is-done' : ''}`}
                    data-testid={`button-setup-${r.id}`}
                    aria-pressed={chosen === r.id}
                    disabled={busy || done}
                    onClick={() => {
                      setChosen(r.id);
                      if (free) setFreeShown(null);
                    }}
                  >
                    {done ? '✓ ' : ''}
                    {r.label}
                  </button>
                );
              })}
            </div>
            <button type="button" className="start lab-measure-button" data-testid="button-measure" disabled={busy || (!free && measured.includes(chosen))} onClick={measure}>
              {busy ? 'Ölçülüyor…' : 'Ölç'}
            </button>
            {!free && kit.kind === 'sand' && <p className="lab-small">Her ek ağırlık {EXTRA_WEIGHT / 10} kg, yani {EXTRA_WEIGHT} N.</p>}
          </div>
        )}

        {exp && (phase === 'conclude' || phase === 'solved') && (
          <div className="lab-conclude">
            <p className="lab-question">{exp.conclude}</p>
            <div className="lab-choices" role="group" aria-label="Sonuç">
              {exp.conclusions.map((c, i) => {
                const isWrong = wrong.includes(i);
                const isRight = solved && c.ok;
                return (
                  <button
                    key={c.text}
                    type="button"
                    className={`lab-choice${isWrong ? ' is-wrong' : ''}${isRight ? ' is-right' : ''}`}
                    data-testid={`button-conclude-${i}`}
                    disabled={isWrong || solved}
                    onClick={() => conclude(i)}
                  >
                    {c.text}
                  </button>
                );
              })}
            </div>
            {wrong.length > 0 && !solved && (
              <p className="lab-feedback is-wrong" data-testid="lab-feedback">
                {exp.conclusions[wrong[wrong.length - 1]].why} Bir daha seç.
              </p>
            )}
            {solved && (
              <p className="lab-feedback is-right" data-testid="lab-feedback">
                {LAB_NOTES.right}
              </p>
            )}
          </div>
        )}

        {kit.kind === 'liquid' ? (
          <LiquidNotebook rows={rows as LabRow<LiquidSetup>[]} measured={measured} showFormula={knowsFormula} />
        ) : (
          <SandNotebook rows={rows as LabRow[]} measured={measured} showPressure={knowsFormula || !!exp?.showPressure} />
        )}
      </aside>
    </div>
  );
}
