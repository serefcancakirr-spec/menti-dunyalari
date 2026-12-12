/**
 * Oyun Aşaması 2 visual samples (pure, tested in tests/model/looks.test.ts).
 * Three looks for the vessel (A, B, C) and two forms of Menti (1 capsule, 2 diver), chosen on the
 * title screen or in the pause window. Nothing is saved: a page refresh starts again with A and 1.
 * The address can name a sample (?gorunum=b&menti=2) so the teacher can share one with the students.
 * In Oyun Aşaması 3 the teacher's choice becomes the only look and the others are removed.
 */

export type LookId = 'a' | 'b' | 'c';
export type MentiForm = 'capsule' | 'diver';

export interface Look {
  id: LookId;
  letter: string;
  name: string;
  note: string;
  /** Background and fog colour (the far end of the tunnel). */
  deep: string;
  fogDensity: number;
  wall: {
    /** Base colour of the wall picture and the colour of its capillaries. */
    base: string;
    capillary: string;
    roughness: number;
    bumpScale: number;
    emissive: string;
    /** emissiveIntensity = glowBase + glowPulse × heartbeat pulse (0–1). */
    glowBase: number;
    glowPulse: number;
  };
  redCells: { lightness: [number, number]; roughness: number; glow: number };
  lights: { ambient: number; hemisphere: number; head: number; ahead: number; aheadPulse: number; fill: number };
  bloom: { intensity: number; threshold: number };
  /** Darkness of the screen edges (CSS vignette, 0–1). */
  vignette: number;
  /** Film grain (only where the glow effect is on: medium and high quality). */
  grain: number;
}

export const LOOKS: Record<LookId, Look> = {
  a: {
    id: 'a',
    letter: 'A',
    name: 'Derin kırmızı',
    note: 'Oyun Aşaması 1’in görünümü, biraz daha ayrıntılı.',
    deep: '#16030a',
    fogDensity: 0.05,
    wall: { base: '#4a0a12', capillary: '255, 120, 125', roughness: 0.62, bumpScale: 2.6, emissive: '#ff3b3b', glowBase: 0.16, glowPulse: 0.34 },
    redCells: { lightness: [0.2, 0.27], roughness: 0.5, glow: 0.6 },
    lights: { ambient: 0.35, hemisphere: 0.35, head: 6, ahead: 14, aheadPulse: 12, fill: 2.4 },
    bloom: { intensity: 0.7, threshold: 0.82 },
    vignette: 0.72,
    grain: 0,
  },
  b: {
    id: 'b',
    letter: 'B',
    name: 'Sinematik',
    note: 'Daha karanlık ve gizemli; damarlar kalp atışıyla parlar.',
    deep: '#0b0105',
    fogDensity: 0.065,
    wall: { base: '#3a060d', capillary: '255, 150, 140', roughness: 0.55, bumpScale: 2.8, emissive: '#ff4a3a', glowBase: 0.1, glowPulse: 0.6 },
    redCells: { lightness: [0.17, 0.24], roughness: 0.42, glow: 0.45 },
    lights: { ambient: 0.22, hemisphere: 0.22, head: 7, ahead: 12, aheadPulse: 20, fill: 2.2 },
    bloom: { intensity: 1.15, threshold: 0.7 },
    vignette: 0.9,
    grain: 0.16,
  },
  c: {
    id: 'c',
    letter: 'C',
    name: 'Canlı doku',
    note: 'Daha aydınlık; ıslak, parlak damar duvarı ve hücreler.',
    deep: '#3a0b14',
    fogDensity: 0.03,
    wall: { base: '#7a1a24', capillary: '255, 175, 170', roughness: 0.26, bumpScale: 3.6, emissive: '#ff5a50', glowBase: 0.1, glowPulse: 0.22 },
    redCells: { lightness: [0.27, 0.36], roughness: 0.28, glow: 0.35 },
    lights: { ambient: 0.55, hemisphere: 0.55, head: 8, ahead: 18, aheadPulse: 10, fill: 3 },
    bloom: { intensity: 0.55, threshold: 0.88 },
    vignette: 0.55,
    grain: 0,
  },
};

export const LOOK_IDS: LookId[] = ['a', 'b', 'c'];

export const MENTI_FORMS: Record<MentiForm, { number: string; name: string; note: string }> = {
  capsule: { number: '1', name: 'Kapsülde Menti', note: 'Cam kapsülün içinde, kolları kumandada.' },
  diver: { number: '2', name: 'Dalgıç Menti', note: 'Cam kasklı dalış giysisi ve sırtında itici.' },
};

export const MENTI_IDS: MentiForm[] = ['capsule', 'diver'];

export const DEFAULT_LOOK: LookId = 'a';
export const DEFAULT_MENTI: MentiForm = 'capsule';

/** Reads a sample from the address (?gorunum=b&menti=2); anything else gives the defaults. */
export function samplesFromQuery(search: string): { look: LookId; menti: MentiForm } {
  const q = new URLSearchParams(search);
  const l = (q.get('gorunum') || '').toLowerCase();
  const m = (q.get('menti') || '').toLowerCase();
  return {
    look: (LOOK_IDS as string[]).includes(l) ? (l as LookId) : DEFAULT_LOOK,
    menti: m === '2' || m === 'diver' ? 'diver' : m === '1' || m === 'capsule' ? 'capsule' : DEFAULT_MENTI,
  };
}

/** The short label shown on the screen, e.g. "Örnek B · Menti 2". */
export function sampleLabel(look: LookId, menti: MentiForm): string {
  return `Örnek ${LOOKS[look].letter} · Menti ${MENTI_FORMS[menti].number}`;
}

/**
 * How open Menti's eyes are (1 open, 0 closed) at time t seconds: a quick blink about every
 * 3.8 seconds, sometimes a double blink, like the blinking drawing on the AI Exam Survival site.
 */
export function eyeOpen(t: number): number {
  const PERIOD = 3.8;
  const CLOSE = 0.14;
  const local = ((t % PERIOD) + PERIOD) % PERIOD;
  const cycle = Math.floor(t / PERIOD);
  const blinkAt = (start: number) => {
    const x = (local - start) / CLOSE;
    if (x < 0 || x > 1) return 1;
    return Math.abs(1 - 2 * x); // closes and opens again
  };
  let open = blinkAt(PERIOD - CLOSE - 0.05);
  if (cycle % 3 === 2) open = Math.min(open, blinkAt(PERIOD - 2 * CLOSE - 0.15));
  return Math.max(0.08, open);
}
