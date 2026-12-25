/**
 * Oyun Aşaması 7 "Kas Acil Durumu" (pure, tested in tests/model/muscle.test.ts): Menti gives the oxygen
 * of red blood cells to the leg muscle ("Bırak" next to a muscle fibre), the muscle's oxygen on Menti's
 * meter, and the runner's sprint: the heart beats faster and the muscle needs oxygen before the time is up.
 * The meter is the game's own simple model: only "az / normal" for the muscle, never measured numbers.
 */

/** The muscle's oxygen (0–1) when Menti arrives: the working muscle has used much of it. */
export const MUSCLE_START = 0.26;
/** Every red blood cell that gives its oxygen to the muscle adds this much. */
export const RELEASE_GAIN = 0.08;
/**
 * The sprint ("depar"): the muscle uses its oxygen fast, so it drops to this ("az"); the 4th red blood cell
 * brings it back to "normal", so the student sees it before the 5th ends the step.
 */
export const SPRINT_START = 0.18;
/** Seconds for the sprint's red blood cells (counted only while Menti is in the muscle's capillaries). */
export const SPRINT_SECONDS = 60;
/**
 * In the sprint a muscle fibre takes the oxygen of at most this many red blood cells, then the ring moves to
 * the next fibre (teacher's choice after the sample pictures, 25 Dec 2026): Menti swims from fibre to fibre.
 */
export const FIBRE_LIMIT = 2;

/** May Menti still give oxygen to this fibre? (Only the sprint has a limit.) */
export function fibreOpen(used: number[], index: number, sprint: boolean): boolean {
  return !sprint || (used[index] ?? 0) < FIBRE_LIMIT;
}

/** Heartbeats a minute: at rest (as in flow.ts) and in the sprint. */
export const REST_BPM = 75;
export const SPRINT_BPM = 120;

export type MuscleLevel = 'az' | 'normal';
export function muscleLevel(v: number): MuscleLevel {
  return v >= 0.5 ? 'normal' : 'az';
}

export function muscleAfterRelease(v: number): number {
  return Math.min(1, v + RELEASE_GAIN);
}

/** The sprint's clock: it runs only while Menti is in the muscle's capillaries (and the game is not paused). */
export function sprintTimeLeft(left: number, dt: number, inMuscle: boolean): number {
  return inMuscle ? Math.max(0, left - Math.max(0, dt)) : left;
}

/** Whole seconds shown on the meter. */
export function secondsShown(left: number): number {
  return Math.ceil(Math.max(0, left));
}

/**
 * The model of the systemic circulation ("büyük dolaşım") shown at the end of the mission: the blood's way
 * from the left ventricle to the right atrium, its oxygen (1 bright red … 0 dark red), and where the gases go.
 */
export const BODY_MODEL: { name: string; oxygen: number; note?: string }[] = [
  { name: 'Sol karıncık', oxygen: 1 },
  { name: 'Aort', oxygen: 1 },
  { name: 'Kas kılcalları', oxygen: 0.5, note: 'Oksijen kandan kasa, karbondioksit kastan kana geçer.' },
  { name: 'Toplardamarlar', oxygen: 0 },
  { name: 'Sağ kulakçık', oxygen: 0 },
];
