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
import {
  DAILY_COLUMNS,
  DAILY_EXPERIMENTS,
  DAILY_FREE_ROWS,
  DAILY_NOTES,
  dailyCells,
  dailyPressure,
  dailyResult,
  STATION_IDS,
  STATIONS,
  type DailySetup,
  type StationId,
} from '../game/lab-daily';
import {
  AIR_COLUMNS,
  AIR_EXPERIMENTS,
  AIR_FREE_ROWS,
  AIR_NOTES,
  airCells,
  airResult,
  TORRICELLI_FORMULA,
  type AirKind,
  type AirSetup,
} from '../game/lab-air';
import {
  BUOY_COLUMNS,
  BUOY_EXPERIMENTS,
  BUOY_FREE_ROWS,
  BUOY_NOTES,
  buoyCells,
  buoyResult,
  buoyancy,
  type BuoySetup,
} from '../game/lab-buoy';
import {
  ARCH_COLUMNS,
  ARCH_EXPERIMENTS,
  ARCH_FREE_ROWS,
  ARCH_NOTES,
  archBoard,
  archBuoyancy,
  archCells,
  archResult,
  type ArchKind,
  type ArchSetup,
} from '../game/lab-arch';
import {
  FLOW_COLUMNS,
  FLOW_EXPERIMENTS,
  FLOW_FREE_ROWS,
  FLOW_NOTES,
  flowBoard,
  flowCells,
  flowResult,
  speedOf,
  type FlowKind,
  type FlowSetup,
} from '../game/lab-flow';
import type { Mission } from '../game/mission';
import { MentiArt, type MentiPose } from '../menti/menti-art';
import { SceneGuard } from '../ui/Problem';
import type { Slot } from './LabScene';
import type { LabMood } from './LabMenti';

const LabScene = lazy(() => import('./LabScene'));

type AnySetup = Setup | LiquidSetup | DailySetup | AirSetup | BuoySetup | ArchSetup | FlowSetup;
const isLiquid = (s: AnySetup): s is LiquidSetup => 'liquid' in s;
const isDaily = (s: AnySetup): s is DailySetup => 'station' in s;
const isAir = (s: AnySetup): s is AirSetup => 'kind' in s;
const isBuoy = (s: AnySetup): s is BuoySetup => 'block' in s;
const isArch = (s: AnySetup): s is ArchSetup => 'arch' in s;
const isFlow = (s: AnySetup): s is FlowSetup => 'flow' in s;

type Kind = 'sand' | 'liquid' | 'daily' | 'air' | 'buoy' | 'arch' | 'flow';
/**
 * The experiments of each laboratory mission: blocks on sand (mission 1), liquids and the pressure probe (mission 2),
 * or the four stations of everyday uses (mission 3, the student picks the order).
 */
const KITS: Record<string, { kind: Kind; experiments: Experiment<AnySetup>[]; free: LabRow<AnySetup>[]; formulaStep: number }> = {
  'batmayan-ayakkabi': { kind: 'sand', experiments: BATMAYAN_EXPERIMENTS, free: FREE_ROWS, formulaStep: 3 },
  derinlik: { kind: 'liquid', experiments: DERINLIK_EXPERIMENTS, free: LIQUID_FREE_ROWS, formulaStep: 4 },
  'baraj-ve-su-kulesi': { kind: 'daily', experiments: DAILY_EXPERIMENTS, free: DAILY_FREE_ROWS, formulaStep: 0 },
  'acik-hava-basinci': { kind: 'air', experiments: AIR_EXPERIMENTS, free: AIR_FREE_ROWS, formulaStep: 0 },
  'kaldirma-kuvveti': { kind: 'buoy', experiments: BUOY_EXPERIMENTS, free: BUOY_FREE_ROWS, formulaStep: 0 },
  'arsimet-ilkesi': { kind: 'arch', experiments: ARCH_EXPERIMENTS, free: ARCH_FREE_ROWS, formulaStep: 0 },
  'bernoulli-ilkesi': { kind: 'flow', experiments: FLOW_EXPERIMENTS, free: FLOW_FREE_ROWS, formulaStep: 0 },
};

/** What the probe shows, or how deep the block sank (written above the set-up once it is measured). */
const resultText = (s: AnySetup) => (isFlow(s) ? flowResult(s) : isArch(s) ? archResult(s) : isBuoy(s) ? buoyResult(s) : isAir(s) ? airResult(s) : isDaily(s) ? dailyResult(s) : isLiquid(s) ? pa(liquidPressure(s)) : sinkText(s));

