/* What happens between the moments: the tube, the lamp going out, the endings. Only the room knows these. */
import { signal, effect, computed, untracked } from '@preact/signals';
import type { Box, Mail, PaperId } from '../types';
import {
  act, askBenno, box, closePaper, flipLamp, hesitate, hints, interrupt, lampOn, mailLog, muted, newReward,
  offer, openMail, openPaper, openPapers, papers, pipe, radio, receiveParcel, resume, save, seconds, signFalse, start, verdict,
} from '../state';
import type { RewardId } from '../story/rewards';
import { sound } from '../audio/sound';
import { still } from './geo';

export type Scene = 'desk' | 'credits' | 'lines' | 'last';
export const scene = signal<Scene>('desk');
export const lean = signal<'left' | 'right'>('right');
export type Tab = 'computer' | 'papers' | 'form';
export const tab = signal<Tab>('form');

/** The box the player may know about. While the first certificate waits there is no seventh question,
    or nobody would believe the ending. */
export const openBox = computed<Box | null>(() => {
  const b = box.value;
  if (!b) return null;
  return (act.value === 'one' || act.value === 'falseEnding') && b.number > 6 ? null : b;
});

/* ---------- small tools ---------- */
const timers = new Set<number>();
export function later(ms: number, f: () => void) {
  const t = window.setTimeout(() => { timers.delete(t); f(); }, ms);
  timers.add(t);
  return t;
}
export const drop = (t: number) => { clearTimeout(t); timers.delete(t); };
const dropAll = () => { timers.forEach(clearTimeout); timers.clear(); };

/* ---------- the tube ---------- */
export type Post = { mail: Mail; hint: boolean };
export const capsule = signal<Post | null>(null);
export const flying = signal<'in' | 'out' | null>(null);
/** Read now: a list and a place in it, so that old messages can be leafed through. */
export const reading = signal<{ list: Mail[]; at: number; fresh: boolean } | null>(null);
const hintPost = signal<Mail[]>([]);
/** Papers that have just come out of a capsule and are still in the air. */
export const falling = signal<PaperId[]>([]);
export const bennoBusy = signal(false);

export const nextPost = computed<Post | null>(() => {
  if (hintPost.value.length) return { mail: hintPost.value[0], hint: true };
  /* Nobody thumps while she is speaking. */
  if (openPapers.value.includes('letter') && offer.value === 'true') return null;
  return pipe.value.length ? { mail: pipe.value[0], hint: false } : null;
});

function land(p: Post) {
  flying.value = null;
  capsule.value = p;
  sound.play('tubeThump');
}
let arriving = 0;
let hurry = false;
function watchTube() {
  effect(() => {
    const next = nextPost.value;
    const free = !certificate.value && !capsule.value && !flying.value && !reading.value && scene.value === 'desk' && act.value !== 'title' && act.value !== 'falseEnding';
    if (arriving) { drop(arriving); arriving = 0; }
    if (!next || !free) return;
    const go = () => {
      arriving = 0;
      if (hurry || still.peek()) { hurry = false; land(next); return; }
      flying.value = 'in';
      sound.play('tubeWhoosh');
      later(1150, () => land(untracked(() => nextPost.value) ?? next));
    };
    if (hurry) go(); else arriving = later(next.hint ? 400 : mailLog.peek().length ? 2200 : 1400, go);
  });
}

export function openCapsule() {
  const c = capsule.value;
  if (!c) return;
  sound.play('capsuleOpen');
  let m: Mail | undefined;
  if (c.hint) {
    m = c.mail;
    hintPost.value = hintPost.value.slice(1);
  } else {
    const fresh = (pipe.value[0]?.papers ?? []).filter((p) => !papers.value.includes(p));
    falling.value = fresh;
    m = openMail();
    fresh.forEach((_, i) => later(900 + i * 260, () => sound.play('paperDown')));
    if (fresh.length) later(900, () => { falling.value = []; });
  }
  capsule.value = null;
  if (m) reading.value = { list: [m], at: 0, fresh: true };
}
export function putMessageAway() {
  if (!reading.value) return;
  reading.value = null;
  sound.play('paper');
}

