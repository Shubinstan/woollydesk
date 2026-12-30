/* Procedural & sampled Farm Audio Engine — Ultra-light lazy-synthesized port (0ms startup cost!)
   Buffers are synthesized lazily on demand at 22050 Hz ONLY when a specific sound is played,
   eliminating 100% of main-thread audio synthesis delay on startup and first click. */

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

const SR = 22050;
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
    brownVal = Math.max(-1, Math.min(1, brownVal * 0.992 + white() * 0.05));
    return brownVal;
  };
  return { white, brown };
}

class FarmSoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private baaFetchStarted = false;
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
      // Soft, delicate desktop foley level (~40% quieter so sounds are cozy and never intrusive)
      this.master.gain.setTargetAtTime(this.volume * 0.42, this.ctx.currentTime, 0.08);
    }
    // Only spin up AudioContext automatically if user actively enabled ambient background audio
    if (this.ambientEnabled && !this.paused) {
      this.ensureContext();
      if (!prevAmbient) {
        this.chime();
      }
    }
    if (this.ctx) {
      this.syncLoops();
    }
  }

  public setAmbience(flags: AmbienceFlags) {
    this.want = flags;
    if (this.ctx) {
      this.syncLoops();
    }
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
    const fade = Math.floor(SR * 0.025);
    for (let i = 0; i < n; i++) {
      let v = fn(i / SR, r);
      if (i < fade) v *= i / fade;
      if (i > n - fade) v *= (n - i) / fade;
      d[i] = v;
    }
    return b;
  }

  private buildFastFallbackBleat(f0: number, length: number): AudioBuffer {
    const ctx = this.ctx!;
    const n = Math.floor(length * SR);
    const out = ctx.createBuffer(1, n, SR);
    const d = out.getChannelData(0);
    const r = createNoiseGen();
    const weights = [0.55, 0.85, 0.7, 0.45, 0.25, 0.14];
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const u = t / length;
      const f =
        f0 *
        (0.95 + 0.1 * Math.sin(Math.PI * Math.min(1, u * 1.6))) *
        (1 + 0.03 * Math.sin(2 * Math.PI * 9.5 * t));
      phase += f / SR;
      let v = 0;
      const baseAng = 2 * Math.PI * phase;
      for (let h = 0; h < weights.length; h++) {
        v += weights[h] * Math.sin(baseAng * (h + 1));
      }
      const breath = (r.white() - 0.6 * r.brown()) * 0.04;
      const trem = 1 - 0.24 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 9.5 * t));
      d[i] =
        (v * 0.18 + breath) *
        trem *
        Math.min(1, t / 0.045) *
        Math.min(1, (length - t) / 0.2);
    }
    return out;
  }

  private getOrCreateBuffer(name: string): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.buffers[name]) return this.buffers[name];

    let buf: AudioBuffer | null = null;
    switch (name) {
      case 'chime':
        buf = this.makeBuffer(0.75, (t) => {
          const note = (f: number, t0: number, amp: number) => {
            const u = t - t0;
            if (u < 0) return 0;
            return (
              (Math.sin(u * 2 * Math.PI * f) +
                0.16 * Math.sin(u * 2 * Math.PI * f * 3) * Math.exp(-u * 14)) *
              Math.min(1, u * 120) *
              Math.exp(-u * 6) *
              amp
            );
          };
          return (note(784, 0, 0.55) + note(1047, 0.1, 0.5) + note(1319, 0.2, 0.42)) * 0.24;
        });
        break;
      case 'coins':
        buf = this.makeBuffer(0.45, (t) => {
          const a = Math.sin(t * 2 * Math.PI * 1760) * Math.exp(-t * 9);
          const u = t - 0.09;
          const b = u > 0 ? Math.sin(u * 2 * Math.PI * 2349) * Math.exp(-u * 9) : 0;
          return (a + b) * 0.14;
        });
        break;
      case 'snip':
        buf = this.makeBuffer(0.18, (t, r) => {
          const env = Math.exp(-t * 26);
          return env * (r.white() * 0.35 + Math.sin(t * 2 * Math.PI * 2400) * 0.25);
        });
        break;
      case 'sweep':
      case 'sweep2': {
        const mult = name === 'sweep2' ? 1.15 : 1;
        buf = this.makeBuffer(0.34, (t, r) => {
          const tt = t * mult;
          const env = Math.sin(Math.min(1, tt / 0.34) * Math.PI);
          const bristle = r.white() - 0.6 * r.brown();
          const scratch = r.white() > 0.985 ? r.white() * 0.6 : 0;
          return env * env * (bristle * 0.32 + scratch * 0.3);
        });
        break;
      }
      case 'crunch':
        buf = this.makeBuffer(0.38, (t, r) => {
          const env = Math.min(1, t * 40) * Math.exp(-t * 5.5);
          let v = r.brown() * 0.55;
          if (r.white() > 0.93) v += r.white() * 0.7;
          return env * v * 0.6 + Math.sin(t * 2 * Math.PI * 90) * Math.exp(-t * 18) * 0.35;
        });
        break;
      case 'purr':
        // Warm, soothing rhythmic Scottish Fold throat purr (inhale + exhale rumble!)
        buf = this.makeBuffer(1.25, (t, r) => {
          const cycle = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 25.5);
          const breathEnv = Math.sin(Math.min(1, t / 1.25) * Math.PI);
          const rumble =
            Math.sin(t * 2 * Math.PI * 52) * 0.28 +
            Math.sin(t * 2 * Math.PI * 104) * 0.16 +
            r.brown() * 0.34;
          return rumble * (0.35 + 0.65 * cycle) * breathEnv * 0.72;
        });
        break;
      case 'meow': {
        // Expressive, sweet melodic kitten/cat "Mya-a-ow~" with formant harmonic contour
        const dur = 0.56;
        let ph = 0;
        buf = this.makeBuffer(dur, (t, r) => {
          const u = t / dur;
          // Pitch rises warmly on "mya-" then glides gently down on "-ow"
          const pitchCurve =
            u < 0.28
              ? 520 + (u / 0.28) * 320
              : 840 - ((u - 0.28) / 0.72) * 350;
          const vibrato = 1 + 0.018 * Math.sin(2 * Math.PI * 7.5 * t);
          const f = pitchCurve * vibrato;
          ph += f / SR;
          const ang = 2 * Math.PI * ph;
          // Mouth opening formant envelope ("m" -> "ya" -> "u")
          const openMouth = Math.sin(Math.pow(u, 0.75) * Math.PI);
          const voice =
            Math.sin(ang) * 0.58 +
            Math.sin(ang * 2) * (0.32 + 0.22 * openMouth) +
            Math.sin(ang * 3) * (0.14 * openMouth) +
            r.white() * 0.025;
          const env =
            Math.min(1, t / 0.035) *
            Math.min(1, (dur - t) / 0.12) *
            (0.65 + 0.35 * openMouth);
          return voice * env * 0.38;
        });
        break;
      }
      case 'cat_startled': {
        // Funny dramatic startled "Myaaow-PSSHH!" when Melissa touches river water!
        const dur = 0.62;
        let ph = 0;
        buf = this.makeBuffer(dur, (t, r) => {
          const u = t / dur;
          const f = 760 + Math.sin(Math.min(1, u * 2.2) * Math.PI) * 460 - u * 220;
          ph += f / SR;
          const ang = 2 * Math.PI * ph;
          const yowl =
            (Math.sin(ang) * 0.55 + Math.sin(ang * 2) * 0.35 + Math.sin(ang * 3) * 0.18) *
            Math.exp(-t * 3.2);
          const hiss =
            u > 0.15 ? (r.white() * 0.45 - r.brown() * 0.2) * Math.exp(-(u - 0.15) * 6.5) : 0;
          const env = Math.min(1, t / 0.018) * Math.min(1, (dur - t) / 0.09);
          return (yowl * 0.38 + hiss * 0.36) * env;
        });
        break;
      }
      case 'bell':
        // Warm brass pasture bell with rich overtones
        buf = this.makeBuffer(1.15, (t) => {
          const strike = (t0: number, amp: number) => {
            const u = t - t0;
            if (u < 0) return 0;
            return (
              (Math.sin(u * 2 * Math.PI * 1174.6) * Math.exp(-u * 3.8) +
                0.45 * Math.sin(u * 2 * Math.PI * 1760) * Math.exp(-u * 5.5) +
                0.22 * Math.sin(u * 2 * Math.PI * 2637) * Math.exp(-u * 8.5)) *
              Math.min(1, u * 160) *
              amp
            );
          };
          return (strike(0, 0.22) + strike(0.24, 0.16)) * 0.85;
        });
        break;
      case 'lap':
        // Gentle detailed water lapping droplet sound when an animal drinks
        buf = this.makeBuffer(0.26, (t, r) => {
          const lap1 =
            Math.sin(t * 2 * Math.PI * (520 + t * 1150)) *
            Math.min(1, t * 90) *
            Math.exp(-t * 22);
          const u2 = Math.max(0, t - 0.11);
          const lap2 =
            u2 > 0
              ? Math.sin(u2 * 2 * Math.PI * (580 + u2 * 1250)) *
                Math.min(1, u2 * 90) *
                Math.exp(-u2 * 24)
              : 0;
          return (lap1 * 0.22 + lap2 * 0.18 + r.white() * Math.exp(-t * 16) * 0.05) * 0.85;
        });
        break;
      case 'kibble':
        // Crisp dry kibble pellets trickling into a ceramic cat bowl
        buf = this.makeBuffer(0.36, (t, r) => {
          let sum = 0;
          for (let i = 0; i < 6; i++) {
            const u = t - i * 0.048;
            if (u > 0) {
              const f = 1450 + ((i * 317) % 620);
              sum += Math.sin(u * 2 * Math.PI * f) * Math.exp(-u * 38) * 0.16;
            }
          }
          return sum + r.white() * Math.exp(-t * 8) * 0.06;
        });
        break;
      case 'dizzy': {
        // Playful whimsical cartoon head-spin harp/flute warble!
        const dur = 0.68;
        let ph = 0;
        buf = this.makeBuffer(dur, (t) => {
          const f = 560 + Math.sin(t * 2 * Math.PI * 10.5) * 145 + t * 180;
          ph += f / SR;
          const env = Math.sin(Math.min(1, t / dur) * Math.PI) * Math.exp(-t * 1.4);
          return (Math.sin(2 * Math.PI * ph) * 0.24 + Math.sin(4 * Math.PI * ph) * 0.09) * env;
        });
        break;
      }
      case 'splash':
        buf = this.makeBuffer(0.32, (t, r) => {
          const env = Math.min(1, t * 50) * Math.exp(-t * 9);
          const drop = Math.sin(t * 2 * Math.PI * (420 + t * 900)) * Math.exp(-t * 18) * 0.2;
          return env * r.white() * 0.22 + drop;
        });
        break;
      case 'baa':
        buf = this.buildFastFallbackBleat(190, 0.85);
        break;
      case 'rain':
        buf = this.makeBuffer(
          3,
          (_t, r) =>
            r.white() * 0.05 + r.brown() * 0.12 + (r.white() > 0.999 ? r.white() * 0.24 : 0)
        );
        break;
      case 'wind':
        buf = this.makeBuffer(
          4,
          (t, r) => r.brown() * 0.22 * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin((t * 2 * Math.PI) / 4)))
        );
        break;
      case 'meadow':
        buf = this.makeBuffer(
          5,
          (t, r) => r.brown() * 0.045 * (0.6 + 0.4 * Math.sin((t * 2 * Math.PI) / 5))
        );
        break;
      case 'crickets':
        buf = this.makeBuffer(4, (t) => {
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
        break;
      default:
        if (name.startsWith('bird')) {
          const idx = Number(name.slice(4)) || 0;
          const [f0, f1, d, n, gap] = BIRDS[idx % BIRDS.length];
          buf = this.makeBuffer(1.0, (t) => {
            let v = 0;
            for (let k = 0; k < n; k++) {
              const u = t - 0.04 - k * (d + gap);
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
        }
        break;
    }

    if (buf) {
      this.buffers[name] = buf;
    }
    return buf;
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
      this.master.gain.value = this.volume * 0.42;
      this.master.connect(this.ctx.destination);
    }

    if (!this.baaFetchStarted && this.ctx) {
      this.baaFetchStarted = true;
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
          // Fast synthesized bleat buffer is created lazily if needed
        });
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private canPlayAmbient(): boolean {
    return (
      this.ambientEnabled &&
      !this.paused &&
      !!this.ctx &&
      this.ctx.state !== 'closed' &&
      !document.hidden
    );
  }

  private canPlayTool(): boolean {
    return (
      this.toolEnabled &&
      !this.paused &&
      !!this.ctx &&
      this.ctx.state !== 'closed' &&
      !document.hidden
    );
  }

  private playOneShot(name: string, vol = 1, rate = 1) {
    if (!this.ctx || !this.master) return;
    const buffer = this.getOrCreateBuffer(name);
    if (!buffer) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const src = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    g.gain.value = vol;
    src.connect(g).connect(this.master);
    src.start();
  }

  private syncLoops() {
    if (!this.ctx || !this.master) return;
    const keys: Array<keyof AmbienceFlags> = ['rain', 'wind', 'meadow', 'crickets'];
    for (const k of keys) {
      const shouldPlay = this.canPlayAmbient() && this.want[k];
      const active = this.loops[k];
      const now = this.ctx.currentTime;
      if (shouldPlay && !active) {
        const buffer = this.getOrCreateBuffer(k);
        if (!buffer) continue;
        const src = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        src.buffer = buffer;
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
    // Strictly nature breeze/birds only — animals NEVER emit autonomous bleats/meows without user interaction!
    if (!this.canPlayAmbient() || !this.want.meadow) return;
    this.playOneShot(`bird${this.birdTurn++ % BIRDS.length}`, 0.28, 1);
    this.meadowTimer = window.setTimeout(
      () => this.tickMeadowLife(),
      11000 + Math.random() * 9000
    );
  }

  public bleat(isLamb = false) {
    if (!this.ambientEnabled && !this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayAmbient() && !this.canPlayTool()) return;
    const k = Math.random();
    const rate = isLamb ? (k < 0.5 ? 1.28 : 1.42) : k < 0.5 ? 1 : 0.84 + k * 0.2;
    this.playOneShot('baa', 0.72, rate);
  }

  public chime() {
    if (!this.ambientEnabled && !this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayAmbient() && !this.canPlayTool()) return;
    this.playOneShot('chime', 0.7);
  }

  public coin() {
    if (!this.ambientEnabled && !this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayTool() && !this.canPlayAmbient()) return;
    this.playOneShot('coins', 0.85);
  }

  public snip() {
    if (!this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayTool()) return;
    this.playOneShot('snip', 0.7, 0.92 + Math.random() * 0.16);
  }

  public sweep() {
    if (!this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayTool() || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastSweepTime < 0.18) return;
    this.lastSweepTime = now;
    this.playOneShot(Math.random() < 0.5 ? 'sweep' : 'sweep2', 0.78);
  }

  public crunch() {
    if (!this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayTool() || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastSweepTime < 0.22) return;
    this.lastSweepTime = now;
    this.playOneShot('crunch', 0.8);
  }

  public purr() {
    if (!this.ambientEnabled && !this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayAmbient() && !this.canPlayTool()) return;
    this.playOneShot('purr', 0.92, 0.95 + Math.random() * 0.1);
  }

  public meow(soft = false) {
    if (!this.ambientEnabled && !this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayAmbient() && !this.canPlayTool()) return;
    this.playOneShot('meow', soft ? 0.58 : 0.88, 0.94 + Math.random() * 0.14);
  }

  public catStartledMeow() {
    if (!this.ambientEnabled && !this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayAmbient() && !this.canPlayTool()) return;
    this.playOneShot('cat_startled', 0.92, 0.96 + Math.random() * 0.08);
  }

  public purrMeow() {
    if (!this.ambientEnabled && !this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayAmbient() && !this.canPlayTool()) return;
    if (Math.random() < 0.55) {
      this.playOneShot('meow', 0.85, 0.95 + Math.random() * 0.12);
      this.playOneShot('purr', 0.75, 0.98);
    } else {
      this.playOneShot('purr', 0.92, 0.96 + Math.random() * 0.08);
    }
  }

  public bell() {
    if (!this.ambientEnabled && !this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayAmbient() && !this.canPlayTool()) return;
    this.playOneShot('bell', 0.85);
  }

  public lapWater() {
    if (!this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayTool() || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastSweepTime < 0.2) return;
    this.lastSweepTime = now;
    this.playOneShot('lap', 0.65, 0.94 + Math.random() * 0.12);
  }

  public splash() {
    if (!this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayTool() || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastSweepTime < 0.16) return;
    this.lastSweepTime = now;
    this.playOneShot('splash', 0.75, 0.92 + Math.random() * 0.16);
  }

  public pourKibble() {
    if (!this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayTool()) return;
    this.playOneShot('kibble', 0.78, 0.95 + Math.random() * 0.1);
  }

  public dizzyWobble() {
    if (!this.ambientEnabled && !this.toolEnabled) return;
    this.ensureContext();
    if (!this.canPlayAmbient() && !this.canPlayTool()) return;
    this.playOneShot('dizzy', 0.72, 0.96 + Math.random() * 0.08);
  }
}

export const farmSound = new FarmSoundEngine();