/** The chalkboard at each experiment of mission 4 (it never gives the answer away before measuring). */
function airBoard(kind: AirKind): string[] {
  if (kind === 'torricelli') return ['Torricelli deneyi', 'P = h · d · g', 'Cıva: d = 13.600 kg/m³ · g = 10 N/kg'];
  if (kind === 'dag') return ['Yükseklik ve basınç', 'h = ?', '1 atm = 76 cmHg · deniz kenarında'];
  if (kind === 'karsilastir') return ['Su ve hava', 'P = h · d · g', 'd her yerde aynı mı?'];
  return ['Rüzgâr', '1 hPa = 100 Pa', 'A odası · B odası'];
}

/** The chalkboard at each station of mission 3 (null = choosing a station, or free measuring). */
function dailyBoard(station: StationId | null): string[] {
  if (station === 'kule' || station === 'baraj') return [STATIONS[station].name, 'P = h · d · g', 'Su: d = 1.000 kg/m³ · g = 10 N/kg'];
  if (station === 'hidrolik') return [STATIONS.hidrolik.name, 'P = F / A', 'F: N · A: m² · 1 m² = 10.000 cm²'];
  if (station === 'bilesik') return [STATIONS.bilesik.name, 'h = ?', 'Kolların biçimi farklı'];
  return ['Günlük hayatta', 'sıvı basıncı', 'Kule · Baraj · Kriko · Çaydanlık'];
}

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