/** Everything that can be read again: the post, and Benno's notes for this box. */
export const oldMessages = computed<Mail[]>(() => {
  const b = openBox.value;
  const n = b ? hints.value[b.id] ?? 0 : 0;
  const waiting = new Set([...hintPost.value.map((m) => m.id)]);
  return [...mailLog.value, ...(b ? b.hints.slice(0, n).map((t, i) => note(b.id, i, t)) : []).filter((m) => !waiting.has(m.id))];
});
const note = (b: string, i: number, text: string): Mail => ({ id: `hint-${b}-${i}`, from: 'benno', text: [text] });
export function readOld() {
  const list = oldMessages.value;
  if (list.length) { sound.play('paper'); reading.value = { list, at: list.length - 1, fresh: false }; }
}

export function writeToBenno() {
  const b = openBox.value;
  if (!b || bennoBusy.value) return;
  const text = askBenno();
  if (!text) return;
  const n = hints.value[b.id] ?? 1;
  bennoBusy.value = true;
  if (!capsule.value) { flying.value = 'out'; later(900, () => { if (flying.value === 'out') flying.value = null; }); }
  sound.play('capsuleSend');
  later(3400, () => {
    bennoBusy.value = false;
    /* The box may have been filled while he was writing. Then he keeps it to himself. */
    if (box.value?.id === b.id) hintPost.value = [...hintPost.value, note(b.id, n - 1, text)];
  });
}

/* ---------- the certificates ---------- */
export const quiet = computed(() => !reading.value && !capsule.value && !flying.value && !nextPost.value && scene.value === 'desk');
export const certificate = signal<'false' | 'true' | null>(null);
/** The player has put the last certificate aside to look at the papers once more. */
export const certAside = signal(false);
export const asked = signal(false);
let waitTimer = 0;

function watchOffers() {
  let t = 0;
  effect(() => {
    const o = offer.value;
    const ready = quiet.value && !(o === 'true' && openPapers.value.includes('letter'));
    if (t) { drop(t); t = 0; }
    if (o === 'none') { certAside.value = false; return; }
    if (certificate.peek() === o || !ready || certAside.value) return;
    t = later(700, () => { certificate.value = o; asked.value = false; sound.play('paperDown'); });
  });
}

export function notYet() {
  if (asked.value) return;
  hesitate();
  asked.value = true;
  waitTimer = later(8000, () => { certificate.value = null; hurry = true; interrupt(); });
}

/** The ink is dry. The lamp goes out, and it looks like the end. */
export function goodNight() {
  drop(waitTimer);
  lampOn.value = false;
  sound.play('lampOff');
  signFalse();
  verdict.value = null;
  scene.value = 'credits';
  certificate.value = null;
  sound.ambience(false);
}
/** In the middle of the last line. */
export function thump() {
  sound.radio(false);
  sound.play('tubeThump');
}
export function lightAgain() {
  sound.play('lampOn');
  sound.ambience(true);
  if (radio.value) sound.radio(true);
  interrupt();
  capsule.value = nextPost.value;
  tab.value = 'form';
  lean.value = 'right';
  scene.value = 'desk';
}

/* ---------- the epilogue ---------- */
export const linesRead = signal(false);
export const parcelHere = computed(() => act.value === 'epilogue' && linesRead.value && !papers.value.includes('parcel') && scene.value === 'desk');
export const unpacking = signal(false);
let lastShown = false;
function watchEpilogue() {
  let t = 0;
  effect(() => {
    if (t) { drop(t); t = 0; }
    if (act.value !== 'epilogue' || !quiet.value) return;
    const read = mailLog.value.some((m) => m.id === 'casimirLast');
    const has = papers.value.includes('parcel');
    if (read && !linesRead.value && !has) t = later(900, () => { scene.value = 'lines'; });
    else if (has && !unpacking.value && !openPapers.value.includes('parcel') && !lastShown) t = later(1600, () => { lastShown = true; scene.value = 'last'; });
  });
}
export function linesDone() {
  linesRead.value = true;
  scene.value = 'desk';
  tab.value = 'papers';
  lean.value = 'left';
  later(500, () => sound.play('tubeThump'));
}
export function unpack() {
  if (unpacking.value) return;
  unpacking.value = true;
  sound.play('paper');
  later(500, () => { lampOn.value = false; sound.play('lampOff'); });
  later(1900, () => { receiveParcel(); sound.play('lampOn'); });
  later(3600, () => { openPaper('parcel'); sound.play('paper'); unpacking.value = false; });
}

