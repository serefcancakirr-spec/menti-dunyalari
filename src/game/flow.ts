/**
 * Heartbeat and blood flow (pure, tested in tests/model/flow.test.ts).
 * Inside an artery the flow surges with every heartbeat: a strong "lub" at the start of the beat
 * and a smaller "dub" about a third of a beat later. Units are scene units per second.
 */

export const BPM = 75;
export const BEAT_SECONDS = 60 / BPM;
/** Flow speed between beats (scene units per second). */
export const FLOW_BASE = 5;
export const LUB_AT = 0.02;
export const DUB_AT = 0.32;
/** The capsule has its own small engine: it moves faster than the blood around it. */
export const CRUISE_FACTOR = 1.35;
export const BOOST_FACTOR = 2.3;

/** Where we are inside the current beat, 0 ≤ phase < 1. */
export function beatPhase(seconds: number, bpm = BPM): number {
  const p = (seconds * bpm) / 60;
  return p - Math.floor(p);
}

function bump(phase: number, centre: number, width: number): number {
  let d = Math.abs(phase - centre);
  d = Math.min(d, 1 - d); // the beat repeats, so measure around the circle
  return Math.exp(-((d / width) ** 2));
}

/** 0 … 1: how strong the heartbeat push is at this moment. */
export function pulse(phase: number): number {
  return Math.min(1, bump(phase, LUB_AT, 0.055) + 0.55 * bump(phase, DUB_AT, 0.045));
}

export function flowSpeed(phase: number, base = FLOW_BASE): number {
  return base * (0.7 + 0.6 * pulse(phase));
}

export function capsuleSpeed(phase: number, boosting: boolean): number {
  return flowSpeed(phase) * (boosting ? BOOST_FACTOR : CRUISE_FACTOR);
}

/** True when the beat moment `at` lies in (prev, next] (handles the wrap from 0.99 to 0.01). */
export function crossed(prev: number, next: number, at: number): boolean {
  if (next >= prev) return prev < at && at <= next;
  return at > prev || at <= next;
}