function DailyNotebook({ rows, measured }: { rows: LabRow<DailySetup>[]; measured: string[] }) {
  const all = measured.map((id) => rows.find((r) => r.id === id)).filter((r): r is LabRow<DailySetup> => !!r);
  // one station at a time (in free measuring: the station of the newest measurement)
  const station = all.length > 0 ? all[0].setup.station : rows[0].setup.station;
  const done = all.filter((r) => r.setup.station === station);
  const note = station === 'hidrolik' ? DAILY_NOTES.lift : station === 'bilesik' ? DAILY_NOTES.ruler : DAILY_NOTES.tool;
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
                {DAILY_COLUMNS[station].map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {done.map((r) => (
                <tr key={r.id} data-testid={`notebook-${r.id}`} data-pressure={dailyPressure(r.setup) ?? undefined} data-result={dailyResult(r.setup)}>
                  <th scope="row">{r.short}</th>
                  {dailyCells(r.setup).map(([main, small], i) => (
                    <td key={i}>
                      {main}
                      {small && <span className="lab-m2">{small}</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="lab-small" data-testid="lab-model-note">
        {note}
      </p>
    </section>
  );
}

function AirNotebook({ rows, measured }: { rows: LabRow<AirSetup>[]; measured: string[] }) {
  const all = measured.map((id) => rows.find((r) => r.id === id)).filter((r): r is LabRow<AirSetup> => !!r);
  // one experiment at a time (in free measuring: the kind of the newest measurement)
  const kind = all.length > 0 ? all[0].setup.kind : rows[0].setup.kind;
  const done = all.filter((r) => r.setup.kind === kind);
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
                {AIR_COLUMNS[kind].map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {done.map((r) => (
                <tr key={r.id} data-testid={`notebook-${r.id}`} data-result={airResult(r.setup)}>
                  <th scope="row">{r.short}</th>
                  {airCells(r.setup).map(([main, small], i) => (
                    <td key={i}>
                      {main}
                      {small && <span className="lab-m2">{small}</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {kind === 'torricelli' && done.length > 0 && (
        <p className="lab-formula" data-testid="lab-formula">
          {TORRICELLI_FORMULA}
          <span className="lab-m2">{AIR_NOTES.atm}</span>
        </p>
      )}
      <p className="lab-small" data-testid="lab-model-note">
        {kind === 'torricelli' ? AIR_NOTES.mercury : kind === 'oda' ? AIR_NOTES.hpa : AIR_NOTES.isa}
      </p>
    </section>
  );
}

function FlowNotebook({ rows, measured }: { rows: LabRow<FlowSetup>[]; measured: string[] }) {
  const done = measured.map((id) => rows.find((r) => r.id === id)).filter((r): r is LabRow<FlowSetup> => !!r);
  // the columns of the experiment observed last (free observing mixes them; the newest is first there)
  const kind: FlowKind = (done[0] ?? rows[0]).setup.flow;
  const shown = done.filter((r) => r.setup.flow === kind);
  return (
    <section className="lab-notebook" data-testid="lab-notebook" aria-labelledby="notebook-title">
      <h3 id="notebook-title">Deney defteri</h3>
      {shown.length === 0 ? (
        <p className="lab-empty">Henüz gözlem yok.</p>
      ) : (
        <div className="lab-table-wrap">
          <table>
            <thead>
              <tr>
                {FLOW_COLUMNS[kind].map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} data-testid={`notebook-${r.id}`} data-result={flowResult(r.setup)} data-speed={speedOf(r.setup)}>
                  <th scope="row">{r.short}</th>
                  {flowCells(r.setup).map(([main, small], i) => (
                    <td key={i}>
                      {main}
                      {small && <span className="lab-m2">{small}</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="lab-small" data-testid="lab-model-note">
        {FLOW_NOTES.tool[kind]}
      </p>
    </section>
  );
}

function ArchNotebook({ rows, measured }: { rows: LabRow<ArchSetup>[]; measured: string[] }) {
  const done = measured.map((id) => rows.find((r) => r.id === id)).filter((r): r is LabRow<ArchSetup> => !!r);
  // the columns of the experiment measured last (free measuring mixes them; the newest is first there)
  const kind: ArchKind = (done[0] ?? rows[0]).setup.arch;
  const shown = done.filter((r) => r.setup.arch === kind);
  return (
    <section className="lab-notebook" data-testid="lab-notebook" aria-labelledby="notebook-title">
      <h3 id="notebook-title">Deney defteri</h3>
      {shown.length === 0 ? (
        <p className="lab-empty">Henüz ölçüm yok.</p>
      ) : (
        <div className="lab-table-wrap">
          <table>
            <thead>
              <tr>
                {ARCH_COLUMNS[kind].map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} data-testid={`notebook-${r.id}`} data-result={archResult(r.setup)} data-force={archBuoyancy(r.setup)}>
                  <th scope="row">{r.short}</th>
                  {archCells(r.setup).map(([main, small], i) => (
                    <td key={i}>
                      {main}
                      {small && <span className="lab-m2">{small}</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="lab-small" data-testid="lab-model-note">
        {ARCH_NOTES.tool[kind]}
      </p>
    </section>
  );
}

function BuoyNotebook({ rows, measured }: { rows: LabRow<BuoySetup>[]; measured: string[] }) {
  const done = measured.map((id) => rows.find((r) => r.id === id)).filter((r): r is LabRow<BuoySetup> => !!r);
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
                {BUOY_COLUMNS.map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {done.map((r) => (
                <tr key={r.id} data-testid={`notebook-${r.id}`} data-result={buoyResult(r.setup)} data-force={buoyancy(r.setup)}>
                  <th scope="row">{r.short}</th>
                  {buoyCells(r.setup).map(([main, small], i) => (
                    <td key={i}>
                      {main}
                      {small && <span className="lab-m2">{small}</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="lab-small" data-testid="lab-model-note">
        {BUOY_NOTES.tool}
      </p>
    </section>
  );
}

const PHASE_ORDER = ['design', 'predict', 'measure', 'conclude', 'solved'];
const PHASE_NAMES = { design: 'Tasarla', predict: 'Tahmin et', measure: 'Ölç', conclude: 'Sonuç' } as const;
/** Bernoulli İlkesi (teacher's choice A): "Tahmin et → Gözle → Açıkla". */
const OBSERVE_NAMES = { measure: 'Gözle', conclude: 'Açıkla' } as const;

export function LabGame({
  mission,
  step,
  done,
  found,
  dpr,
  onSolved,
  onArchive,
  onPause,
  onError,
}: {
  mission: Mission;
  step: number;
  /** a mission whose stations the student picks: the steps finished so far (then `step` is how many) */
  done?: number[];
  found: number;
  dpr: number;
  onSolved: (step: number) => void;
  onArchive: () => void;
  onPause: () => void;
  onError: (e: Error) => void;
}) {
  const kit = KITS[mission.id] ?? KITS['batmayan-ayakkabi'];
  const free = step >= mission.steps.length;
  // Baraj ve Su Kulesi: which station the student is looking into (null: still choosing)
  const [station, setStation] = useState<number | null>(null);
  const picking = !!done && !free && station === null;
  const index = done ? station : step;
  const exp: Experiment<AnySetup> | null = free || index === null ? null : kit.experiments[index];
  const rows = exp ? exp.rows : kit.free;
  const [predicted, setPredicted] = useState<number | null>(null);
  // Kaldırma Kuvveti: the fair test the student chose first, and the plans they tried that change two things
  const [designed, setDesigned] = useState(false);
  const [designWrong, setDesignWrong] = useState<number[]>([]);
  const [measured, setMeasured] = useState<string[]>([]);
  const [chosen, setChosen] = useState<string>(rows[0].id);
  const pickStation = (i: number | null) => {
    setStation(i);
    setPredicted(null);
    setChosen((i === null ? kit.free : kit.experiments[i].rows)[0].id);
  };
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [freeShown, setFreeShown] = useState<string | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const phase = exp ? labPhase(exp, predicted, measured, solved, designed) : 'measure';
  const design = (i: number) => {
    if (!exp?.design || designed || designWrong.includes(i)) return;
    if (exp.design.options[i].ok) setDesigned(true);
    else setDesignWrong((w) => [...w, i]);
  };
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
      timer.current = window.setTimeout(() => onSolved(index ?? step), SOLVED_MS);
    } else setWrong((w) => [...w, i]);
  };

  // what is in the tray
  const slots: Slot[] = useMemo(() => {
    if (free) {
      const id = freeShown ?? chosen;
      const r = rows.find((x) => x.id === id) ?? rows[0];
      const placed = freeShown !== null && (busy || measured[0] === id);
      return [{ key: `free-${r.id}`, setup: r.setup, x: 0, placed, label: placed && !busy ? resultText(r.setup) : undefined, latest: true }];
    }
    // Arşimet İlkesi: the set-up waits on the bench while the student forms the hypothesis
    if ((kit.kind === 'arch' || kit.kind === 'flow') && phase === 'predict') return [{ key: `wait-${rows[0].id}`, setup: rows[0].setup, x: 0, placed: false }];
    if (picking || phase === 'predict' || phase === 'design') return [];
    return rows
      .map((r, i) => {
        const done = measured.includes(r.id);
        const now = r.id === chosen && (phase === 'measure' || busy);
        if (!done && !now) return null;
        return {
          key: r.id,
          setup: r.setup,
          x: slotX(i, rows.length),
          placed: done || busy,
          label: done ? resultText(r.setup) : undefined,
          latest: measured[measured.length - 1] === r.id,
        };
      })
      .filter((s): s is NonNullable<typeof s> => !!s);
  }, [free, freeShown, chosen, rows, phase, measured, busy, picking, kit.kind]);
  const used = slots.reduce((n, s) => n + (!isLiquid(s.setup) && !isDaily(s.setup) && !isAir(s.setup) && !isBuoy(s.setup) && !isArch(s.setup) && !isFlow(s.setup) && s.setup.object === 'blok' ? s.setup.extra : 0), 0);
  const knowsFormula = free || step >= kit.formulaStep;
  const stationId: StationId | null = kit.kind !== 'daily' ? null : free ? null : index === null ? null : STATION_IDS[index];
  // what the bench shows in mission 3: the station being looked into, in free measuring the chosen set-up's station
  const shown: StationId | null =
    kit.kind !== 'daily' ? null : free ? ((rows.find((r) => r.id === (freeShown ?? chosen)) ?? rows[0]).setup as DailySetup).station : stationId;
  // mission 4: the experiment on the bench (in free measuring the chosen set-up's)
  const airKind: AirKind | null =
    kit.kind !== 'air' ? null : ((exp ? exp.rows[0] : rows.find((r) => r.id === (freeShown ?? chosen)) ?? rows[0]).setup as AirSetup).kind;
  // mission 6: the experiment on the bench (in free measuring the chosen set-up's)
  const archKind: ArchKind | null =
    kit.kind !== 'arch' ? null : ((exp ? exp.rows[0] : rows.find((r) => r.id === (freeShown ?? chosen)) ?? rows[0]).setup as ArchSetup).arch;
  // mission 7: the experiment on the bench (in free observing the chosen set-up's)
  const flowKind: FlowKind | null =
    kit.kind !== 'flow' ? null : ((exp ? exp.rows[0] : rows.find((r) => r.id === (freeShown ?? chosen)) ?? rows[0]).setup as FlowSetup).flow;
  // mission 7 says "Gözle" and "Açıkla" in place of "Ölç" and "Sonuç", also in free observing
  const observe = kit.kind === 'flow';
  const board =
    flowKind
      ? flowBoard(flowKind, free || phase === 'solved')
      : archKind
      ? archBoard(archKind)
      : kit.kind === 'buoy'
      ? ['Kaldırma kuvveti', "Fk = G − G'", "G: havada · G': sıvıda"]
      : airKind
      ? airBoard(airKind)
      : kit.kind === 'daily'
      ? dailyBoard(stationId)
      : kit.kind === 'liquid'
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
  } else if (picking) {
    note = DAILY_NOTES.pick;
    pose = 'point';
  } else if (phase === 'design') {
    note = BUOY_NOTES.design;
    pose = 'point';
  } else if (phase === 'predict') note = exp?.hypothesis ? ARCH_NOTES.hypothesis : exp?.design ? BUOY_NOTES.designed : LAB_NOTES.predict;
  else if (phase === 'measure')
    note = busy ? (observe ? 'Gözleniyor…' : 'Ölçülüyor…') : measured.length === 0 ? (observe ? FLOW_NOTES.measure : LAB_NOTES.measure) : observe ? FLOW_NOTES.left(left) : LAB_NOTES.left(left);
  else if (phase === 'solved') {
    note = observe ? FLOW_NOTES.right : LAB_NOTES.right;
    pose = 'cheer';
  } else {
    const notes = exp!.hypothesis ? ARCH_NOTES : exp!.observe ? FLOW_NOTES : LAB_NOTES;
    note = exp!.right === predicted ? notes.agree : notes.differ;
    pose = exp!.right === predicted ? 'clap' : 'encourage';
  }

  const mood: LabMood = busy ? 'watch' : phase === 'solved' ? 'happy' : 'idle';

  return (
    <div className="lab" data-testid="lab-screen" data-mood={mood} data-board={board.join('|')} data-step={step} data-station={shown ?? undefined} data-air={airKind ?? undefined} data-arch={archKind ?? undefined} data-flow={flowKind ?? undefined} data-phase={free ? 'free' : picking ? 'pick' : phase} data-measured={measured.length} data-busy={String(busy)}>
      <div className="lab-view">
        <SceneGuard onError={onError}>
          <Suspense fallback={<div className="loading">Laboratuvar hazırlanıyor…</div>}>
            <LabScene kind={kit.kind} station={shown} air={airKind} flow={flowKind} slots={slots} board={board} spareWeights={kit.kind === 'sand' ? Math.max(0, 2 - used) : 0} dpr={dpr} mood={mood} />
          </Suspense>
        </SceneGuard>
      </div>

      <aside className="lab-panel" aria-label="Deney">
        <header className="lab-head">
          <div>
            <p className="card-kicker" data-testid="lab-count">
              {mission.name} ·{' '}
              {free ? 'tamamlandı' : done ? `${done.length}/${mission.steps.length} istasyon tamam` : `Deney ${step + 1}/${mission.steps.length}`}
            </p>
            <h2 data-testid="lab-task">{free ? 'Serbest deney' : picking ? 'Bir istasyon seç' : mission.steps[index!].task}</h2>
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

        {picking && (
          <div className="lab-choices lab-stations" role="group" aria-label="İstasyonlar">
            {STATION_IDS.map((id, i) => {
              const finished = done!.includes(i);
              return (
                <button
                  key={id}
                  type="button"
                  className={`lab-choice lab-station${finished ? ' is-done' : ''}`}
                  data-testid={`button-station-${id}`}
                  disabled={finished}
                  onClick={() => pickStation(i)}
                >
                  <strong>
                    {finished ? '✓ ' : `${i + 1}. `}
                    {STATIONS[id].name}
                  </strong>
                  <span>{finished ? 'İncelendi' : STATIONS[id].lead}</span>
                </button>
              );
            })}
          </div>
        )}

        {exp && done && phase === 'predict' && (
          <button type="button" className="secondary lab-back" data-testid="button-station-back" onClick={() => pickStation(null)}>
            ← Başka istasyon seç
          </button>
        )}

        {exp && (
          <ol className="lab-phases" aria-label="Deney adımları">
            {(exp.design ? (['design', 'predict', 'measure', 'conclude'] as const) : (['predict', 'measure', 'conclude'] as const)).map((p) => (
              <li
                key={p}
                className={
                  phase === p || (p === 'conclude' && phase === 'solved')
                    ? 'is-now'
                    : PHASE_ORDER.indexOf(phase) > PHASE_ORDER.indexOf(p)
                      ? 'is-done'
                      : ''
                }
              >
                {p === 'predict' && exp.hypothesis ? 'Hipotez kur' : exp.observe && p !== 'predict' && p !== 'design' ? OBSERVE_NAMES[p] : PHASE_NAMES[p]}
              </li>
            ))}
          </ol>
        )}

        {exp?.design && phase === 'design' && (
          <div className="lab-design" data-testid="lab-design">
            <p className="lab-question" data-testid="lab-design-question">
              {exp.design.question}
            </p>
            <div className="lab-choices" role="group" aria-label="Deney planın">
              {exp.design.options.map((o, i) => (
                <button
                  key={o.text}
                  type="button"
                  className={`lab-choice${designWrong.includes(i) ? ' is-wrong' : ''}`}
                  data-testid={`button-design-${i}`}
                  disabled={designWrong.includes(i)}
                  onClick={() => design(i)}
                >
                  {o.text}
                </button>
              ))}
            </div>
            {designWrong.length > 0 && (
              <p className="lab-feedback is-wrong" data-testid="lab-design-feedback">
                {exp.design.options[designWrong[designWrong.length - 1]].why} Bir daha seç.
              </p>
            )}
          </div>
        )}

        {exp?.design && designed && (
          <p className="lab-predicted" data-testid="lab-designed">
            Deney planın: <strong>{exp.design.options.find((o) => o.ok)!.text}</strong> ✓
          </p>
        )}

        {exp && phase !== 'design' && (
          <p className="lab-question" data-testid="lab-question">
            {exp.question}
          </p>
        )}

        {exp && phase === 'predict' && (
          <div className="lab-choices" role="group" aria-label={exp.hypothesis ? 'Hipotezin' : 'Tahminin'}>
            {exp.predictions.map((p, i) => (
              <button key={p} type="button" className="lab-choice" data-testid={`button-predict-${i}`} onClick={() => setPredicted(i)}>
                {p}
              </button>
            ))}
          </div>
        )}

        {exp && predicted !== null && (
          <p className="lab-predicted" data-testid="lab-predicted">
            {exp.hypothesis ? 'Senin hipotezin: ' : 'Senin tahminin: '}
            <strong>{exp.predictions[predicted]}</strong>
            {phase !== 'measure' &&
              (exp.right === predicted
                ? exp.hypothesis
                  ? ' · ölçümler doğruladı ✓'
                  : exp.observe
                    ? ' · gözlemle uyuştu ✓'
                    : ' · ölçümle uyuştu ✓'
                : exp.hypothesis
                  ? ' · ölçümler doğrulamadı'
                  : exp.observe
                    ? ' · gözlem farklı çıktı'
                    : ' · ölçüm farklı çıktı')}
          </p>
        )}

        {(free || (phase === 'measure' && !picking)) && (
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
              {busy ? (observe ? 'Gözleniyor…' : 'Ölçülüyor…') : observe ? 'Gözle' : 'Ölç'}
            </button>
            {!free && kit.kind === 'sand' && <p className="lab-small">Her ek ağırlık {EXTRA_WEIGHT / 10} kg, yani {EXTRA_WEIGHT} N.</p>}
          </div>
        )}

        {exp && (phase === 'conclude' || phase === 'solved') && (
          <div className="lab-conclude">
            <p className="lab-question">{exp.conclude}</p>
            <div className="lab-choices" role="group" aria-label={exp.observe ? 'Açıklama' : 'Sonuç'}>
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
                {exp.observe ? FLOW_NOTES.right : LAB_NOTES.right}
              </p>
            )}
          </div>
        )}

        {kit.kind === 'flow' ? (
          <FlowNotebook rows={rows as LabRow<FlowSetup>[]} measured={measured} />
        ) : kit.kind === 'arch' ? (
          <ArchNotebook rows={rows as LabRow<ArchSetup>[]} measured={measured} />
        ) : kit.kind === 'buoy' ? (
          <BuoyNotebook rows={rows as LabRow<BuoySetup>[]} measured={measured} />
        ) : kit.kind === 'air' ? (
          <AirNotebook rows={rows as LabRow<AirSetup>[]} measured={measured} />
        ) : kit.kind === 'daily' ? (
          !picking && <DailyNotebook rows={rows as LabRow<DailySetup>[]} measured={measured} />
        ) : kit.kind === 'liquid' ? (
          <LiquidNotebook rows={rows as LabRow<LiquidSetup>[]} measured={measured} showFormula={knowsFormula} />
        ) : (
          <SandNotebook rows={rows as LabRow[]} measured={measured} showPressure={knowsFormula || !!exp?.showPressure} />
        )}
      </aside>
    </div>
  );
}
