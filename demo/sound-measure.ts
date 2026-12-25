/* Measures every sound without ears: run `node demo/sound-measure.mjs`. */
import { buildDesk } from '../src/audio/desk';
import { RECIPES } from '../src/audio/effects';
import { seeded } from '../src/audio/clay';
import type { SoundName } from '../src/audio/contract';
import { SCORE, CHORDS, melody, arrange } from '../src/audio/waltz';

const SR = 48000;
const dB = (x: number) => 20 * Math.log10(Math.max(1e-9, x));

/** K-weighting of ITU-R BS.1770, at 48 kHz. */
function kWeight(x: Float32Array) {
  const run = (d: Float32Array, b: number[], a: number[]) => {
    const y = new Float32Array(d.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < d.length; i++) { const v = b[0] * d[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = d[i]; y2 = y1; y1 = v; y[i] = v; }
    return y;
  };
  return run(run(x, [1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, 0.73248077421585]), [1, -2, 1], [-1.99004745483398, 0.99007225036621]);
}
/** What is left on a laptop: nothing much below 250 Hz. */
function laptop(x: Float32Array) { const c = 1 - Math.exp((-2 * Math.PI * 250) / SR), y = Float32Array.from(x); for (let k = 0; k < 2; k++) { let a = 0; for (let i = 0; i < y.length; i++) { a += (y[i] - a) * c; y[i] -= a; } } return y; }
function windows(chs: Float32Array[], sec: number, hop: number) {
  const w = Math.round(sec * SR), h = Math.round(hop * SR), out: number[] = [], n = chs[0].length;
  for (let s = 0; s + w <= n || s === 0; s += h) { let e = 0; for (const c of chs) for (let i = s; i < Math.min(n, s + w); i++) e += c[i] ** 2; out.push(e / w); }
  return out;
}
const lufs = (e: number) => -0.691 + 10 * Math.log10(Math.max(1e-12, e));

function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= n; l <<= 1) { const a = (-2 * Math.PI) / l; for (let i = 0; i < n; i += l) for (let k = 0; k < l / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + l / 2; const tr = re[q] * c - im[q] * s, ti = re[q] * s + im[q] * c; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; } }
}
function stft(x: Float32Array, size: number, hop: number) {
  const cols: Float64Array[] = [];
  for (let s = 0; s + size <= x.length; s += hop) { const re = new Float64Array(size), im = new Float64Array(size); for (let i = 0; i < size; i++) re[i] = x[s + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size)); fft(re, im); const m = new Float64Array(size / 2); for (let i = 0; i < m.length; i++) m[i] = re[i] ** 2 + im[i] ** 2; cols.push(m); }
  return cols;
}
function spectrum(x: Float32Array) {
  const cols = stft(x, 2048, 512); let num = 0, den = 0, hi = 0, low = 0;
  for (const c of cols) c.forEach((p, i) => { const f = (i * SR) / 2048; num += p * f; den += p; if (f > 4000) hi += p; if (f < 150) low += p; });
  return { centre: num / den, above4k: (100 * hi) / den, below150: (100 * low) / den };
}
function likeness(a: Float32Array, b: Float32Array) {
  let best = 0;
  for (let lag = -240; lag <= 240; lag += 1) { let s = 0, ea = 0, eb = 0; for (let i = 240; i < Math.min(a.length, b.length) - 240; i += 2) { s += a[i] * b[i + lag]; ea += a[i] ** 2; eb += b[i + lag] ** 2; } best = Math.max(best, Math.abs(s) / Math.sqrt(ea * eb + 1e-20)); }
  return best;
}

async function fx(name: SoundName, seed: number) {
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * (RECIPES[name].len + 1.7)), SR);
  const d = buildDesk(ctx, seeded(seed));
  const t0 = performance.now(); const buf = d.make(name); const ms = performance.now() - t0;
  d.play(name, buf, 1); // the compressor needs a moment of silence first, as in the game
  const out = await ctx.startRendering();
  return { raw: buf.getChannelData(0), l: out.getChannelData(0).slice(SR), r: out.getChannelData(1).slice(SR), ms };
}

