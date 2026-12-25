/* The game's ears. Everything is made in code while you play; nothing is loaded.
   Without a sound card, without permission, or muted, every call quietly does nothing. */
import type { Sound, SoundName } from './contract';
import { buildDesk, type Desk } from './desk';
import { RECIPES } from './effects';
import type { Scene } from './rooms';

export { TUBE_ARRIVES_MS } from './effects';

type Place = 'office' | 'radio';
const AHEAD = 2.5; // seconds of future kept in the diary
const VOICES = 20;

let ctx: AudioContext | null = null;
let desk: Desk | null = null;
let muted = false;
let unlocked = false;
let broken = false;
let slept = false;
let sleepTimer: ReturnType<typeof setTimeout> | undefined;
let clock: ReturnType<typeof setInterval> | undefined;
let warm: ReturnType<typeof setTimeout> | undefined;
let voices = 0;
let lastKey = 0;
const wanted: Record<Place, boolean> = { office: false, radio: false };
const scenes: Record<Place, Scene | null> = { office: null, radio: null };
const ready = new Map<SoundName, AudioBuffer>();

/** Sound must never stop the game. */
function safely(f: () => void) {
  try { f(); } catch (e) { console.warn('Sound:', e); }
}
const hidden = () => typeof document !== 'undefined' && document.hidden;
const audible = () => !muted && !hidden();

function open() {
  if (ctx || broken || muted || typeof window === 'undefined') return;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) { broken = true; return; }
  try {
    ctx = new Ctx({ latencyHint: 'interactive' });
    desk = buildDesk(ctx, Math.random, 0);
  } catch { broken = true; ctx = null; desk = null; return; }
  ctx.addEventListener('statechange', () => safely(update));
  document.addEventListener('visibilitychange', () => safely(update));
  // Browsers may take the sound away (a phone call, a new policy). The next touch asks for it back.
  for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, () => { if (ctx && ctx.state !== 'running' && audible()) safely(update); }, { passive: true, capture: true });
  early.push(...desk.warm);
  prepare(Object.keys(RECIPES) as SoundName[], 25);
}

/** Makes sounds before they are needed, one at a time, so that nothing waits for them. */
const early: (() => void)[] = [];
const todo: SoundName[] = [];
function prepare(names: SoundName[], wait: number) {
  todo.push(...names.filter((n) => !ready.has(n) && !todo.includes(n)));
  if (early.length && wait > 25) return; // still busy with the first round
  clearTimeout(warm);
  warm = setTimeout(next, wait);
}
function next() {
  const work = () => {
    const first = early.shift();
    if (first) safely(first);
    else {
      const name = todo.shift();
      if (name && desk && !ready.has(name)) safely(() => ready.set(name, desk!.make(name)));
    }
    if (todo.length || early.length) { clearTimeout(warm); warm = setTimeout(next, 25); }
  };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(work, { timeout: 120 }); else work();
}

/** Brings the sound card in line with what the game wants now. */
function update() {
  if (!ctx || !desk || !unlocked) return;
  const now = ctx.currentTime, g = desk.master.gain;
  if (sleepTimer !== undefined) { clearTimeout(sleepTimer); sleepTimer = undefined; }
  if (!audible()) {
    slept = true;
    if (ctx.state !== 'running') return;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(0, now, 0.012);
    // Silent for certain: let the machine rest.
    sleepTimer = setTimeout(() => { sleepTimer = undefined; if (ctx && !audible()) ctx.suspend().catch(() => {}); }, 250);
    return;
  }
  if (ctx.state !== 'running') { ctx.resume().catch(() => {}); return; } // comes back through 'statechange'
  g.cancelScheduledValues(now);
  g.setTargetAtTime(1, now, 0.03);
  for (const p of ['office', 'radio'] as const) {
    if (wanted[p] && !scenes[p]) {
      const s = desk[p](now + 0.02);
      s.schedule(now + AHEAD);
      scenes[p] = s;
    } else if (!wanted[p] && scenes[p]) {
      const s = scenes[p]!;
      scenes[p] = null;
      const end = s.stop(now);
      if (slept) s.dispose(); // switched off while nobody could hear it: no fading echo now
      else leave(s, end);
    }
  }
  slept = false;
  const busy = scenes.office || scenes.radio;
  if (busy && clock === undefined) clock = setInterval(() => safely(tick), 500);
  if (!busy && clock !== undefined) { clearInterval(clock); clock = undefined; }
}
function tick() {
  if (!ctx || ctx.state !== 'running') return;
  scenes.office?.schedule(ctx.currentTime + AHEAD);
  scenes.radio?.schedule(ctx.currentTime + AHEAD);
}
/** Takes a scene apart when the context's own clock says it is silent. */
function leave(s: Scene, end: number) {
  const wait = () => {
    if (!ctx || ctx.currentTime >= end) { safely(() => s.dispose()); return; }
    setTimeout(wait, 500);
  };
  wait();
}

function start(name: SoundName) {
  if (!ctx || !desk || voices >= VOICES) return;
  const buffer = ready.get(name) ?? desk.make(name);
  ready.delete(name);
  const s = desk.play(name, buffer, ctx.currentTime);
  voices++;
  s.addEventListener('ended', () => { voices--; });
  // The next one is made when the animation that goes with this one is over.
  prepare([name], 1800);
}

export const sound: Sound = {
  unlock() {
    safely(() => { unlocked = true; open(); update(); });
  },
  play(name) {
    if (!ctx || !audible()) return;
    safely(() => {
      const now = performance.now();
      if (name === 'key') { if (now - lastKey < 22) return; lastKey = now; }
      if (ctx!.state === 'running') { start(name); return; }
      // The very first click both wakes the sound card and wants to be heard. Give it a moment, not longer.
      ctx!.resume().then(() => { if (performance.now() - now < 350 && audible()) safely(() => start(name)); }, () => {});
    });
  },
  ambience(on) { wanted.office = on; safely(update); },
  radio(on) { wanted.radio = on; safely(update); },
  setMuted(m) {
    muted = m;
    safely(() => { if (!m && unlocked) open(); update(); });
  },
};
