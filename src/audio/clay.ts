/* A small workshop for making sounds sample by sample: struck things, moving air, crackling paper.
   Everything is written into a plain array, so it can be tested without a sound card. */
export type Rng = () => number;
export type Curve = number | ((x: number) => number);

export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const at = (c: Curve, x: number) => (typeof c === 'number' ? c : c(x));
export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
/** Smooth 0..1 step between a and b. */
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Rises to 1 at `peak` (0..1), then falls to 0. */
export const hump = (x: number, peak = 0.4) => smooth(0, peak, x) * (1 - smooth(peak, 1, x));

export interface AirOptions {
  /** Loudness over the life of the sound, x = 0..1. */
  amp: Curve;
  /** Filter frequency in Hz, over x. */
  f: Curve;
  q?: number;
  kind?: 'bp' | 'lp' | 'hp';
  /** Blow the noise through a metal pipe that sounds at this pitch (Hz, over x). */
  pipe?: Curve;
  ring?: number;
}

export class Clay {
  readonly out: Float32Array<ArrayBuffer>;
  constructor(readonly sr: number, seconds: number, readonly rng: Rng) {
    this.out = new Float32Array(Math.ceil(sr * seconds));
  }
  /** Random number between lo and hi. */
  r(lo: number, hi: number) { return lo + (hi - lo) * this.rng(); }
  /** v, give or take the fraction `by`. */
  j(v: number, by = 0.06) { return v * (1 + (this.rng() * 2 - 1) * by); }

  /** A struck thing: a decaying sine that starts at zero. `to` and `slide` bend the pitch. */
  hit(t: number, f: number, tau: number, a: number, o: { attack?: number; to?: number; slide?: number } = {}) {
    const { sr, out } = this;
    const start = Math.max(0, Math.round(t * sr));
    const n = Math.min(out.length - start, Math.ceil(tau * 7.5 * sr));
    if (n <= 0) return;
    const up = Math.exp(-1 / ((o.attack ?? 0.0005) * sr));
    const down = Math.exp(-1 / (tau * sr));
    const to = o.to ?? f;
    const bend = Math.exp(-1 / ((o.slide ?? 0.03) * sr));
    let env = a, rise = 1, df = f - to, ph = 0;
    const w = (2 * Math.PI) / sr;
    for (let i = 0; i < n; i++) {
      out[start + i] += Math.sin(ph) * env * (1 - rise);
      ph += w * (to + df);
      env *= down; rise *= up; df *= bend;
    }
  }

  /** Several modes struck at once; frequencies and decays wander a little each time. */
  body(t: number, modes: [f: number, tau: number, a: number][], gain = 1, attack = 0.0005, wander = 0.04) {
    for (const [f, tau, a] of modes) this.hit(t, this.j(f, wander), this.j(tau, wander * 3), a * gain * this.r(0.75, 1), { attack });
  }

  /** Filtered noise: air, friction, cloth. */
  air(t: number, dur: number, o: AirOptions) {
    const { sr, out, rng } = this;
    const start = Math.max(0, Math.round(t * sr));
    const total = Math.ceil(dur * sr);
    const n = Math.min(out.length - start, total);
    if (n <= 0) return;
    const kind = o.kind ?? 'bp';
    const k = 1 / (o.q ?? 0.9);
    let ic1 = 0, ic2 = 0, g = 0, a1 = 0, a2 = 0, a3 = 0, amp = at(o.amp, 0), step = 0;
    const lineLen = 4096;
    const line = o.pipe === undefined ? null : new Float32Array(lineLen);
    const ring = o.ring ?? 0.8;
    let delay = 0, dStep = 0, damp = 0;
    if (line) delay = sr / at(o.pipe!, 0);
    for (let i = 0; i < n; i++) {
      if (i % 32 === 0) {
        const x = i / total;
        g = Math.tan(Math.PI * Math.min(0.45, at(o.f, x) / sr));
        a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
        step = (at(o.amp, Math.min(1, x + 32 / total)) - amp) / 32;
        if (line) dStep = (sr / at(o.pipe!, Math.min(1, x + 32 / total)) - delay) / 32;
      }
      const v0 = rng() * 2 - 1;
      const v3 = v0 - ic2;
      const v1 = a1 * ic1 + a2 * v3;
      const v2 = ic2 + a2 * ic1 + a3 * v3;
      ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
      let y = kind === 'bp' ? v1 * k : kind === 'lp' ? v2 : v0 - k * v1 - v2;
      if (line) {
        const pos = i - Math.min(delay, lineLen - 2) + lineLen * 2;
        const i0 = Math.floor(pos), fr = pos - i0;
        const back = line[i0 % lineLen] * (1 - fr) + line[(i0 + 1) % lineLen] * fr;
        damp += (back - damp) * 0.42;
        y = y * 0.5 + damp * ring;
        line[i % lineLen] = y;
        delay += dStep;
      }
      out[start + i] += y * amp;
      amp += step;
    }
  }