const api = {
  names: Object.keys(RECIPES) as SoundName[],
  async measure(name: SoundName) {
    const takes = []; for (let s = 1; s <= 5; s++) takes.push(await fx(name, s * 7919));
    const a = takes[0], raw = a.raw;
    const peak = Math.max(...takes.map((t) => { let m = 0; for (const v of t.l) m = Math.max(m, Math.abs(v)); for (const v of t.r) m = Math.max(m, Math.abs(v)); return m; }));
    const loud = takes.map((t) => { const k = [kWeight(t.l), kWeight(t.r)]; return lufs(Math.max(...windows(k, 0.4, 0.05))); });
    let rawPeak = 0; for (const v of raw) rawPeak = Math.max(rawPeak, Math.abs(v));
    let onset = 0; for (let i = 1; i < 8; i++) onset = Math.max(onset, Math.abs(raw[i] - raw[i - 1])); // step in the first samples
    let end = 0; for (let i = raw.length - 48; i < raw.length; i++) end = Math.max(end, Math.abs(raw[i]));
    let last = raw.length - 1; while (last > 0 && Math.abs(raw[last]) < rawPeak * 0.01) last--;
    let same = 0; for (let i = 1; i < takes.length; i++) same = Math.max(same, likeness(raw, takes[i].raw));
    const s = spectrum(raw), mean = loud.reduce((p, q) => p + q) / loud.length;
    return { name, peak: +dB(peak).toFixed(1), lufs: +mean.toFixed(1), laptop: +lufs(Math.max(...windows([kWeight(laptop(a.l)), kWeight(laptop(a.r))], 0.4, 0.05))).toFixed(1), spread: +(Math.max(...loud) - Math.min(...loud)).toFixed(1), heard: +(last / SR).toFixed(2), first: raw[0], step: +dB(onset / rawPeak).toFixed(0), end: +dB(end / rawPeak).toFixed(0), centre: Math.round(s.centre), hi: +s.above4k.toFixed(1), low: +s.below150.toFixed(1), same: +same.toFixed(2), ms: +Math.max(...takes.map((t) => t.ms)).toFixed(1) };
  },
  async picture(name: SoundName, takes = 1, top = 6000) { const xs = []; for (let s = 1; s <= takes; s++) xs.push((await fx(name, s * 101)).l); return draw(xs, top); },
  /** The whole arrival, as the game plays it. */
  async arrival() {
    const ctx = new OfflineAudioContext(2, SR * 4, SR), d = buildDesk(ctx, seeded(5));
    d.play('tubeWhoosh', d.make('tubeWhoosh'), 1); d.play('tubeThump', d.make('tubeThump'), 2.4);
    const o = (await ctx.startRendering()).getChannelData(0).slice(SR); let m = 0; for (const v of o) m = Math.max(m, Math.abs(v));
    return { peak: dB(m), url: draw([o], 4000) };
  },
  async place(which: 'office' | 'radio', seconds: number, offAt?: number, top = 4000) {
    const ctx = new OfflineAudioContext(2, SR * seconds, SR), d = buildDesk(ctx, seeded(42));
    const s = d[which](0), t0 = performance.now(); s.schedule(2.5); const made = performance.now() - t0;
    let diary = 0, worst = 0;
    for (let t = 0.5; t < seconds; t += 0.5) void ctx.suspend(t).then(() => { const a = performance.now(); if (!offAt || t < offAt) s.schedule(t + 2.5); else if (t === offAt) s.stop(t); const b = performance.now() - a; diary += b; worst = Math.max(worst, b); void ctx.resume(); });
    const out = await ctx.startRendering(), ms = performance.now() - t0;
    const l = out.getChannelData(0), r = out.getChannelData(1), k = [kWeight(l), kWeight(r)];
    let peak = 0, jump = 0, dc = 0; for (let i = 1; i < l.length; i++) { peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i])); jump = Math.max(jump, Math.abs(l[i] - l[i - 1])); dc += l[i]; }
    const w = windows(k, 3, 1).map(lufs).slice(3), m = windows([l], 0.05, 0.05);
    let tail = 0; if (offAt) for (let i = Math.round((offAt + 2.2) * SR); i < l.length; i++) tail = Math.max(tail, Math.abs(l[i]));
    return { ms: Math.round(ms), made: Math.round(made), diary: Math.round(diary), worst: Math.round(worst), peak: +dB(peak).toFixed(1), jump: +dB(jump).toFixed(1), dc: dc / l.length, lufs: +lufs(windows(k, seconds, seconds)[0]).toFixed(1), min3s: +Math.min(...w).toFixed(1), max3s: +Math.max(...w).toFixed(1), spec: spectrum(l), tail: dB(tail), quietest: dB(Math.sqrt(Math.min(...m.slice(40)))), url: draw([l], top, 1500) };
  },
  harmony() {
    const PC = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'], line = melody(), rows: string[] = [];
    line.forEach((n, i) => {
      const ch = SCORE[n.bar][0], pcs = new Set([...CHORDS[ch].notes, CHORDS[ch].bass[0], CHORDS[ch].bass[1]].map((x) => x % 12));
      const inside = pcs.has(n.note % 12), next = line[i + 1], prev = line[i - 1];
      const stepOut = next && Math.abs(next.note - n.note) <= 2, stepIn = prev && Math.abs(n.note - prev.note) <= 2;
      if (!inside) rows.push(`bar ${n.bar + 1} beat ${n.beat + 1} ${PC[n.note % 12]} over ${ch}, ${n.beats} beats: ${n.beat === 0 ? 'appoggiatura' : stepIn ? 'passing/neighbour' : 'leapt to'}, ${stepOut ? 'resolves by step' : 'LEAPS AWAY'}`);
    });
    const verses = [0, 1, 2, 3, 4].map((v) => { const a = arrange(seeded(9), v); return { notes: a.notes.length, length: +a.length.toFixed(1), overlap: Math.max(...a.notes.map((n) => a.notes.filter((m) => m.t <= n.t && m.t + m.dur > n.t).length)) }; });
    return { total: line.length, range: [Math.min(...line.map((n) => n.note)), Math.max(...line.map((n) => n.note))], rows, verses };
  },
};
export type Api = typeof api;
(window as unknown as { api: Api }).api = api;

