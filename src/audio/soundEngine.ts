/* Procedural & sampled Farm Audio Engine — 1:1 faithful port of WoollyDesk's AmbientAudio.swift / sound.js
   Includes: rain, wind, meadow breeze, crickets, 3 bird calls, broom straw sweep, snow crunch,
   coin clink, marimba G5-C6-E6 pet chime, and multi-pitched sheep/lamb bleats (sheep_baa.m4a + formant fallback). */

interface LoopHandle {
  src: AudioBufferSourceNode;
  gain: GainNode;
}

export interface AmbienceFlags {
  rain: boolean;
  wind: boolean;
  meadow: boolean;
  crickets: boolean;
}

const SR = 44100;
const LOOP_VOL: Record<keyof AmbienceFlags, number> = {
  rain: 0.6,
  wind: 0.5,
  meadow: 0.45,
  crickets: 0.25,
};

const BIRDS: Array<[number, number, number, number, number]> = [
  [2900, 3600, 0.08, 2, 0.12],
  [3400, 2700, 0.14, 1, 0],
  [3100, 3700, 0.06, 3, 0.09],
];

function createNoiseGen() {
  let s = 0x1234abcd;
  let brownVal = 0;
  const white = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2147483648 - 1;
  };
  const brown = () => {
    brownVal = Math.max(-1, Math.min(1, brownVal * 0.995 + white() * 0.04));
    return brownVal;
  };
  return { white, brown };
}

class FarmSoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ready = false;
  private buffers: Record<string, AudioBuffer> = {};
  private loops: Partial<Record<keyof AmbienceFlags, LoopHandle>> = {};
  private want: AmbienceFlags = { rain: false, wind: false, meadow: false, crickets: false };

  private ambientEnabled = false;
  private toolEnabled = true;
  private paused = false;
  private volume = 0.65;

  private meadowTimer: number | null = null;
  private voiceTurn = 0;
  private birdTurn = 0;
  private lastSweepTime = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlock = () => this.ensureContext();
      window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
      window.addEventListener('keydown', unlock, { capture: true, passive: true });
      document.addEventListener('visibilitychange', () => this.syncLoops());
    }
  }

  public configure(opts: {
    ambientEnabled: boolean;
    toolEnabled: boolean;
    volume: number;
    paused: boolean;
  }) {
    const prevAmbient = this.ambientEnabled;
    this.ambientEnabled = opts.ambientEnabled;
    this.toolEnabled = opts.toolEnabled;
    this.volume = Math.max(0, Math.min(1, opts.volume));
    this.paused = opts.paused;

    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.volume * 0.7, this.ctx.currentTime, 0.08);
    }
    if ((this.ambientEnabled || this.toolEnabled) && !this.ready) {
      this.ensureContext();
    }
    if (!prevAmbient && this.ambientEnabled && !this.paused) {
      this.chime();
    }
    this.syncLoops();
  }

  public setAmbience(flags: AmbienceFlags) {
    this.want = flags;
    this.syncLoops();
  }

  private makeBuffer(
    seconds: number,
    fn: (t: number, r: ReturnType<typeof createNoiseGen>) => number
  ): AudioBuffer {
    const ctx = this.ctx!;
    const n = Math.floor(seconds * SR);
    const b = ctx.createBuffer(1, n, SR);
    const d = b.getChannelData(0);
    const r = createNoiseGen();
    const fade = Math.floor(SR * 0.03);
    for (let i = 0; i < n; i++) {
      let v = fn(i / SR, r);
      if (i < fade) v *= i / fade;
      if (i > n - fade) v *= (n - i) / fade;
      d[i] = v;
    }
    return b;
  }

  private buildFallbackBleat(f0: number, length: number): AudioBuffer {
    const ctx = this.ctx!;
    const n = Math.floor(length * SR);
    const out = ctx.createBuffer(1, n, SR);
    const d = out.getChannelData(0);
    const r = createNoiseGen();
    const g = (f: number, c: number, w: number) =>
      Math.exp(-((f - c) * (f - c)) / (2 * w * w));
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const u = t / length;
      const f =
        f0 *
        (0.94 +
          0.12 * Math.sin(Math.PI * Math.min(1, u * 1.6)) -
          0.08 * Math.max(0, u - 0.6)) *
        (1 + 0.035 * Math.sin(2 * Math.PI * 9.5 * t) * Math.min(1, u * 4));
      phase += f / SR;
      const open = Math.min(1, u / 0.12) * Math.min(1, (1 - u) / 0.25 + 0.3);
      const F1 = 380 + 340 * open;
      const F2 = 1050 + 250 * open;
      let v = 0;
      for (let h = 1; h * f < 4500; h++) {
        const fh = h * f;
        v +=
          ((0.9 * g(fh, F1, 140) +
            0.55 * g(fh, F2, 170) +
            0.25 * g(fh, 2500, 260) +
            0.04) /
            Math.sqrt(h)) *
          Math.sin(2 * Math.PI * phase * h);
      }
      const breath = (r.white() - 0.7 * r.brown()) * 0.06 * open;
      const trem =
        1 - 0.28 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 9.5 * t + 0.6)) * Math.min(1, u * 3);
      d[i] =
        (v * 0.26 + breath) *
        trem *
        Math.min(1, t / 0.05) *
        Math.min(1, (length - t) / 0.22);
    }
    return out;
  }

  public ensureContext() {
    if (!this.ambientEnabled && !this.toolEnabled) return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume * 0.7;
      this.master.connect(this.ctx.destination);

      this.buffers.rain = this.makeBuffer(
        4,
        (_t, r) =>
          r.white() * 0.05 + r.brown() * 0.12 + (r.white() > 0.9993 ? r.white() * 0.25 : 0)
      );
      this.buffers.wind = this.makeBuffer(
        6,
        (t, r) => r.brown() * 0.22 * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin((t * 2 * Math.PI) / 6)))
      );
      this.buffers.meadow = this.makeBuffer(
        9,
        (t, r) => r.brown() * 0.045 * (0.6 + 0.4 * Math.sin((t * 2 * Math.PI) / 9))
      );
      this.buffers.crickets = this.makeBuffer(6, (t) => {
        const c = (f: number, period: number, offset: number, amp: number) => {
          const u = (t + offset) % period;
          if (u >= 0.24) return 0;
          return (
            Math.sin(2 * Math.PI * f * t) *
            Math.max(0, Math.sin(2 * Math.PI * 28 * u)) *
            Math.sin((Math.PI * u) / 0.24) *
            amp
          );
        };
        return c(4600, 0.9, 0, 0.035) + c(5150, 1.2, 0.4, 0.025);
      });

      BIRDS.forEach(([f0, f1, d, n, gap], idx) => {
        this.buffers[`bird${idx}`] = this.makeBuffer(1.2, (t) => {
          let v = 0;
          for (let k = 0; k < n; k++) {
            const u = t - 0.05 - k * (d + gap);
            if (u < 0 || u >= d) continue;
            const env = Math.sin((Math.PI * u) / d);
            v +=
              Math.sin(2 * Math.PI * (f0 * u + ((f1 - f0) * u * u) / (2 * d))) *
              env *
              env *
              0.08;
          }
          return v;
        });
      });

      const sweepFn = (t: number, r: ReturnType<typeof createNoiseGen>) => {
        const env = Math.sin(Math.min(1, t / 0.36) * Math.PI);
        const bristle = r.white() - 0.6 * r.brown();
        const scratch = r.white() > 0.985 ? r.white() * 0.6 : 0;
        return env * env * (bristle * 0.32 + scratch * 0.3);
      };
      this.buffers.sweep = this.makeBuffer(0.38, sweepFn);
      this.buffers.sweep2 = this.makeBuffer(0.32, (t, r) => sweepFn(t * 1.15, r) * 0.85);
      this.buffers.snip = this.makeBuffer(0.2, (t, r) => {
        const env = Math.exp(-t * 26);
        return env * (r.white() * 0.35 + Math.sin(t * 2 * Math.PI * 2400) * 0.25);
      });
      this.buffers.crunch = this.makeBuffer(0.42, (t, r) => {
        const env = Math.min(1, t * 40) * Math.exp(-t * 5.5);
        let v = r.brown() * 0.55;
        if (r.white() > 0.93) v += r.white() * 0.7;
        return env * v * 0.6 + Math.sin(t * 2 * Math.PI * 90) * Math.exp(-t * 18) * 0.35;
      });
      this.buffers.coins = this.makeBuffer(0.5, (t) => {
        const a = Math.sin(t * 2 * Math.PI * 1760) * Math.exp(-t * 9);
        const u = t - 0.09;
        const b = u > 0 ? Math.sin(u * 2 * Math.PI * 2349) * Math.exp(-u * 9) : 0;
        return (a + b) * 0.14;
      });
      this.buffers.chime = this.makeBuffer(0.9, (t) => {
        const note = (f: number, t0: number, amp: number) => {
          const u = t - t0;
          if (u < 0) return 0;
          return (
            (Math.sin(u * 2 * Math.PI * f) +
              0.18 * Math.sin(u * 2 * Math.PI * f * 4) * Math.exp(-u * 14)) *
            Math.min(1, u * 120) *
            Math.exp(-u * 5.5) *
            amp
          );
        };
        return (note(784, 0, 0.55) + note(1047, 0.11, 0.5) + note(1319, 0.22, 0.42)) * 0.24;
      });

      this.buffers.baa = this.buildFallbackBleat(190, 0.95);
      this.ready = true;

      fetch('./sounds/sheep_baa.m4a')
        .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject()))
        .then((arr) => this.ctx!.decodeAudioData(arr))
        .then((decoded) => {
          const ch = decoded.getChannelData(0);
          let peak = 0;
          for (let i = 0; i < ch.length; i++) peak = Math.max(peak, Math.abs(ch[i]));
          if (peak > 0.001) {
            for (let i = 0; i < ch.length; i++) ch[i] *= 0.7 / peak;
          }
          this.buffers.baa = decoded;
        })
        .catch(() => {
          // Synthesized bleat buffer already loaded as fallback
        });
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncLoops();
  }

  private canPlayAmbient(): boolean {
    return (
      this.ambientEnabled &&
      !this.paused &&
      this.ready &&
      !!this.ctx &&
      this.ctx.state !== 'closed' &&
      !document.hidden
    );
  }

  private canPlayTool(): boolean {
    return (
      this.toolEnabled &&
      !this.paused &&
      this.ready &&
      !!this.ctx &&
      this.ctx.state !== 'closed' &&
      !document.hidden
    );
  }

  private playOneShot(name: string, vol = 1, rate = 1) {
    if (!this.ctx || !this.master || !this.buffers[name]) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const src = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    src.buffer = this.buffers[name];
    src.playbackRate.value = rate;
    g.gain.value = vol;
    src.connect(g).connect(this.master);
    src.start();
  }

  private syncLoops() {
    if (!this.ready || !this.ctx || !this.master) return;
    const keys: Array<keyof AmbienceFlags> = ['rain', 'wind', 'meadow', 'crickets'];
    for (const k of keys) {
      const shouldPlay = this.canPlayAmbient() && this.want[k];
      const active = this.loops[k];
      const now = this.ctx.currentTime;
      if (shouldPlay && !active) {
        const src = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        src.buffer = this.buffers[k];
        src.loop = true;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(LOOP_VOL[k], now + 1.2);
        src.connect(gain).connect(this.master);
        src.start();
        this.loops[k] = { src, gain };
      } else if (!shouldPlay && active) {
        active.gain.gain.cancelScheduledValues(now);
        active.gain.gain.setValueAtTime(active.gain.gain.value, now);
        active.gain.gain.linearRampToValueAtTime(0, now + 0.7);
        try {
          active.src.stop(now + 0.75);
        } catch {
          // ignore if already stopped
        }
        delete this.loops[k];
      }
    }

    if (this.meadowTimer !== null) {
      window.clearTimeout(this.meadowTimer);
      this.meadowTimer = null;
    }
    if (this.canPlayAmbient() && this.want.meadow) {
      this.meadowTimer = window.setTimeout(
        () => this.tickMeadowLife(),
        3500 + Math.random() * 4000
      );
    }
  }

  private tickMeadowLife() {
    if (!this.canPlayAmbient() || !this.want.meadow) return;
    if (this.voiceTurn % 2 === 0) {
      const voices = [1, 1.28, 0.84, 1, 1.42];
      const rate = voices[Math.floor(this.voiceTurn / 2) % voices.length];
      this.playOneShot('baa', 0.32, rate);
    } else {
      this.playOneShot(`bird${this.birdTurn++ % BIRDS.length}`, 0.48, 1);
    }
    this.voiceTurn++;
    this.meadowTimer = window.setTimeout(
      () => this.tickMeadowLife(),
      7500 + Math.random() * 6500
    );
  }

  public bleat(isLamb = false) {
    this.ensureContext();
    if (!this.canPlayAmbient() && !this.canPlayTool()) return;
    const k = Math.random();
    const rate = isLamb ? (k < 0.5 ? 1.28 : 1.42) : k < 0.5 ? 1 : 0.84 + k * 0.2;
    this.playOneShot('baa', 0.72, rate);
  }

  public chime() {
    this.ensureContext();
    if (!this.canPlayAmbient() && !this.canPlayTool()) return;
    this.playOneShot('chime', 0.7);
  }

  public coin() {
    this.ensureContext();
    if (!this.canPlayTool() && !this.canPlayAmbient()) return;
    this.playOneShot('coins', 0.85);
  }

  public snip() {
    this.ensureContext();
    if (!this.canPlayTool()) return;
    this.playOneShot('snip', 0.7, 0.92 + Math.random() * 0.16);
  }

  public sweep() {
    this.ensureContext();
    if (!this.canPlayTool() || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastSweepTime < 0.18) return;
    this.lastSweepTime = now;
    this.playOneShot(Math.random() < 0.5 ? 'sweep' : 'sweep2', 0.78);
  }

  public crunch() {
    this.ensureContext();
    if (!this.canPlayTool() || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastSweepTime < 0.22) return;
    this.lastSweepTime = now;
    this.playOneShot('crunch', 0.8);
  }
}

export const farmSound = new FarmSoundEngine();
