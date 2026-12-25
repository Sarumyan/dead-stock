/* Places: the office on a rainy evening, and the echo of rooms. */
import { Clay, hump, smooth, type Rng } from './clay';

export interface Scene {
  /** Puts everything that happens before `until` (context time) in the diary. */
  schedule(until: number): void;
  /** Fades out; returns the time when it is silent. */
  stop(at: number): number;
  dispose(): void;
}

export function toBuffer(ctx: BaseAudioContext, channels: Float32Array<ArrayBuffer>[], sr = ctx.sampleRate) {
  const b = ctx.createBuffer(channels.length, channels[0].length, sr);
  channels.forEach((c, i) => b.copyToChannel(c, i));
  return b;
}

/** The answer of a room: decaying noise that gets duller, two ears, constant energy. */
export function impulse(ctx: BaseAudioContext, seconds: number, tau: number, bright: number, rng: Rng) {
  const sr = ctx.sampleRate, n = Math.round(seconds * sr), pre = Math.round(0.004 * sr);
  const ears = [0, 1].map(() => {
    const d = new Float32Array(n);
    let y = 0, z = 0, e = 0;
    for (let i = pre; i < n; i++) {
      const t = (i - pre) / sr;
      const c = 1 - Math.exp((-2 * Math.PI * bright * (0.35 + 0.65 * Math.exp(-t / tau))) / sr);
      y += (rng() * 2 - 1 - y) * c; z += (y - z) * c;
      d[i] = z * Math.exp(-t / tau) * (1 - Math.exp(-t / 0.002)) * (1 - smooth(0.8, 1, i / n));
      e += d[i] ** 2;
    }
    const g = 1 / Math.sqrt(e);
    for (let i = 0; i < n; i++) d[i] *= g;
    return d;
  });
  return toBuffer(ctx, ears);
}

/** Noise whose end flows into its beginning: the filter has already been round once. RMS is 1/4. */
export function loopNoise(ctx: BaseAudioContext, seconds: number, channels: number, lowpass: number, rng: Rng, highpass = 0) {
  const sr = ctx.sampleRate, n = Math.round(seconds * sr);
  const a = 1 - Math.exp((-2 * Math.PI * lowpass) / sr), b = 1 - Math.exp((-2 * Math.PI * highpass) / sr);
  const make = () => {
    const src = new Float32Array(n), d = new Float32Array(n);
    for (let i = 0; i < n; i++) src[i] = rng() * 2 - 1;
    let y = 0, z = 0, h = 0, e = 0;
    for (let i = n - Math.min(n, sr >> 1); i < 2 * n; i++) {
      const k = i % n;
      y += (src[k] - y) * a; z += (y - z) * a; h += (z - h) * b;
      if (i >= n) { d[k] = z - h; e += d[k] ** 2; }
    }
    const g = 0.25 / Math.sqrt(e / n);
    for (let i = 0; i < n; i++) d[i] *= g;
    return d;
  };
  return toBuffer(ctx, Array.from({ length: channels }, make));
}

/** Many small drops on glass, wrapped round the end so that the loop has no seam. */
function drops(ctx: BaseAudioContext, seconds: number, perSecond: number, rng: Rng) {
  const sr = ctx.sampleRate, n = Math.round(seconds * sr);
  const ears = [new Float32Array(n), new Float32Array(n)];
  for (let k = 0; k < seconds * perSecond; k++) {
    const at = Math.floor(rng() * n), pan = rng(), size = 0.07 + 0.8 * rng() ** 5;
    const f = 650 * Math.pow(4.2, rng()) * (1 - 0.3 * size), tau = (0.0012 + 0.0032 * rng()) * sr;
    const w = (2 * Math.PI * f) / sr, l = Math.cos((pan * Math.PI) / 2) * size, r = Math.sin((pan * Math.PI) / 2) * size;
    const down = Math.exp(-1 / tau), up = Math.exp(-1 / (0.0006 * sr));
    let env = 1, rise = 1;
    for (let i = 0, m = Math.ceil(tau * 7); i < m; i++) {
      const v = Math.sin(w * i) * env * (1 - rise);
      env *= down; rise *= up;
      const p = (at + i) % n;
      ears[0][p] += v * l; ears[1][p] += v * r;
    }
  }
  return toBuffer(ctx, ears);
}

