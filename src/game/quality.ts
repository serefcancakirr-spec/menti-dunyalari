/**
 * Picture quality levels and the automatic choice (pure, tested in tests/model/quality.test.ts).
 * The game starts at "medium". If the device draws fewer than 28 pictures (frames) a second for
 * 4 seconds, it steps down one level. A fast device (50+ for 6 seconds at medium) steps up once
 * (Oyun Aşaması 2: was 57; the teacher's tablet ran smoothly at high but never stepped up).
 * When the student picks a level by hand, the automatic choice stops.
 */

export type Quality = 'low' | 'medium' | 'high';
export const QUALITIES: Quality[] = ['low', 'medium', 'high'];
export const QUALITY_NAMES: Record<Quality, string> = { low: 'Düşük', medium: 'Orta', high: 'Yüksek' };

export interface QualitySettings {
  /** Upper limit for the device pixel ratio (sharpness). */
  dpr: number;
  redCells: number;
  whiteCells: number;
  /** Oyun Aşaması 4: platelets (trombosit), small enough to be cheap. */
  platelets: number;
  specks: number;
  bloom: boolean;
  antialias: boolean;
  tubeSegments: number;
  radialSegments: number;
}

export const QUALITY_SETTINGS: Record<Quality, QualitySettings> = {
  low: { dpr: 1, redCells: 220, whiteCells: 3, platelets: 24, specks: 350, bloom: false, antialias: false, tubeSegments: 360, radialSegments: 18 },
  medium: { dpr: 1.5, redCells: 480, whiteCells: 6, platelets: 40, specks: 900, bloom: true, antialias: false, tubeSegments: 600, radialSegments: 28 },
  high: { dpr: 2, redCells: 1000, whiteCells: 12, platelets: 70, specks: 2000, bloom: true, antialias: true, tubeSegments: 900, radialSegments: 40 },
};

export const SLOW_FPS = 28;
export const FAST_FPS = 50;
export const SLOW_SECONDS = 4;
export const FAST_SECONDS = 6;

export interface AutoState {
  quality: Quality;
  /** Seconds spent at the current level (the measurement restarts after every change). */
  seconds: number;
  auto: boolean;
  /** Once the game has stepped down, it never steps up again (no back-and-forth). */
  steppedDown: boolean;
}

export function startState(quality: Quality = 'medium'): AutoState {
  return { quality, seconds: 0, auto: true, steppedDown: false };
}

/** Called about twice a second with the average frames per second since the last level change. */
export function autoAdjust(state: AutoState, avgFps: number, elapsed: number): AutoState {
  const seconds = state.seconds + elapsed;
  if (!state.auto) return { ...state, seconds };
  const i = QUALITIES.indexOf(state.quality);
  if (seconds >= SLOW_SECONDS && avgFps < SLOW_FPS && i > 0) {
    return { quality: QUALITIES[i - 1], seconds: 0, auto: true, steppedDown: true };
  }
  if (seconds >= FAST_SECONDS && avgFps >= FAST_FPS && state.quality === 'medium' && !state.steppedDown) {
    return { quality: 'high', seconds: 0, auto: true, steppedDown: false };
  }
  return { ...state, seconds };
}

export function chooseByHand(quality: Quality): AutoState {
  return { quality, seconds: 0, auto: false, steppedDown: false };
}
