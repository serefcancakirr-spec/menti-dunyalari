/**
 * The look of the blood vessel world (pure, tested in tests/model/looks.test.ts).
 * Oyun Aşaması 2 showed three looks (A, B, C) and two Menti forms; the teacher chose look A
 * "Derin kırmızı" and Menti 1 (capsule) on 12 Dec 2026, so since Oyun Aşaması 3 this is the only look.
 */

export interface Look {
  name: string;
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
}

/** Look A "Derin kırmızı" (the teacher's choice). */
export const LOOK: Look = {
  name: 'Derin kırmızı',
  deep: '#16030a',
  fogDensity: 0.05,
  wall: { base: '#4a0a12', capillary: '255, 120, 125', roughness: 0.62, bumpScale: 2.6, emissive: '#ff3b3b', glowBase: 0.16, glowPulse: 0.34 },
  redCells: { lightness: [0.2, 0.27], roughness: 0.5, glow: 0.6 },
  lights: { ambient: 0.35, hemisphere: 0.35, head: 6, ahead: 14, aheadPulse: 12, fill: 2.4 },
  bloom: { intensity: 0.7, threshold: 0.82 },
  vignette: 0.72,
};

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
