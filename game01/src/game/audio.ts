/**
 * Web Audio API로 합성하는 효과음. 외부 사운드 파일 없이 동작한다.
 * 브라우저 정책상 사용자 입력(클릭/키) 이후 unlock()을 불러야 소리가 난다.
 */
type Wave = OscillatorType;

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private muted = false;
  private lastPlay: Record<string, number> = {};

  unlock() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.5;
      master.connect(ctx.destination);

      const len = ctx.sampleRate;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      this.ctx = ctx;
      this.master = master;
      this.noiseBuf = buf;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.02);
    }
  }

  /** 같은 효과음이 너무 촘촘히 겹치지 않도록 */
  private throttle(key: string, gap: number) {
    if (!this.ctx) return false;
    const now = this.ctx.currentTime;
    if (now - (this.lastPlay[key] ?? -1) < gap) return false;
    this.lastPlay[key] = now;
    return true;
  }

  private tone(
    type: Wave,
    f0: number,
    f1: number,
    dur: number,
    vol: number,
    delay = 0,
  ) {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, freq: number, delay = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noiseBuf || this.muted) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(80, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  shot(power: number) {
    if (!this.throttle("shot", 0.07)) return;
    this.tone("square", 1400 + power * 120, 500, 0.05, 0.035);
  }

  bombDrop() {
    this.tone("sine", 1100, 260, 0.42, 0.09);
  }

  explosion(size: "small" | "medium" | "large") {
    if (!this.throttle(`ex-${size}`, size === "large" ? 0.12 : 0.04)) return;
    if (size === "small") this.noise(0.25, 0.25, 2500);
    else if (size === "medium") {
      this.noise(0.45, 0.4, 1600);
      this.tone("sine", 160, 40, 0.3, 0.25);
    } else {
      this.noise(1.1, 0.6, 1200);
      this.tone("sine", 120, 30, 0.8, 0.4);
    }
  }

  hit() {
    if (!this.throttle("hit", 0.05)) return;
    this.tone("square", 300, 180, 0.04, 0.04);
  }

  enemyFire() {
    if (!this.throttle("efire", 0.12)) return;
    this.tone("triangle", 700, 350, 0.08, 0.04);
  }

  powerUp() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone("square", f, f, 0.09, 0.08, i * 0.07));
  }

  bonus() {
    [880, 1320].forEach((f, i) => this.tone("triangle", f, f, 0.1, 0.1, i * 0.08));
  }

  extend() {
    [784, 988, 1175, 1568, 1175, 1568].forEach((f, i) =>
      this.tone("square", f, f, 0.1, 0.07, i * 0.09),
    );
  }

  death() {
    this.noise(1.2, 0.6, 3000);
    this.tone("sawtooth", 600, 40, 1.0, 0.15);
  }

  warning() {
    for (let i = 0; i < 4; i++) {
      this.tone("sawtooth", 440, 880, 0.25, 0.08, i * 0.5);
      this.tone("sawtooth", 880, 440, 0.25, 0.08, i * 0.5 + 0.25);
    }
  }

  stageStart() {
    [392, 523, 659, 784].forEach((f, i) => this.tone("triangle", f, f, 0.15, 0.1, i * 0.12));
  }

  gameOver() {
    [523, 440, 349, 262].forEach((f, i) => this.tone("triangle", f, f * 0.98, 0.3, 0.12, i * 0.28));
  }
}
