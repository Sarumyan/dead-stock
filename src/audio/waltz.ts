/* "Third Place", a waltz in D minor for one accordion, 32 bars: A 8, A' 8, B 8 (F major, the sun for a moment), A'' 8.
   Written for this game. The score is data; `arrange` plays it like a person who practises in secret. */
import type { Rng } from './clay';

export type Chord = 'Dm' | 'Gm' | 'A7' | 'D7' | 'F' | 'C7' | 'Bb' | 'D';
interface Hand { bass: [number, number]; notes: number[] }
/** Left hand: two bass buttons and one chord button. Seventh chords leave out the fifth, as accordions do. */
export const CHORDS: Record<Chord, Hand> = {
  Dm: { bass: [38, 45], notes: [57, 62, 65] },
  D: { bass: [38, 45], notes: [57, 62, 66] },
  D7: { bass: [38, 45], notes: [60, 62, 66] },
  Gm: { bass: [43, 38], notes: [58, 62, 67] },
  A7: { bass: [45, 40], notes: [57, 61, 67] },
  F: { bass: [41, 48], notes: [57, 60, 65] },
  C7: { bass: [48, 43], notes: [58, 60, 64] },
  Bb: { bass: [46, 41], notes: [58, 62, 65] },
};

/** One bar: the chord, then notes as name:beats. "r" is a rest. */
export const SCORE: [Chord, string][] = [
  // A: a question that sighs at the end of every second bar
  ['Dm', 'A4:1.5 D5:.5 F5:1'], ['Dm', 'E5:2 D5:1'],
  ['Gm', 'D5:1 Bb4:1 G4:1'], ['Gm', 'Bb4:2 A4:1'],
  ['A7', 'C#5:1.5 E5:.5 G5:1'], ['A7', 'F5:2 E5:1'],
  ['Dm', 'D5:1 F5:.5 E5:.5 D5:1'], ['A7', 'A4:2 r:1'],
  // A': the same question, and this time it climbs
  ['Dm', 'A4:1.5 D5:.5 F5:1'], ['D7', 'F#5:2 A5:1'],
  ['Gm', 'Bb5:1.5 A5:.5 G5:1'], ['Gm', 'E5:2 D5:1'],
  ['Dm', 'F5:1 E5:1 D5:1'], ['A7', 'C#5:1.5 D5:.5 E5:1'],
  ['Dm', 'D5:3'], ['C7', 'r:1 G4:1 C5:1'],
  // B: F major, somebody opens a curtain
  ['F', 'A5:2 G5:1'], ['F', 'F5:1.5 G5:.5 C5:1'],
  ['C7', 'G5:2 F5:1'], ['C7', 'E5:1.5 F5:.5 C5:1'],
  ['Bb', 'D5:1 F5:1 Bb5:1'], ['F', 'A5:2 F5:1'],
  ['Gm', 'G5:1 Bb5:.5 A5:.5 G5:1'], ['A7', 'E5:2 C#5:1'],
  // A'': home, by way of the note that hurts
  ['Dm', 'A4:1.5 D5:.5 F5:1'], ['Dm', 'E5:2 D5:1'],
  ['Gm', 'G5:1.5 F5:.5 E5:1'], ['Bb', 'D5:2 F5:1'],
  ['Dm', 'A5:1 F5:1 D5:1'], ['A7', 'C#5:1 Bb4:1 A4:1'],
  ['Dm', 'D5:3'], ['Dm', 'r:3'],
];

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function midi(name: string): number {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error(`Not a note: ${name}`);
  return STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
}
export interface Written { bar: number; beat: number; beats: number; note: number }
export function melody(): Written[] {
  const out: Written[] = [];
  SCORE.forEach(([, line], bar) => {
    let beat = 0;
    for (const w of line.split(' ')) {
      const [n, d] = w.split(':');
      const beats = Number(d);
      if (n !== 'r') out.push({ bar, beat, beats, note: midi(n) });
      beat += beats;
    }
    if (beat !== 3) throw new Error(`Bar ${bar + 1} has ${beat} beats`);
  });
  return out;
}