  /** Paper, embers, wax: a shower of tiny damped clicks. Few are loud, most are nearly nothing. */
  crackle(t: number, dur: number, o: { rate: Curve; amp: Curve; lo: number; hi: number; tau?: [number, number]; rough?: number }) {
    const [t0, t1] = o.tau ?? [0.00015, 0.0009];
    let x = 0;
    while (true) {
      const rate = Math.max(1, at(o.rate, x));
      x += -Math.log(1 - this.rng() * 0.9999) / rate / dur;
      if (x >= 1) return;
      const size = Math.pow(this.rng(), o.rough ?? 3);
      const f = o.lo * Math.pow(o.hi / o.lo, this.rng());
      this.hit(t + x * dur, f, this.r(t0, t1), (0.12 + size) * at(o.amp, x) * (this.rng() < 0.5 ? -1 : 1), { attack: 0.00008 });
    }
  }

  /** Gentle low-pass over the whole sound, 6 dB per octave each time. */
  soften(f: number, times = 1) {
    const c = 1 - Math.exp((-2 * Math.PI * f) / this.sr);
    for (let k = 0; k < times; k++) {
      let y = 0;
      for (let i = 0; i < this.out.length; i++) { y += (this.out[i] - y) * c; this.out[i] = y; }
    }
  }
  thin(f: number) {
    const c = 1 - Math.exp((-2 * Math.PI * f) / this.sr);
    let y = 0;
    for (let i = 0; i < this.out.length; i++) { y += (this.out[i] - y) * c; this.out[i] -= y; }
  }
  /** Tape-like rounding of peaks. */
  round(drive: number) {
    for (let i = 0; i < this.out.length; i++) this.out[i] = Math.tanh(this.out[i] * drive) / drive;
  }

  /** Loudest 200 ms, as RMS, the way an ear at a laptop hears it: the deep bass hardly counts. */
  loudest() {
    const { out, sr } = this;
    const w = Math.round(sr * 0.2), c = 1 - Math.exp((-2 * Math.PI * 170) / sr), sq = new Float32Array(out.length);
    let sum = 0, best = 0, a = 0, b = 0;
    for (let i = 0; i < out.length; i++) {
      a += (out[i] - a) * c; const h = out[i] - a;
      b += (h - b) * c; const v = h - b;
      sum += sq[i] = v * v;
      if (i >= w) sum -= sq[i - w];
      if (sum > best) best = sum;
    }
    return Math.sqrt(best / w);
  }

  /** Sets the loudness (dB of the loudest 200 ms), rounds off peaks above `ceiling`, and closes both ends at zero. */
  finish(db: number, ceiling: number) {
    this.thin(18);
    const gain = Math.pow(10, db / 20) / Math.max(1e-6, this.loudest());
    const { out, sr } = this;
    const knee = ceiling * 0.6;
    const fin = Math.min(out.length >> 1, Math.round(sr * 0.0004));
    const fout = Math.min(out.length >> 1, Math.round(sr * 0.03));
    for (let i = 0; i < out.length; i++) {
      let v = out[i] * gain;
      const m = Math.abs(v);
      if (m > knee) v = Math.sign(v) * (knee + (ceiling - knee) * Math.tanh((m - knee) / (ceiling - knee)));
      if (i < fin) v *= i / fin;
      const left = out.length - 1 - i;
      if (left < fout) v *= 0.5 - 0.5 * Math.cos((Math.PI * left) / fout);
      out[i] = v;
    }
  }
}
