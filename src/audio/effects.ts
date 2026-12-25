import type { SoundName } from './contract';
import { Clay, clamp, hump, smooth, type Rng } from './clay';

/** The capsule lands this long after 'tubeWhoosh' begins: play 'tubeThump' then. */
export const TUBE_ARRIVES_MS = 1400;

interface Recipe {
  /** Seconds. */
  len: number;
  /** Loudness of the loudest 200 ms without the deep bass, dB. */
  db: number;
  ceiling?: number;
  /** How much of the room answers, 0..1. */
  room: number;
  make(c: Clay): void;
}

/* ---- things in the office, used by more than one sound ---- */

/** The top of the desk under linoleum. */
function desk(c: Clay, t: number, gain: number, weight = 1) {
  c.body(t, [[92 / weight, 0.026, 1], [176, 0.021, 0.6], [298, 0.015, 0.32], [520, 0.011, 0.16]], gain, 0.0012);
}

/** A sheet being handled: friction plus a shower of small creases. */
function rustle(c: Clay, t: number, dur: number, gain: number, bright = 1) {
  const peak = c.r(0.25, 0.65);
  const wob = c.r(7, 13), ph = c.r(0, 6.3), dip = c.r(0.25, 0.6);
  const shape = (x: number) => hump(x, peak) * (1 - dip * (0.5 + 0.5 * Math.sin(wob * x + ph)));
  const f = c.r(1500, 2600) * bright, drift = c.r(-0.35, 0.45);
  c.air(t, dur, { amp: (x) => shape(x) * 0.3 * gain, f: (x) => f * (1 + drift * x), q: 0.7 });
  c.crackle(t, dur, { rate: (x) => 90 + 900 * shape(x), amp: (x) => shape(x) * 1.5 * gain, lo: 700, hi: 4600 * bright, tau: [0.0002, 0.0012] });
  c.crackle(t, dur, { rate: 26, amp: (x) => shape(x) * 1.6 * gain, lo: 260, hi: 900, tau: [0.001, 0.004], rough: 2 });
}

/** One key of the old keyboard. */
function key(c: Clay, t: number, gain: number, heavy = 1) {
  const pitch = c.r(0.86, 1.16) / heavy;
  c.air(t, 0.012, { amp: (x) => (1 - x) ** 2 * 0.8 * gain, f: 1500 * pitch, q: 1.1 });
  const land = t + c.r(0.004, 0.009);
  c.body(land, [[225 * pitch, 0.014, 0.6], [470 * pitch, 0.011, 0.75], [1020 * pitch, 0.007, 0.7], [1900 * pitch, 0.004, 0.5]], gain, 0.0007);
  const up = land + c.r(0.055, 0.1);
  c.body(up, [[330 * pitch, 0.008, 0.26], [1240 * pitch, 0.004, 0.16]], gain, 0.0006);
  c.air(up, 0.008, { amp: (x) => (1 - x) * 0.16 * gain, f: 2100 * pitch, q: 1 });
}

/** The capsule touching the inside of the pipe. */
function clatter(c: Clay, t: number, gain: number) {
  const p = c.r(0.88, 1.14);
  c.body(t, [[340 * p, 0.022, 0.9], [705 * p, 0.018, 0.7], [1190 * p, 0.012, 0.42], [2080 * p, 0.007, 0.16]], gain, 0.0009);
}

/** A stroke of the pen: friction that follows the speed of the hand, over a little desk. */
function stroke(c: Clay, t: number, dur: number, gain: number, f: number) {
  const peak = c.r(0.3, 0.6), wob = c.r(9, 20), ph = c.r(0, 6);
  const speed = (x: number) => hump(x, peak) * (0.8 + 0.2 * Math.sin(wob * x + ph));
  c.air(t, dur, { amp: (x) => speed(x) * 0.55 * gain, f: (x) => f * (0.6 + 0.55 * speed(x)), q: 1.5 });
  c.air(t, dur, { amp: (x) => speed(x) * 0.4 * gain, f: 520, q: 1.8 });
  c.crackle(t, dur, { rate: 330, amp: (x) => speed(x) * 0.5 * gain, lo: 900, hi: 3200, tau: [0.0003, 0.001] });
}