/* ---------- desk ---------- */
export function switchLamp() {
  flipLamp();
  sound.play(lampOn.value ? 'lampOn' : 'lampOff');
}

/* ---------- commendations ---------- */
export const stamps = signal<RewardId[]>([]);
let busy = false;
function watchRewards() {
  effect(() => {
    const r = newReward.value;
    if (!r) return;
    untracked(() => { stamps.value = [...stamps.value, r]; });
    newReward.value = null;
  });
  effect(() => {
    if (!stamps.value.length || scene.value !== 'desk' || certificate.value || busy) return;
    busy = true;
    sound.play('reward');
    later(6500, () => { busy = false; stamps.value = stamps.value.slice(1); });
  });
}

/* ---------- replies from Mrs Moll ---------- */
function watchVerdict() {
  let last = verdict.peek()?.at;
  effect(() => {
    const v = verdict.value;
    if (!v || v.at === last) return;
    last = v.at;
    untracked(() => {
      if (v.box === 'form') return;
      sound.play(v.ok ? 'stampYes' : 'stampNo');
      if (v.box === 'b11') return;
      lean.value = 'right';
      tab.value = 'form';
    });
  });
}

/* ---------- beginning ---------- */
export const books = signal<'opening' | 'open' | 'stuck'>('opening');
function clean() {
  dropAll();
  capsule.value = null; flying.value = null; reading.value = null; hintPost.value = []; falling.value = [];
  certificate.value = null; certAside.value = false; asked.value = false; bennoBusy.value = false; unpacking.value = false;
  linesRead.value = false; lastShown = false; stamps.value = []; busy = false; scene.value = 'desk'; lean.value = 'right'; tab.value = 'form'; hurry = false;
}
export function begin(fromSave: boolean) {
  clean();
  sound.unlock();
  const wasMuted = muted.value;
  if (fromSave) resume(); else start();
  muted.value = wasMuted;
  if (fromSave && act.value === 'epilogue' && papers.value.includes('parcel')) { lastShown = true; scene.value = 'last'; }
  sound.ambience(true);
}

/** Nothing in the hand any more: lean back, so the form is in sight again. */
function watchHands() {
  effect(() => { if (!openPapers.value.length && !unpacking.value) lean.value = 'right'; });
}

let wired = false;
export function wire() {
  if (wired) return;
  wired = true;
  watchTube(); watchOffers(); watchEpilogue(); watchRewards(); watchVerdict(); watchHands();
  effect(() => sound.setMuted(muted.value));
  effect(() => { const r = radio.value; if (scene.peek() === 'desk') sound.radio(r); });
  window.setInterval(() => {
    if (document.visibilityState !== 'visible' || (act.value !== 'one' && act.value !== 'two')) return;
    seconds.value++;
    if (seconds.value % 15 === 0) save();
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented || act.value === 'title') return;
    if (scene.value !== 'desk' || certificate.value) return;
    if (reading.value) { putMessageAway(); return; }
    const top = openPapers.value[openPapers.value.length - 1];
    if (top) putBack(top);
  });
}

/* Closing is a movement first and a fact afterwards. */
export const leaving = signal<Partial<Record<PaperId, 'desk' | 'form'>>>({});
export function putBack(p: PaperId, to: 'desk' | 'form' = 'desk') {
  if (leaving.value[p]) return;
  sound.play(to === 'form' ? 'attach' : 'paperDown');
  leaving.value = { ...leaving.value, [p]: to };
  window.setTimeout(() => {
    const { [p]: _, ...rest } = leaving.value;
    leaving.value = rest;
    closePaper(p);
  }, still.value ? 0 : 360);
}
