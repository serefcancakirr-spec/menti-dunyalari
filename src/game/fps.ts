/**
 * Frames-per-second meter (pure, tested in tests/model/fps.test.ts).
 * Keeps the frame times of the last `windowSeconds` and reports the average and the lowest
 * one-second value, so the teacher can read how smoothly the game runs on a school tablet.
 */

export class FpsMeter {
  private frames: { at: number; dt: number }[] = [];
  private now = 0;
  constructor(private windowSeconds = 10) {}

  /** dt = seconds since the previous frame. */
  add(dt: number): void {
    if (!(dt > 0) || dt > 1) return; // a paused or hidden tab is not a slow frame
    this.now += dt;
    this.frames.push({ at: this.now, dt });
    const from = this.now - this.windowSeconds;
    while (this.frames.length && this.frames[0].at < from) this.frames.shift();
  }

  reset(): void {
    this.frames = [];
    this.now = 0;
  }

  /** Average frames per second over the last `seconds` (default: the whole window). */
  average(seconds = this.windowSeconds): number {
    const from = this.now - seconds;
    let n = 0;
    let time = 0;
    for (const f of this.frames) {
      if (f.at <= from) continue;
      n++;
      time += f.dt;
    }
    return time > 0 ? n / time : 0;
  }

  /** The lowest frames-per-second of any whole second in the window (0 if less than a second measured). */
  lowest(): number {
    if (this.now < 1) return 0;
    let low = Infinity;
    const first = Math.max(0, this.now - this.windowSeconds);
    for (let end = this.now; end - 1 >= first - 1e-9; end -= 1) {
      let n = 0;
      let time = 0;
      for (const f of this.frames) {
        if (f.at > end - 1 && f.at <= end) {
          n++;
          time += f.dt;
        }
      }
      if (time > 0) low = Math.min(low, n / time);
    }
    return low === Infinity ? 0 : low;
  }

  seconds(): number {
    return Math.min(this.now, this.windowSeconds);
  }
}