export interface Played { t: number; dur: number; note: number; vel: number; part: 'tune' | 'second' | 'chord' | 'bass' }
export interface Verse { notes: Played[]; bellows: { t: number; v: number }[]; length: number }

const upper = (note: number, chord: Chord) => {
  const scale = chord === 'A7' ? [2, 4, 5, 7, 9, 10, 1] : chord === 'D7' || chord === 'D' ? [2, 4, 6, 7, 9, 10, 0] : [2, 4, 5, 7, 9, 10, 0];
  for (let n = note + 1; ; n++) if (scale.includes(n % 12)) return n;
};
/** The nearest chord note a third to a sixth below. */
const under = (note: number, chord: Chord) => {
  const pcs = CHORDS[chord].notes.map((n) => n % 12);
  for (let n = note - 3; n >= note - 9; n--) if (pcs.includes(n % 12)) return n;
  return null;
};

/** One time through, plus two bars to breathe. `verse` counts from 0. */
export function arrange(rng: Rng, verse: number): Verse {
  const r = (lo: number, hi: number) => lo + (hi - lo) * rng();
  const kind = verse % 4; // plain, with a second voice, an octave down, decorated
  const beat = 60 / (r(91, 96) - (kind === 2 ? 4 : 0));
  // How long each beat of each bar lasts. He slows down where it is sad, and once because the next bar is hard.
  const starts: number[] = [];
  let t = 0;
  for (let bar = 0; bar < 34; bar++) for (let b = 0; b < 3; b++) {
    starts.push(t);
    let m = 1 + (b === 0 ? 0.035 : b === 1 ? -0.02 : -0.015) + r(-0.012, 0.012);
    if (bar === 7 || bar === 15) m *= 1.06;
    if (bar === 22) m *= 1.05;
    if (bar === 23) m *= [1.12, 1.25, 1.75][b];
    if (bar === 29) m *= 1.1 + 0.08 * b;
    if (bar === 30) m *= 1.08;
    t += beat * m;
  }
  starts.push(t);
  const when = (bar: number, b: number) => {
    const i = bar * 3 + Math.floor(b), f = b % 1;
    // Quavers lean a little on the first.
    return starts[i] + (starts[i + 1] - starts[i]) * (f === 0.5 ? 0.54 : f);
  };
  const last = verse > 0 && kind === 3; // the fourth time he allows himself a major chord
  const chordOf = (bar: number): Chord => (bar >= 32 ? 'Dm' : last && bar >= 30 ? 'D' : SCORE[bar][0]);

  const notes: Played[] = [];
  const add = (part: Played['part'], at: number, end: number, note: number, vel: number) =>
    notes.push({ part, t: Math.max(0, at), dur: Math.max(0.05, end - at), note, vel });

  /* right hand */
  const line = melody();
  const slip = verse === 0 ? 10 : [10, 20, 26, 29][Math.floor(r(0, 4))]; // where the finger lands on the wrong button
  line.forEach((n, i) => {
    const chord = chordOf(n.bar), low = kind === 2 && (n.bar < 16 || n.bar >= 24);
    const note = n.note - (low ? 12 : 0);
    let from = when(n.bar, n.beat) + r(0.004, 0.026);
    let to = n.beat + n.beats >= 3 ? starts[(n.bar + 1) * 3] : when(n.bar, n.beat + n.beats);
    const next = line[i + 1];
    const joined = next && !(next.bar === n.bar + 1 && next.beat > 0);
    to += joined ? (next.note === n.note ? -0.07 : 0.018) : -0.05;
    const vel = r(0.9, 1) * (n.beat === 0 ? 1 : 0.88) * (0.84 + 0.16 * Math.min(1, Math.max(0, (n.note - 67) / 12)));
    if (n.bar === slip && n.beat === 0 && (verse === 0 || rng() < 0.7)) {
      const d = r(0.1, 0.15); // the wrong button, a very short silence of regret, the right one
      add('tune', from, from + d, note - 1, vel * 0.8);
      from += d + 0.035;
    } else if (kind !== 0 && n.beats >= 2 && rng() < (kind === 3 ? 0.75 : 0.3)) {
      const d = r(0.07, 0.09);
      add('tune', from, from + d, note, vel * 0.85);
      add('tune', from + d, from + 2 * d, upper(note, chord), vel * 0.75);
      from += 2 * d;
    } else if (rng() < (kind === 3 ? 0.3 : 0.1) && n.beats >= 1) {
      const d = r(0.045, 0.065);
      add('tune', from - d, from + 0.012, note - 1, vel * 0.55);
    }
    add('tune', from, to, note, vel);
    const second = (kind === 1 && n.bar >= 8) || (kind === 3 && n.bar >= 16) || (kind === 0 && n.bar >= 16 && n.bar < 24);
    if (second && n.beats >= 1) {
      const u = under(note, chord);
      if (u !== null) add('second', from + r(0, 0.012), to - 0.02, u, vel * 0.5);
    }
  });

  /* left hand: oom-pah-pah, with opinions */
  for (let bar = 0; bar < 34; bar++) {
    const chord = chordOf(bar), h = CHORDS[chord];
    const again = bar > 0 && chordOf(bar - 1) === chord;
    const b = h.bass[again && bar % 2 === 1 ? 1 : 0];
    const at = (x: number) => when(bar, x) + r(-0.012, 0.012);
    if (bar === 33) { add('bass', at(0), at(0) + beat * 0.5, 38, 0.55); continue; } // and stop
    const held = bar === 30 || bar === 23;
    add('bass', at(0), when(bar, held ? 2 : 1) - 0.06, b, r(0.85, 1));
    if (held) { for (const n of h.notes) add('chord', at(0) + 0.02, bar === 23 ? when(23, 2) - 0.05 : when(bar, 2.5), n, 0.62); continue; }
    if (bar === 15) { // a small walk up to F
      add('chord', at(1), when(bar, 1) + beat * 0.5, h.notes[0], 0.6); add('chord', at(1), when(bar, 1) + beat * 0.5, h.notes[2], 0.6);
      add('bass', at(2), starts[(bar + 1) * 3] - 0.05, 40, 0.75);
      continue;
    }
    for (const x of [1, 2]) {
      if (x === 2 && rng() < 0.07) continue; // he turns the page
      const v = r(0.62, 0.8) * (x === 2 ? 0.88 : 1);
      // When the tune comes down among the chords, the chord makes room for it.
      const tune = line.filter((m) => m.bar === bar && m.beat < x + 1 && m.beat + m.beats > x).map((m) => m.note - (kind === 2 && (bar < 16 || bar >= 24) ? 12 : 0));
      const push = at(x);
      for (const n of h.notes) if (!tune.some((m) => m !== n && Math.abs(m - n) <= (kind === 2 ? 2 : 1))) add('chord', push, when(bar, x) + beat * r(0.36, 0.5), n, v);
    }
  }

  /* bellows: one breath every four bars, a dip where the direction turns */
  const bellows: Verse['bellows'] = [];
  for (let bar = 0; bar < 34; bar += 2) {
    const a = starts[bar * 3], z = starts[Math.min(34, bar + 2) * 3];
    const level = bar >= 32 ? 0.55 : [0.74, 0.9, 0.8, 0.72, 0.8, 1, 0.92, 0.66, 0.9, 0.95, 1, 0.8, 0.72, 0.88, 0.95, 0.6][bar / 2];
    bellows.push({ t: a + 0.05, v: level * r(0.86, 0.94) }, { t: a + (z - a) * r(0.4, 0.6), v: level * r(1, 1.08) }, { t: z - 0.09, v: level * r(0.8, 0.88) });
    if (bar % 4 === 2) bellows.push({ t: z - 0.015, v: level * r(0.42, 0.55) });
  }
  notes.sort((p, q) => p.t - q.t);
  return { notes, bellows, length: t };
}
