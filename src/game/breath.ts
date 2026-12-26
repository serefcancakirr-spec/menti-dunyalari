/**
 * Oyun Aşaması 6 "Nefes Teslimatı" (pure, tested in tests/model/breath.test.ts): the air sacs (alveoli)
 * in the lung part of the heart's loop, Menti's "Yükle" (load oxygen into a red blood cell next to an
 * air sac), and Menti's meter for oxygen and carbon dioxide in the blood around it.
 * The meter is the game's own simple model: it shows only "az / normal / çok", never measured numbers.
 */

// only types from heart.ts: the screen (HUD) uses this file too, and must not load the 3D library
import type { Heart, Tube } from './heart';

export interface Alveolus {
  /** Distance along the lung tube. */
  s: number;
  /** Around the tube: 0 = right, π/2 = up. */
  angle: number;
  /** Where Menti's centre must be across the tube to load next to it. */
  x: number;
  y: number;
}

/** The air sac's sphere: its centre this far from the tube's centre line, and its radius. */
export const ALVEOLUS_OUT = 3.5; // the tube's radius (3.2) + 0.3, checked by tests/model/breath.test.ts
export const ALVEOLUS_RADIUS = 1.5;
/** Menti loads next to the air sac: this far from the tube's centre line, towards it. */
export const ALVEOLUS_REACH = 1.5;
/** Menti must be this close to that place (along and across together): it has to swim to the air sac's side. */
export const LOAD_RANGE = 1.3;
/** Seconds of holding "Yükle" to load one red blood cell. */
export const LOAD_SECONDS = 0.5;
/** Blood is slowest in the capillaries: Menti swims slower in the lungs in this mission … */
export const LUNG_SLOW = 0.3;
/** … and almost stands still while it loads or scans next to an air sac. */
export const LOAD_SLOW = 0.12;
/** Space between two air sacs along the lungs. */
const ALVEOLUS_STEP = 3.1;

/**
 * Oyun Aşaması 7: the same places on the wall are used in the leg muscle's capillaries (the body part of
 * the aorta's loop): there they are muscle fibres, and Menti gives the oxygen away ("Bırak").
 */
export type GasPlace = 'lung' | 'body';

/** The tube with the lung part (or the body part). */
export function gasTube(heart: Heart, place: GasPlace): Tube {
  return heart.pieces.find((p): p is Tube => p.kind === 'tube' && p.zones.some((z) => z.kind === place))!;
}

export function gasZone(t: Tube, place: GasPlace): { from: number; to: number } {
  const z = t.zones.find((x) => x.kind === place)!;
  return { from: z.from, to: Math.min(z.to, t.length) };
}

export const lungTube = (heart: Heart): Tube => gasTube(heart, 'lung');
export const lungZone = (t: Tube): { from: number; to: number } => gasZone(t, 'lung');

/** Air sacs all along the lung part, taking turns around the wall (never two in the same place). */
export function createAlveoli(heart: Heart): Alveolus[] {
  return createSpots(heart, 'lung');
}

/** Places on the wall all along the lung part (air sacs) or the body part (muscle fibres). */
export function createSpots(heart: Heart, place: GasPlace): Alveolus[] {
  const t = gasTube(heart, place);
  const { from, to } = gasZone(t, place);
  const out: Alveolus[] = [];
  // taking turns right and left, never straight up or down (the camera is behind and above Menti)
  const turns = [15, 165, 210, 330, 45, 135, 225, 315];
  for (let s = from + 1.6, k = 0; s <= to - 1.6; s += ALVEOLUS_STEP, k++) {
    const angle = (turns[k % turns.length] * Math.PI) / 180;
    out.push({ s, angle, x: Math.cos(angle) * ALVEOLUS_REACH, y: Math.sin(angle) * ALVEOLUS_REACH });
  }
  return out;
}

export interface NearAlveolus {
  index: number;
  /** From Menti to the loading place: along the tube (+ = ahead) and across. */
  along: number;
  dx: number;
  dy: number;
  dist: number;
  inRange: boolean;
}

/**
 * The air sac Menti should go to: the closest one that is not behind Menti yet (one just passed still
 * counts while it is in range). Null when Menti is not in the lungs or none is left ahead.
 * `open` = may this place still be used (Kas Acil Durumu: a fibre takes at most FIBRE_LIMIT cells in the sprint).
 */
export function nearestAlveolus(alveoli: Alveolus[], s: number, x: number, y: number, open: (index: number) => boolean = () => true): NearAlveolus | null {
  let best: NearAlveolus | null = null;
  alveoli.forEach((a, index) => {
    // Oyun Aşaması 7: in the sprint a muscle fibre that has had its red blood cells is skipped
    if (!open(index)) return;
    const along = a.s - s;
    const dx = a.x - x;
    const dy = a.y - y;
    const dist = Math.hypot(along, dx, dy);
    const inRange = dist <= LOAD_RANGE;
    if (along < 0 && !inRange) return;
    if (!best || (inRange && !best.inRange) || (inRange === best.inRange && dist < best.dist)) best = { index, along, dx, dy, dist, inRange };
  });
  return best;
}

/** Loading progress 0–1: fills while "Yükle" is held next to an air sac, empties when let go. */
export function loadProgress(p: number, active: boolean, dt: number): number {
  const step = Math.min(Math.max(dt, 0), 0.25);
  return active ? Math.min(1, p + step / LOAD_SECONDS) : Math.max(0, p - step / LOAD_SECONDS);
}

/** "Koşucu hızlanıyor": the runner's muscles make more carbon dioxide (extra on the meter) … */
export const RUNNER_EXTRA = 0.6;
/** … and every loaded red blood cell gives some of it to the air. */
export const LOAD_CO2_DROP = 0.12;

/** Carbon dioxide in the blood around Menti (0–1): high where oxygen is low, plus the runner's extra. */
export function co2Of(oxygen: number, extra: number): number {
  return Math.min(1, Math.max(0, 0.1 + 0.5 * (1 - oxygen) + extra));
}

export function extraAfterLoad(extra: number): number {
  return Math.max(0, extra - LOAD_CO2_DROP);
}

export type Level = 'az' | 'normal' | 'çok';
export function levelOf(v: number): Level {
  if (v >= 0.66) return 'çok';
  if (v >= 0.33) return 'normal';
  return 'az';
}

/** Breathing speeds up while carbon dioxide is high ("çok"): seconds for one breath of the air sacs. */
export function breathSeconds(co2: number): number {
  return levelOf(co2) === 'çok' ? 1.6 : 4;
}
export function breathingFast(co2: number): boolean {
  return levelOf(co2) === 'çok';
}

/** How much the air sacs are filled (0 … 1) at a moment, for their breathing in and out. */
export function breathFill(t: number): number {
  return 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
}

/** Menti's evidence notebook ("Kanıt defteri"): the three observations of the mission, in order. */
export const EVIDENCE = [
  'Kanın rengi koyudan açığa döndü.',
  'Oksijen arttı, karbondioksit azaldı.',
  'Karbondioksit artınca soluk alma hızlandı.',
] as const;