/** Heating that remembers something. */
function pipeKnock(sr: number, rng: Rng) {
  const c = new Clay(sr, 2.6, rng);
  const p = c.r(0.8, 1.2);
  let t = 0.02, gap = c.r(0.16, 0.34);
  const n = 2 + Math.floor(c.r(0, 4));
  for (let i = 0; i < n; i++) {
    c.body(t, [[186 * p, 0.11, 1], [297 * p, 0.075, 0.55], [523 * p, 0.045, 0.3], [811 * p, 0.022, 0.1]], c.r(0.45, 1) * (1 - i * 0.1), 0.0025, 0.008);
    t += gap * c.r(0.8, 1.25); gap *= c.r(0.95, 1.25);
    if (t > 1.9) break;
  }
  c.soften(900);
  c.finish(-43, 0.06);
  return c.out;
}

/** The last tram but two: wheels, a joint in the rails, now and then its bell, two streets away. */
function tram(sr: number, rng: Rng) {
  const len = 13 + rng() * 5;
  const c = new Clay(sr, len, rng);
  const peak = c.r(0.4, 0.6), near = (x: number) => hump(x, peak) ** 1.5;
  c.air(0, len, { amp: near, f: (x) => 95 + 90 * near(x), q: 0.8, kind: 'lp' });
  c.air(0, len, { amp: (x) => near(x) * 0.16, f: (x) => 330 + 160 * near(x), q: 2.2 });
  for (let t = 1.5; t < len - 1.5; t += c.r(1.05, 1.2)) for (const d of [0, 0.17]) c.body(t + d, [[74, 0.06, 0.3], [148, 0.035, 0.15]], near(t / len), 0.006);
  if (rng() < 0.45) for (const d of [0, 0.42]) {
    const t = len * peak * 0.7 + d;
    c.hit(t, 712, 0.4, 0.022, { attack: 0.004 }); c.hit(t, 1187, 0.2, 0.008, { attack: 0.004 });
  }
  c.finish(-49, 0.06);
  return c.out;
}

/** The whole evening, against everything else. */
const LEVEL = 0.42;
/** Far-away things have no treble, so they are made at a low sample rate, which is quick. */
const DULL = 8000;

/** One heavier drop from the frame above the window. */
function drip(sr: number, rng: Rng) {
  const c = new Clay(sr, 0.14, rng);
  c.hit(0.002, c.r(420, 760), 0.012, 1, { to: c.r(700, 1150), slide: 0.02, attack: 0.0015 });
  c.air(0, 0.02, { amp: (x) => (1 - x) ** 2 * 0.3, f: 1500, q: 0.8 });
  c.soften(2200);
  c.finish(-47 + rng() * 6, 0.05);
  return c.out;
}

/** The parts that go round and round. Made once, kept; the lengths never line up. */
export function officeLoops(ctx: BaseAudioContext, rng: Rng) {
  const once = (make: () => AudioBuffer) => { let b: AudioBuffer | undefined; return () => (b ??= make()); };
  return {
    rain: once(() => loopNoise(ctx, 11.3, 2, 2600, rng, 260)),
    pane: once(() => drops(ctx, 17.9, 60, rng)),
    wind: once(() => loopNoise(ctx, 7.7, 1, 700, rng)),
    /* The monitor: mains hum and its harmonics. One second holds a whole number of cycles. */
    hum: once(() => {
      const hum = new Float32Array(ctx.sampleRate);
      for (const [f, a] of [[50, 0.3], [100, 1], [150, 0.16], [200, 0.34], [300, 0.16], [400, 0.06]]) {
        const p = rng() * 6.28;
        for (let i = 0; i < hum.length; i++) hum[i] += a * Math.sin((2 * Math.PI * f * i) / ctx.sampleRate + p);
      }
      return toBuffer(ctx, [hum]);
    }),
  };
}