function stamp(c: Clay, t: number, gain: number, weight: number) {
  // The handle and the block, then the desk underneath, then the rubber letting go of the ink.
  c.hit(t, 160 / weight, 0.027, 1.05 * gain, { to: 78 / weight, slide: 0.016, attack: 0.0016 });
  desk(c, t + 0.001, 0.85 * gain, weight);
  c.air(t, 0.05, { amp: (x) => (1 - x) ** 3 * 0.9 * gain, f: 620, q: 0.6, kind: 'lp' });
  c.body(t + 0.002, [[235 / weight, 0.021, 0.95], [445, 0.014, 0.95], [830, 0.01, 0.6], [1520, 0.005, 0.3]], gain, 0.0008);
}
/** Rubber coming off wet paper. */
function peel(c: Clay, t: number, gain: number) {
  c.air(t, 0.07, { amp: (x) => hump(x, 0.75) * 0.24 * gain, f: (x) => 700 + 1500 * x, q: 1.3 });
  c.crackle(t, 0.07, { rate: 500, amp: (x) => x * 0.16 * gain, lo: 700, hi: 2400, tau: [0.0004, 0.0012] });
  c.body(t + 0.068, [[420, 0.008, 0.1], [980, 0.004, 0.06]], gain);
}

/* ---- the sounds ---- */

