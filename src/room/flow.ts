/* What happens between the moments: the tube, the lamp going out, the endings. Only the room knows these. */
import { signal, effect, computed, untracked } from '@preact/signals';
import type { Box, Mail, PaperId } from '../types';
import {
  act, askBenno, box, closePaper, flipLamp, hesitate, hints, interrupt, lampOn, mailLog, mollSigns, muted, newReward,
  offer, openMail, openPaper, openPapers, papers, pipe, radio, receiveParcel, resume, save, seconds, signFalse, start, verdict,
} from '../state';
import type { RewardId } from '../story/rewards';
import { TUBE_ARRIVES_MS, sound } from '../audio/sound';
import { closeWindows } from '../computer/Computer';
import { still } from './geo';

export type Scene = 'desk' | 'credits' | 'lines' | 'last';
export const scene = signal<Scene>('desk');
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

/** Post that the story is waiting for goes before everything that has not been read yet. */
const FIRST = ['afterB6', 'thump', 'reopened', 'mollSigned', 'afterCard', 'casimirLast'];
const rank = (m: Mail) => { const i = FIRST.indexOf(m.id); return i < 0 ? FIRST.length : i; };
function watchOrder() {
  effect(() => {
    const now = pipe.value;
    const want = [...now].sort((a, b) => rank(a) - rank(b));
    if (want.some((m, i) => m !== now[i])) pipe.value = want;
  });
  /* An older capsule goes back up to make room for her. It comes again afterwards. */
  effect(() => {
    const c = capsule.value, first = pipe.value[0];
    if (!c || !first || c.mail.id === first.id || rank(first) === FIRST.length || (c.hint && first.id === 'thump')) return;
    capsule.value = null;
    flying.value = 'out';
    later(900, () => { if (flying.value === 'out') flying.value = null; });
  });
}
/** The note that has to be read before a certificate comes. */
export const herNote = computed(() => {
  const id = offer.value === 'false' ? 'afterB6' : offer.value === 'true' ? 'afterCard' : null;
  return id && !mailLog.value.some((m) => m.id === id) ? id : null;
});

export const nextPost = computed<Post | null>(() => {
  if (hintPost.value.length && !herNote.value) return { mail: hintPost.value[0], hint: true };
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
function watchTube() {
  effect(() => {
    const next = nextPost.value;
    const free = !certificate.value && !capsule.value && !flying.value && !reading.value && scene.value === 'desk' && act.value !== 'title' && act.value !== 'falseEnding';
    if (arriving) { drop(arriving); arriving = 0; }
    if (!next || !free) return;
    const go = () => {
      arriving = 0;
      if (still.peek()) { land(next); return; }
      flying.value = 'in';
      sound.play('tubeWhoosh');
      later(TUBE_ARRIVES_MS, () => land(untracked(() => nextPost.value) ?? next));
    };
    arriving = later(next.hint ? 400 : mailLog.peek().length ? 2200 : 1400, go);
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

function watchOffers() {
  let t = 0;
  effect(() => {
    const o = offer.value;
    /* Mrs Moll's note comes first, and the certificate as soon as it has been put away. Other post can wait. */
    const ready = !herNote.value && !reading.value && !flying.value && scene.value === 'desk' && !(o === 'true' && openPapers.value.includes('letter'));
    if (t) { drop(t); t = 0; }
    if (o === 'none') { certAside.value = false; return; }
    if (certificate.peek() === o || !ready || certAside.value) return;
    t = later(1200, () => { closeWindows(); certificate.value = o; asked.value = false; sound.play('paperDown'); });
  });
}

/** "Not yet": Mrs Moll asks why, and the certificate waits for one of two answers. */
export function notYet() {
  if (asked.value) return;
  hesitate();
  asked.value = true;
}

/** The ink is dry, the clerk's or Mrs Moll's. The lamp goes out, and it looks like the end. */
export function goodNight(by: 'clerk' | 'moll') {
  lampOn.value = false;
  sound.play('lampOff');
  /* The credits bring their own music. */
  radio.value = false;
  /* Signing empties the tube, but there may be papers in what has not been read. */
  const unread = pipe.value;
  capsule.value = null;
  if (by === 'moll') mollSigns(); else signFalse();
  pipe.value = unread;
  save();
  verdict.value = null;
  scene.value = 'credits';
  certificate.value = null;
  sound.ambience(false);
}
/** In the middle of the last line. */
export function thump() {
  sound.play('tubeThump');
  sound.radio(false);
}
export function lightAgain() {
  sound.play('lampOn');
  sound.ambience(true);
  if (radio.value) sound.radio(true);
  interrupt();
  capsule.value = nextPost.value;
  tab.value = 'form';
 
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
const RADIO = 'dead-stock-radio';
const radioWasOn = () => { try { return localStorage.getItem(RADIO) === '1'; } catch { return false; } };
export function switchRadio() {
  radio.value = !radio.value;
  sound.play('key');
}
/** The floppy disk is in the player's hand. */
export const carrying = signal(false);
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
  leaving.value = {}; carrying.value = false;
  linesRead.value = false; lastShown = false; stamps.value = []; busy = false; scene.value = 'desk'; tab.value = 'form';
}
export function begin(fromSave: boolean) {
  clean();
  sound.unlock();
  const wasMuted = muted.value;
  if (fromSave) resume(); else start();
  muted.value = wasMuted;
  if (fromSave && act.value === 'epilogue' && papers.value.includes('parcel')) { lastShown = true; scene.value = 'last'; }
  radio.value = fromSave && radioWasOn();
  sound.ambience(true);
}


let wired = false;
export function wire() {
  if (wired) return;
  wired = true;
  watchOrder(); watchTube(); watchOffers(); watchEpilogue(); watchRewards(); watchVerdict();
  effect(() => sound.setMuted(muted.value));
  effect(() => {
    const r = radio.value;
    if (act.peek() === 'title') return;
    try { localStorage.setItem(RADIO, r ? '1' : '0'); } catch { /* then only until the page closes */ }
    if (scene.peek() === 'desk') sound.radio(r);
  });
  window.setInterval(() => {
    if (document.visibilityState !== 'visible' || (act.value !== 'one' && act.value !== 'two')) return;
    seconds.value++;
    if (seconds.value % 15 === 0) save();
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
  /* A paper that has the focus rises above its neighbours, but it must not cover them once the mouse is moving. */
  const hand = (by: 'keys' | 'mouse') => () => { if (document.documentElement.dataset.by !== by) document.documentElement.dataset.by = by; };
  window.addEventListener('keydown', hand('keys'), true);
  window.addEventListener('pointermove', hand('mouse'), { passive: true });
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