export function officeScene(ctx: BaseAudioContext, out: AudioNode, room: AudioNode, rng: Rng, from: number, loops: ReturnType<typeof officeLoops>): Scene {
  const r = (lo: number, hi: number) => lo + (hi - lo) * rng();
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, from);
  gain.gain.setTargetAtTime(LEVEL, from + 0.03, 0.9);
  gain.connect(out);
  const far = ctx.createGain(); far.gain.value = 0.6;
  gain.connect(far).connect(room);

  const turning: AudioBufferSourceNode[] = [];
  const loop = (buffer: AudioBuffer, level: number, to: AudioNode) => {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buffer; s.loop = true; g.gain.value = level;
    s.connect(g).connect(to);
    s.start(from, rng() * buffer.duration);
    turning.push(s);
    return { s, g };
  };

  /* rain: a wash behind the glass, and the glass itself */
  const wash = ctx.createBiquadFilter(); wash.type = 'lowpass'; wash.frequency.value = 1500; wash.Q.value = 0.3;
  wash.connect(gain);
  const rain = loop(loops.rain(), 0.03, wash);
  const pane = loop(loops.pane(), 0.1, gain);
  /* wind in the frame */
  const frame = ctx.createBiquadFilter(); frame.type = 'bandpass'; frame.frequency.value = 260; frame.Q.value = 1.6;
  frame.connect(gain);
  const wind = loop(loops.wind(), 0.012, frame);
  loop(loops.hum(), 0.0035, gain);

  const events = new Set<AudioBufferSourceNode>();
  const happen = (data: Float32Array<ArrayBuffer>, sr: number, at: number, pan: number, echo: number) => {
    const s = ctx.createBufferSource(); s.buffer = toBuffer(ctx, [data], sr);
    const p = ctx.createStereoPanner(); p.pan.value = pan;
    const e = ctx.createGain(); e.gain.value = echo;
    s.connect(p).connect(gain); p.connect(e).connect(room);
    s.start(at); events.add(s);
    s.onended = () => { events.delete(s); s.disconnect(); p.disconnect(); e.disconnect(); };
  };

  let gust = from + 2, nextDrip = from + r(4, 9), nextFar = from + r(22, 45), knock = rng() < 0.6;
  return {
    schedule(until) {
      while (gust < until) {
        // Wind and rain move together, never by the same amount.
        const s = rng() ** 1.7, tau = r(1.2, 3.2);
        rain.g.gain.setTargetAtTime(0.022 + 0.03 * s, gust, tau);
        wash.frequency.setTargetAtTime(1150 + 1500 * s, gust, tau);
        pane.g.gain.setTargetAtTime(0.075 + 0.1 * s * r(0.6, 1.1), gust + r(0, 0.8), tau);
        pane.s.playbackRate.setTargetAtTime(r(0.93, 1.05), gust, 2);
        wind.g.gain.setTargetAtTime(0.006 + 0.042 * s ** 1.5, gust + r(0, 1), tau * 1.2);
        frame.frequency.setTargetAtTime(210 + 230 * s, gust, tau * 1.3);
        gust += r(4, 11);
      }
      while (nextDrip < until) {
        happen(drip(ctx.sampleRate, rng), ctx.sampleRate, nextDrip, r(-0.7, -0.2), 0.3);
        nextDrip += rng() < 0.3 ? r(0.5, 1.4) : r(3, 14);
      }
      while (nextFar < until) {
        happen(knock ? pipeKnock(DULL, rng) : tram(DULL, rng), DULL, nextFar, knock ? r(0.2, 0.7) : r(-0.6, -0.1), knock ? 0.6 : 0.2);
        knock = rng() < 0.6;
        nextFar += r(48, 130);
      }
    },
    stop(at) {
      gain.gain.cancelScheduledValues(at);
      gain.gain.setTargetAtTime(0, at, 0.22);
      const end = at + 1.8;
      for (const s of [...turning, ...events]) s.stop(end);
      return end + 0.1;
    },
    dispose() { gain.disconnect(); far.disconnect(); },
  };
}
