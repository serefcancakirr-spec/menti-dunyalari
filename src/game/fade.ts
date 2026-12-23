/**
 * Cells close to the camera become see-through (pure, tested in tests/model/fade.test.ts).
 * Feedback the teacher passed on after Oyun Aşaması 6: the blood cells that come up to the screen
 * fill it, they could be more transparent. A cell's size on the screen comes from its depth (how far
 * in front of the camera it is). The camera is about 3.6 units behind Menti, so a cell FADE_FAR or more
 * in front of it (Menti and the cells around and ahead of it) stays as it is; a cell between the camera
 * and Menti fades, more the closer it comes, down to FADE_MIN at FADE_NEAR.
 */

export const FADE_FAR = 3.6;
export const FADE_NEAR = 1.4;
export const FADE_MIN = 0.25;

/** Opacity (FADE_MIN–1) of a cell at the given depth in front of the camera. */
export function cellOpacity(depth: number): number {
  if (depth >= FADE_FAR) return 1;
  const t = Math.max(0, Math.min(1, (depth - FADE_NEAR) / (FADE_FAR - FADE_NEAR)));
  return FADE_MIN + (1 - FADE_MIN) * t * t;
}