export const RECIPES: Record<SoundName, Recipe> = {
  key: { len: 0.17, db: -39, room: 0.12, make(c) { key(c, 0.001, c.r(0.8, 1)); c.soften(4200); } },

  // The big key, and then the disk thinks about it.
  run: { len: 0.52, db: -35, room: 0.14, make(c) {
    key(c, 0.001, 1, 1.35);
    desk(c, 0.007, 0.35);
    let t = c.r(0.17, 0.2);
    for (let i = 0, n = 3 + Math.floor(c.r(0, 4)); i < n; i++) {
      c.body(t, [[610, 0.005, 0.12], [1330, 0.003, 0.09], [240, 0.009, 0.1]], c.r(0.5, 1));
      t += c.r(0.018, 0.065);
    }
    c.soften(3800);
  } },

  // Lines arriving on the glass: a very small mechanical patter.
  rows: { len: 0.36, db: -38, room: 0.1, make(c) {
    const n = 6 + Math.floor(c.r(0, 4));
    for (let i = 0; i < n; i++) c.body(0.002 + i * c.r(0.028, 0.032), [[430, 0.006, 0.6], [1150, 0.003, 0.35], [190, 0.01, 0.4]], c.r(0.55, 1) * (1 - (i / n) * 0.5));
    c.soften(2600);
  } },

  // The little speaker inside the case clears its throat. Not an alarm.
  error: { len: 0.32, db: -33.5, room: 0.12, make(c) {
    const f = c.r(150, 158);
    for (const [t, m, a] of [[0.002, 1, 1], [0.105, 0.84, 0.85]] as const) {
      for (let h = 1; h <= 7; h += 2) c.hit(t, f * m * h, 0.034 / Math.sqrt(h), (a * 0.7) / h ** 0.8, { attack: 0.004 });
      c.body(t, [[265, 0.02, 0.24], [610, 0.01, 0.1]], a, 0.002);
    }
    c.soften(1500);
  } },

  // A paper clip pushed on.
  attach: { len: 0.4, db: -33, room: 0.14, make(c) {
    rustle(c, 0, 0.16, 0.5);
    const t = c.r(0.12, 0.15);
    c.body(t, [[1420, 0.012, 0.5], [2290, 0.009, 0.32], [3150, 0.006, 0.14], [380, 0.012, 0.5]], 0.9);
    c.body(t + c.r(0.035, 0.05), [[1180, 0.008, 0.26], [330, 0.014, 0.4]], 0.9);
    c.soften(3600);
  } },

  stampYes: { len: 0.5, db: -19, ceiling: 0.72, room: 0.3, make(c) {
    stamp(c, 0.001, 1, 1);
    c.body(0.034, [[118, 0.018, 0.2], [240, 0.012, 0.12]], 1, 0.002);
    peel(c, c.r(0.17, 0.2), 1);
    c.round(1.1);
  } },

  // Lighter, higher and dry: it was hardly worth the ink. The block is put back.
  stampNo: { len: 0.46, db: -24, ceiling: 0.5, room: 0.22, make(c) {
    stamp(c, 0.001, 0.8, 0.72);
    peel(c, 0.11, 0.7);
    const t = c.r(0.24, 0.27);
    c.body(t, [[285, 0.018, 0.3], [560, 0.012, 0.2], [1120, 0.005, 0.08]], 0.9, 0.001);
  } },

  paper: { len: 0.6, db: -32, room: 0.12, make(c) {
    const end = c.r(0.3, 0.44);
    for (let t = 0; t < end; ) {
      const d = c.r(0.1, 0.22);
      rustle(c, t, Math.min(d, 0.57 - t), c.r(0.55, 1), c.r(0.85, 1.1));
      t += d * c.r(0.55, 0.9);
    }
    c.soften(5200);
  } },

  paperFlip: { len: 0.56, db: -31.5, room: 0.13, make(c) {
    const d = c.r(0.3, 0.36), beat = c.r(20, 29);
    c.air(0, d, { amp: (x) => hump(x, 0.6) * (0.65 + 0.35 * Math.sin(beat * x * d * 6.28)) * 0.5, f: (x) => 700 + 1500 * hump(x, 0.6), q: 0.7 });
    rustle(c, 0.01, d, 0.75);
    c.air(d - 0.02, 0.09, { amp: (x) => hump(x, 0.2) * 0.9, f: 420, q: 0.6, kind: 'lp' });
    c.body(d, [[150, 0.02, 0.26], [310, 0.012, 0.14]], 1, 0.002);
    rustle(c, d + 0.01, 0.13, 0.25);
    c.soften(4800);
  } },

  paperDown: { len: 0.42, db: -32, room: 0.14, make(c) {
    const d = c.r(0.1, 0.15);
    c.air(0, d + 0.03, { amp: (x) => hump(x, 0.8) * 0.3, f: (x) => 2100 - 900 * x, q: 0.7 });
    rustle(c, 0, d, 0.35);
    c.air(d, 0.1, { amp: (x) => hump(x, 0.12) * 1.1, f: 360, q: 0.6, kind: 'lp' });
    c.body(d + 0.002, [[128, 0.024, 0.34], [255, 0.015, 0.2]], 1, 0.0025);
    rustle(c, d + 0.03, 0.12, 0.16);
    c.soften(4600);
  } },

  lampOn: { len: 0.3, db: -31, room: 0.22, make(c) {
    c.body(0.001, [[540, 0.006, 0.3], [1250, 0.004, 0.18]], 1);
    const t = c.r(0.017, 0.022);
    c.body(t, [[232, 0.018, 0.55], [660, 0.012, 0.8], [1420, 0.009, 0.8], [2380, 0.006, 0.45]], 1);
    c.air(t, 0.006, { amp: (x) => (1 - x) * 0.45, f: 1900, q: 0.8 });
    // The metal shade answers, only just.
    c.body(t + 0.002, [[1086, 0.055, 0.05], [1735, 0.04, 0.028]], 1, 0.004, 0.01);
    c.soften(4600);
  } },

  lampOff: { len: 0.28, db: -31.5, room: 0.22, make(c) {
    c.body(0.001, [[205, 0.02, 0.6], [560, 0.013, 0.8], [1190, 0.009, 0.7], [2000, 0.005, 0.32]], 1);
    c.air(0.001, 0.006, { amp: (x) => (1 - x) * 0.38, f: 1500, q: 0.8 });
    c.body(c.r(0.024, 0.03), [[430, 0.008, 0.26], [980, 0.005, 0.14]], 1);
    c.soften(3900);
  } },

  // Far away, then everywhere: the pipe gets shorter in front of the capsule, so its note climbs.
  tubeWhoosh: { len: 1.62, db: -26.5, ceiling: 0.6, room: 0.3, make(c) {
    const A = TUBE_ARRIVES_MS / 1000, T = 1.58, a = A / T;
    const p0 = c.r(74, 82), p1 = c.r(205, 225);
    const near = (x: number) => clamp(x / a, 0, 1);
    const gate = (x: number) => (1 - 0.45 * smooth(a * 0.965, a, x)) * (1 - smooth(a, 1, x));
    const flutter = c.r(0, 6);
    const swell = (x: number) => (0.035 + 0.965 * near(x) ** 2.5) * smooth(0, 0.12, x) * gate(x) * (1 + 0.1 * Math.sin(43 * x + flutter));
    c.air(0, T, { amp: (x) => 0.85 * swell(x), f: (x) => 260 + 1050 * near(x) ** 1.8, q: 0.75, pipe: (x) => p0 + (p1 - p0) * near(x) ** 2, ring: 0.86 });
    c.air(0, T, { amp: (x) => 0.2 * swell(x), f: (x) => 700 + 1500 * near(x) ** 2, q: 0.8 });
    c.air(0, T, { amp: (x) => 1.3 * near(x) ** 3 * gate(x) * smooth(0, 0.1, x), f: 130, q: 0.7, kind: 'lp' });
    let t = A * c.r(0.36, 0.42);
    while (t < A - 0.02) {
      const x = t / A;
      clatter(c, t, 0.7 * x ** 3 * c.r(0.3, 1));
      if (c.rng() < 0.4) clatter(c, t + c.r(0.012, 0.022), 0.4 * x ** 3);
      t += (0.115 - 0.075 * x) * c.r(0.7, 1.35);
    }
    c.soften(4200);
  } },

  // Felt, leather, a brass lid that has done this for fifty years.
  tubeThump: { len: 1.0, db: -12, ceiling: 0.9, room: 0.42, make(c) {
    c.hit(0.001, c.j(128, 0.04), 0.085, 1.1, { to: 50, slide: 0.034, attack: 0.0026 });
    c.hit(0.002, c.j(196, 0.04), 0.05, 0.55, { to: 104, slide: 0.03, attack: 0.002 });
    c.body(0.002, [[182, 0.038, 1.5], [282, 0.034, 2.3], [405, 0.025, 1.9], [575, 0.016, 0.95]], 1, 0.003);
    c.air(0, 0.1, { amp: (x) => smooth(0, 0.03, x) * (1 - x) ** 3 * 3.6, f: 520, q: 0.6, kind: 'lp' });
    // It settles, the lid chatters, the air leaves.
    const s = c.r(0.095, 0.115);
    c.hit(s, 112, 0.045, 0.24, { to: 64, slide: 0.02, attack: 0.003 });
    let t = s, g = 0.12;
    for (let i = 0; i < 5; i++) { clatter(c, t, g); t += c.r(0.05, 0.062) * (1 - i * 0.13); g *= 0.68; }
    c.air(0.06, 0.8, { amp: (x) => hump(x, 0.12) * (1 - x) * 0.05, f: (x) => 1500 - 900 * x, q: 0.6, pipe: 206, ring: 0.8 });
    c.round(1.7);
  } },

  capsuleOpen: { len: 0.62, db: -30, room: 0.2, make(c) {
    // A quarter turn, a small pop, the paper inside.
    c.air(0, 0.17, { amp: (x) => hump(x, 0.7) * 0.22, f: (x) => 620 + 500 * x, q: 3 });
    c.crackle(0, 0.17, { rate: 210, amp: (x) => hump(x, 0.7) * 0.34, lo: 480, hi: 1700, tau: [0.001, 0.004] });
    const t = c.r(0.17, 0.19);
    c.hit(t, 255, 0.022, 0.95, { to: 395, slide: 0.02, attack: 0.002 });
    c.body(t, [[690, 0.014, 0.2], [1240, 0.01, 0.12]], 1);
    c.air(t, 0.05, { amp: (x) => (1 - x) ** 2 * 0.24, f: 850, q: 0.8 });
    rustle(c, t + 0.08, 0.3, 0.3);
    c.soften(4200);
  } },

  // The lid, the gulp, and it is somebody else's problem.
  capsuleSend: { len: 1.75, db: -24.5, ceiling: 0.6, room: 0.3, make(c) {
    clatter(c, 0.002, 0.3);
    c.body(0.004, [[142, 0.03, 0.5], [265, 0.02, 0.3]], 1, 0.0015);
    const g = 0.15;
    c.hit(g, 88, 0.05, 0.75, { to: 170, slide: 0.05, attack: 0.008 });
    const p0 = c.r(198, 214), p1 = c.r(72, 80), T = 1.55;
    const away = (x: number) => smooth(0, 0.05, x) * (1 - x) ** 2.6;
    c.air(g, T, { amp: (x) => 0.8 * away(x), f: (x) => 260 + 1000 * (1 - x) ** 2, q: 0.75, pipe: (x) => p1 + (p0 - p1) * (1 - x) ** 2, ring: 0.86 });
    c.air(g, T, { amp: (x) => 0.15 * away(x), f: (x) => 600 + 1300 * (1 - x) ** 2, q: 0.8 });
    let t = g + 0.06;
    while (t < 1.0) { clatter(c, t, 0.26 * (1 - t) ** 2 * c.r(0.4, 1)); t += (0.045 + 0.06 * t) * c.r(0.7, 1.3); }
    c.soften(4000);
  } },

  floppy: { len: 2.5, db: -34, room: 0.14, make(c) {
    // In, click, motor, and the head going to look for something.
    c.air(0, 0.13, { amp: (x) => hump(x, 0.7) * 0.22, f: 900, q: 0.8 });
    c.body(0.13, [[185, 0.026, 1], [420, 0.016, 0.6], [980, 0.008, 0.3], [1650, 0.004, 0.12]], 1.1);
    c.body(0.165, [[310, 0.014, 0.4], [760, 0.008, 0.2]], 1);
    c.air(0.28, 2.15, { amp: (x) => smooth(0, 0.08, x) * (1 - smooth(0.86, 1, x)) * 0.1, f: 240, q: 1.6 });
    const step = (t: number, g: number) => c.body(t, [[118, 0.012, 0.5], [236, 0.01, 0.55], [475, 0.007, 0.34], [930, 0.004, 0.14]], g, 0.0009, 0.02);
    let t = 0.45;
    while (t < 2.05) {
      if (c.rng() < 0.45) { // a long seek: a short growl
        const n = 8 + Math.floor(c.r(0, 16)), gap = c.r(0.0085, 0.0115);
        for (let i = 0; i < n && t < 2.15; i++, t += gap) step(t, 0.42 * Math.sin((Math.PI * (i + 0.7)) / (n + 0.4)));
      } else { // reading track by track
        const n = 1 + Math.floor(c.r(0, 3));
        for (let i = 0; i < n && t < 2.15; i++, t += c.r(0.09, 0.105)) { step(t, 0.55); step(t + 0.011, 0.3); }
      }
      t += c.r(0.05, 0.2);
    }
    c.body(2.36, [[260, 0.012, 0.16], [620, 0.007, 0.08]], 1);
    c.soften(3000);
  } },

  // Looking through a drawer of cards and pulling one up.
  card: { len: 0.46, db: -32, room: 0.14, make(c) {
    let t = 0.002, gap = c.r(0.032, 0.038);
    const n = 4 + Math.floor(c.r(0, 4));
    for (let i = 0; i < n; i++) {
      c.body(t, [[460, 0.006, 0.55], [1080, 0.004, 0.42], [2100, 0.002, 0.2]], c.r(0.5, 1), 0.0004, 0.12);
      c.crackle(t, 0.014, { rate: 600, amp: (x) => (1 - x) * 0.5, lo: 900, hi: 3400 });
      t += gap * c.r(0.85, 1.15); gap *= 0.95;
    }
    c.air(t, 0.12, { amp: (x) => hump(x, 0.5) * 0.4, f: (x) => 1100 + 1300 * x, q: 0.8 });
    c.body(t + 0.125, [[240, 0.014, 0.35], [600, 0.007, 0.24]], 1);
    c.soften(4400);
  } },

  // Wax gives way, then the paper under it.
  sealOpen: { len: 0.75, db: -28.5, room: 0.24, make(c) {
    c.crackle(0, 0.12, { rate: (x) => 40 + 160 * x, amp: (x) => 0.2 + 0.3 * x, lo: 500, hi: 1700, tau: [0.0008, 0.003], rough: 2 });
    const t = c.r(0.11, 0.14);
    c.body(t, [[330, 0.012, 0.9], [790, 0.008, 0.85], [1540, 0.005, 0.5], [2500, 0.002, 0.2]], 1.3, 0.0004);
    c.body(t + c.r(0.016, 0.024), [[450, 0.009, 0.5], [1190, 0.005, 0.4]], 1.1, 0.0004);
    c.crackle(t + 0.02, 0.16, { rate: (x) => 160 * (1 - x), amp: (x) => 0.6 * (1 - x), lo: 600, hi: 2600, tau: [0.0005, 0.002], rough: 2 });
    rustle(c, t + 0.13, 0.42, 0.55);
    c.soften(4400);
  } },

  // A name, written by somebody who has decided.
  pen: { len: 1.55, db: -34, room: 0.1, make(c) {
    c.body(0.002, [[340, 0.008, 0.24], [900, 0.004, 0.16]], 1);
    let t = 0.015;
    const f = c.r(2300, 2700);
    stroke(c, t, 0.17, 1, f); t += 0.2;
    while (t < 0.98) {
      const d = c.r(0.05, 0.12);
      stroke(c, t, d, c.r(0.5, 0.95), f * c.r(0.85, 1.15));
      t += d * c.r(0.85, 1.05) + (c.rng() < 0.22 ? c.r(0.05, 0.09) : 0);
    }
    stroke(c, t + 0.03, c.r(0.26, 0.32), 0.85, f * 1.08); // the flourish under it
    c.body(1.46, [[310, 0.009, 0.2], [820, 0.005, 0.14]], 1);
    c.soften(4600);
  } },

  // The ruler is laid down. One line. The ruler is taken away.
  ruler: { len: 1.4, db: -31, room: 0.16, make(c) {
    c.body(0.002, [[290, 0.02, 0.9], [640, 0.014, 0.55], [1190, 0.007, 0.25]], 0.7, 0.0009);
    c.body(c.r(0.04, 0.05), [[340, 0.015, 0.4], [760, 0.009, 0.2]], 0.7, 0.0009);
    const f = c.r(1900, 2200), t = 0.3, d = c.r(0.62, 0.7);
    const push = (x: number) => smooth(0, 0.07, x) * (1 - smooth(0.93, 1, x)) * (0.75 + 0.25 * Math.sin(5 * x + 1));
    c.air(t, d, { amp: (x) => push(x) * 0.6, f: (x) => f * (0.85 + 0.3 * x), q: 1.5 });
    c.air(t, d, { amp: (x) => push(x) * 0.5, f: 470, q: 1.6 });
    c.crackle(t, d, { rate: 420, amp: (x) => push(x) * 0.42, lo: 800, hi: 2900, tau: [0.0003, 0.001] });
    c.body(t + d, [[380, 0.008, 0.4], [1050, 0.004, 0.2]], 1);
    c.air(1.12, 0.14, { amp: (x) => hump(x, 0.4) * 0.12, f: 900, q: 0.8 });
    c.body(1.26, [[250, 0.018, 0.4], [570, 0.011, 0.2]], 0.7, 0.001);
    c.soften(4200);
  } },

  // A small rubber stamp on paper, and a tick of the pen in the margin.
  reward: { len: 0.95, db: -27, room: 0.2, make(c) {
    stamp(c, 0.001, 0.6, 0.72);
    c.air(0.001, 0.045, { amp: (x) => (1 - x) ** 2 * 0.3, f: 1300, q: 0.7 }); // the sheet under it
    peel(c, c.r(0.12, 0.14), 0.6);
    // Down, a turn, and a longer way up.
    const t = c.r(0.42, 0.47), d = c.r(0.05, 0.06), f = c.r(2000, 2300);
    c.body(t, [[340, 0.007, 0.16], [820, 0.004, 0.08]], 1);
    stroke(c, t, d, 0.75, f * 0.9);
    stroke(c, t + d + 0.012, c.r(0.12, 0.15), 1, f * 1.1);
    c.soften(4200);
  } },

  // It catches softly, then burns for a moment.
  fire: { len: 3.0, db: -28, room: 0.18, make(c) {
    c.air(0, 0.75, { amp: (x) => hump(x, 0.22) * 1.3, f: (x) => 170 + 260 * hump(x, 0.25), q: 0.7, kind: 'lp' });
    const a = c.r(4, 7), b = c.r(9, 13);
    const lick = (x: number) => smooth(0.03, 0.25, x) * (1 - smooth(0.45, 1, x)) * (0.72 + 0.16 * Math.sin(a * x * 6.28) + 0.12 * Math.sin(b * x * 6.28 + 1));
    c.air(0, 2.95, { amp: (x) => lick(x) * 0.8, f: (x) => 300 + 170 * lick(x), q: 0.6, kind: 'lp' });
    c.air(0, 2.95, { amp: (x) => lick(x) * 0.08, f: 1300, q: 0.6 });
    c.crackle(0.15, 2.6, { rate: (x) => 20 * (1 - x * 0.7), amp: (x) => 0.7 * (1 - smooth(0.55, 1, x)), lo: 420, hi: 2300, tau: [0.0008, 0.0035], rough: 3.5 });
    c.soften(3600);
  } },

  // Director, across the yard. He is pleased about something.
  bark: { len: 1.25, db: -38.5, room: 0.55, make(c) {
    const { sr } = c, n = Math.round(0.24 * sr), dry = new Float32Array(n);
    const top = c.r(300, 335), low = c.r(165, 185), wob = c.r(0, 6);
    let ph = 0, breath = 0;
    // Two formants moving as the mouth opens and closes: w-oo-f.
    const s = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < n; i++) {
      const x = i / n;
      const f0 = low + (top - low) * smooth(0, 0.24, x) * (1 - 0.85 * smooth(0.3, 0.95, x));
      ph += (f0 * (1 + 0.012 * Math.sin(i * 0.021 + wob))) / sr;
      const p = ph % 1;
      const pulse = p < 0.42 ? Math.sin((Math.PI * p) / 0.42) ** 2 - 0.32 : -0.32;
      breath += ((c.rng() * 2 - 1) - breath) * 0.35;
      const src = pulse * smooth(0, 0.1, x) * (1 - smooth(0.45, 0.92, x)) + breath * 0.3 * hump(x, 0.55);
      const open = smooth(0, 0.3, x) * (1 - smooth(0.5, 0.95, x));
      const fs = [360 + 370 * open, 820 + 420 * open, 2300];
      const gs = [1, 0.62, 0.1];
      let y = 0;
      for (let k = 0; k < 3; k++) {
        const g = Math.tan((Math.PI * fs[k]) / sr), d = 1 / 4.5, a1 = 1 / (1 + g * (g + d));
        const v3 = src - s[k * 2 + 1], v1 = a1 * s[k * 2] + g * a1 * v3, v2 = s[k * 2 + 1] + g * v1;
        s[k * 2] = 2 * v1 - s[k * 2]; s[k * 2 + 1] = 2 * v2 - s[k * 2 + 1];
        y += v1 * d * 2.2 * gs[k];
      }
      dry[i] = y;
    }
    // The yard: a few walls, each one duller.
    let lp = 0;
    for (const [t, g, dull] of [[0.004, 0.8, 0.14], [0.031, 0.5, 0.12], [0.067, 0.42, 0.1], [0.118, 0.32, 0.09], [0.187, 0.22, 0.075], [0.29, 0.14, 0.06], [0.43, 0.08, 0.05], [0.62, 0.04, 0.045]]) {
      lp = 0;
      const o = Math.round(t * sr);
      for (let i = 0; i < n && o + i < c.out.length; i++) { lp += (dry[i] - lp) * dull; c.out[o + i] += lp * g; }
    }
    c.thin(150);
    c.soften(1500, 2);
  } },
};

/** Makes one fresh performance of a sound. No two are the same. */
export function render(name: SoundName, sr: number, rng: Rng): Float32Array<ArrayBuffer> {
  const r = RECIPES[name];
  const c = new Clay(sr, r.len, rng);
  r.make(c);
  c.finish(r.db + (rng() * 2 - 1) * 0.7, r.ceiling ?? 0.4);
  return c.out;
}
