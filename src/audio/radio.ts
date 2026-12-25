/* The waltz, played by reeds, through a small speaker, in another room. */
import { seeded, type Rng } from './clay';
import { arrange, type Played } from './waltz';
import { impulse, loopNoise, type Scene } from './rooms';

const hz = (note: number) => 440 * Math.pow(2, (note - 69) / 12);

/** A free reed: strong low harmonics, a nasal bump, a long bright tail that the speaker will eat. */
function reed(ctx: BaseAudioContext, nose: number, slope: number, count: number, rng: Rng) {
  const re = new Float32Array(count + 1), im = new Float32Array(count + 1);
  for (let h = 1; h <= count; h++) {
    const a = Math.pow(h, -slope) * (1 + 0.9 * Math.exp(-(((h - nose) / 1.6) ** 2)));
    const p = rng() * 0.9;
    re[h] = a * Math.sin(p); im[h] = a * Math.cos(p);
  }
  return ctx.createPeriodicWave(re, im);
}

/** Another room. */
const LEVEL = 0.21;

export function radioScene(ctx: BaseAudioContext, out: AudioNode, rng: Rng, from: number): Scene {
  const t0 = from + 0.05;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, from);
  gain.gain.setTargetAtTime(LEVEL, t0, 0.35);
  gain.connect(out);

  /* the speaker */
  const box = ctx.createGain();
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 230; hp.Q.value = 0.8;
  const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 880; mid.Q.value = 0.9; mid.gain.value = 4;
  const drive = ctx.createWaveShaper();
  const curve = new Float32Array(513);
  for (let i = 0; i < curve.length; i++) { const x = (i / 256 - 1) * 1.5; curve[i] = Math.tanh(x + 0.08 * x * x) / 1.5; }
  drive.curve = curve;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2300; lp.Q.value = 0.6;
  /* the wall */
  const wall = ctx.createBiquadFilter(); wall.type = 'lowpass'; wall.frequency.value = 1500; wall.Q.value = 0.4;
  const dry = ctx.createGain(); dry.gain.value = 0.55;
  const hall = ctx.createConvolver(); hall.normalize = false; hall.buffer = impulse(ctx, 1.1, 0.24, 1500, rng);
  const wet = ctx.createGain(); wet.gain.value = 0.5;
  box.connect(hp).connect(mid).connect(drive).connect(lp).connect(wall);
  wall.connect(dry).connect(gain);
  wall.connect(hall).connect(wet).connect(gain);

  const bellows = ctx.createGain();
  bellows.gain.setValueAtTime(0.7, from);
  const tape = ctx.createDelay(0.02); tape.delayTime.value = 0.006;
  bellows.connect(tape).connect(box);
  box.gain.value = 0.7;

  /* the station: a little hiss, and a tape that does not run quite evenly */
  const hiss = ctx.createBufferSource(); hiss.buffer = loopNoise(ctx, 5.3, 1, 1600, rng); hiss.loop = true;
  const hissGain = ctx.createGain(); hissGain.gain.value = 0.02;
  hiss.connect(hissGain).connect(box); hiss.start(t0);
  const wow = ctx.createOscillator(); wow.frequency.value = 0.31;
  const wowDepth = ctx.createGain(); wowDepth.gain.value = 0.0015; // about five cents up and down
  wow.connect(wowDepth).connect(tape.delayTime); wow.start(t0);

  const right = reed(ctx, 3.4, 1.05, 14, rng), left = reed(ctx, 5, 0.95, 18, rng);
  // Every button of an old instrument is wrong in its own way, always the same way.
  const tuning = seeded(Math.floor(rng() * 1e9));
  const wrong = Array.from({ length: 128 }, () => (tuning() * 2 - 1) * 7);

  const live = new Set<OscillatorNode>();
  function voice(n: Played, at: number) {
    const end = at + n.dur;
    const g = ctx.createGain();
    const soft = n.part === 'tune' || n.part === 'second';
    const level = n.vel * { tune: 0.2, second: 0.13, chord: 0.05, bass: 0.17 }[n.part];
    const rise = n.part === 'bass' ? 0.016 : soft ? 0.024 : 0.012;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + Math.min(rise, n.dur * 0.4));
    if (soft && n.dur > 0.5) g.gain.linearRampToValueAtTime(level * 0.86, end);
    else g.gain.setValueAtTime(level, end);
    g.gain.setTargetAtTime(0, end, 0.018);
    g.connect(bellows);
    // Two or three reeds that nearly agree: that is where the shimmer comes from.
    const reeds: [oct: number, cents: number, a: number][] =
      n.part === 'tune' ? [[0, 0, 1], [0, 13, 0.75], [-12, -4, 0.34]]
      : n.part === 'second' ? [[0, 2, 1], [0, 12, 0.5]]
      : n.part === 'bass' ? [[0, 0, 1], [12, -6, 0.8]] : [[0, 5, 1]];
    reeds.forEach(([oct, cents, a], i) => {
      const o = ctx.createOscillator();
      o.setPeriodicWave(soft ? right : left);
      o.frequency.value = hz(n.note + oct);
      const tune = cents + wrong[n.note] * (i ? 1.25 : 1);
      // A reed starts a little flat and finds its note.
      o.detune.setValueAtTime(tune - 14, at);
      o.detune.linearRampToValueAtTime(tune, at + 0.05);
      const ag = ctx.createGain(); ag.gain.value = a;
      o.connect(ag).connect(g);
      o.start(at); o.stop(end + 0.14);
      live.add(o);
      o.onended = () => { live.delete(o); o.disconnect(); ag.disconnect(); if (i === reeds.length - 1) g.disconnect(); };
    });
  }

  let verse = 0, start = t0 + 0.4, queue = [] as Played[], origin = start, loaded = false;
  return {
    schedule(until) {
      while (true) {
        if (!loaded) {
          if (start > until) return;
          const v = arrange(rng, verse++);
          origin = start; queue = v.notes; loaded = true;
          for (const b of v.bellows) bellows.gain.linearRampToValueAtTime(b.v, origin + b.t);
          // Sometimes he goes straight on. Sometimes he has to think about whether to.
          start = origin + v.length + (rng() < 0.3 ? 1.5 + rng() * 2.5 : 0.05);
        }
        while (queue.length && origin + queue[0].t <= until) {
          const n = queue.shift()!;
          const at = origin + n.t;
          if (at > ctx.currentTime - 0.15) voice(n, Math.max(at, ctx.currentTime));
        }
        if (queue.length) return;
        loaded = false;
      }
    },
    stop(at) {
      gain.gain.cancelScheduledValues(at);
      gain.gain.setTargetAtTime(0, at, 0.09);
      const end = at + 0.8;
      for (const o of live) { try { o.stop(end); } catch { /* already over */ } }
      hiss.stop(end); wow.stop(end);
      return end + 0.1;
    },
    dispose() { gain.disconnect(); wowDepth.disconnect(); },
  };
}
