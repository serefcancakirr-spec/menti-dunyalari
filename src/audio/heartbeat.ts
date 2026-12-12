/**
 * Sound made in the browser with the Web Audio API (no sound files): a heartbeat "thump" and a low
 * rumble of flowing blood that grows when the capsule speeds up. Created only after the "Başla" tap
 * (browsers allow sound only after a tap), quiet when muted, paused or when the tab is hidden.
 */

export class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private rumble: GainNode | null = null;
  private rumbleFilter: BiquadFilterNode | null = null;
  muted = false;

  get started(): boolean {
    return this.ctx !== null;
  }

  start(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    this.master.connect(ctx.destination);

    // brown noise, looped, low-passed = the rumble of the flow
    const seconds = 3;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.2;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    this.rumbleFilter = ctx.createBiquadFilter();
    this.rumbleFilter.type = 'lowpass';
    this.rumbleFilter.frequency.value = 240;
    this.rumble = ctx.createGain();
    this.rumble.gain.value = 0.18;
    noise.connect(this.rumbleFilter).connect(this.rumble).connect(this.master);
    noise.start();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  suspend(): void {
    void this.ctx?.suspend();
  }

  resume(): void {
    void this.ctx?.resume();
  }

  /** strength 1 = "lub", about 0.55 = "dub". */
  beat(strength: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(64, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.16);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 170;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.95 * strength, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    osc.connect(lp).connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.35);
  }

  /** speed in scene units per second; boost makes the rumble brighter and louder. */
  flow(speed: number): void {
    if (!this.ctx || !this.rumble || !this.rumbleFilter) return;
    const t = this.ctx.currentTime;
    this.rumble.gain.setTargetAtTime(0.1 + Math.min(0.35, speed / 45), t, 0.15);
    this.rumbleFilter.frequency.setTargetAtTime(170 + speed * 18, t, 0.2);
  }
}

export const gameAudio = new GameAudio();