function draw(xs: Float32Array[], top: number, W = 1200) {
  const H = 300, WH = 110, cv = document.createElement('canvas'); cv.width = W; cv.height = (H + WH + 12) * xs.length;
  const g = cv.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, W, cv.height);
  xs.forEach((x, k) => {
    const y0 = k * (H + WH + 12), size = 2048, cols = stft(x, size, Math.max(64, Math.floor((x.length - size) / W))), img = g.createImageData(W, H);
    for (let px = 0; px < W; px++) { const c = cols[Math.min(cols.length - 1, px)]; for (let py = 0; py < H; py++) {
      const f = 40 * Math.pow(top / 40, 1 - py / H), v = Math.max(0, Math.min(1, (10 * Math.log10(c[Math.min(size / 2 - 1, Math.round((f * size) / SR))] + 1e-12) + 55) / 85)), q = (py * W + px) * 4;
      img.data[q] = 255 * Math.min(1, v * 1.8); img.data[q + 1] = 255 * Math.max(0, v * 1.8 - 0.6); img.data[q + 2] = 255 * Math.max(0, 0.35 * Math.sin(v * 3.1) + (v > 0.85 ? (v - 0.85) * 5 : 0)); img.data[q + 3] = 255;
    } }
    g.putImageData(img, 0, y0); g.fillStyle = '#8ff'; g.font = '12px sans-serif';
    for (const f of [100, 200, 500, 1000, 2000, 4000]) if (f < top) g.fillText(`${f}`, 2, y0 + H * (1 - Math.log(f / 40) / Math.log(top / 40)));
    let m = 0; for (const v of x) m = Math.max(m, Math.abs(v));
    g.fillText(`peak ${dB(m).toFixed(1)} dB`, W - 100, y0 + 14);
    for (let s = 0; s < x.length / SR; s += x.length / SR > 20 ? 10 : 0.2) g.fillText(`${s.toFixed(1)}`, (s * SR * W) / x.length, y0 + H + 12);
    g.fillStyle = '#fd8';
    for (let px = 0; px < W; px++) { let lo = 0, hi = 0; for (let i = Math.floor((px * x.length) / W); i < ((px + 1) * x.length) / W; i++) { lo = Math.min(lo, x[i]); hi = Math.max(hi, x[i]); } g.fillRect(px, y0 + H + 14 + (WH - 14) * (0.5 - (0.5 * hi) / m), 1, Math.max(1, ((WH - 14) * (hi - lo)) / (2 * m))); }
  });
  return cv.toDataURL('image/png');
}
