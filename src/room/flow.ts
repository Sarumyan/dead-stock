/* What happens between the moments: the tube, the lamp going out, the endings. Only the room knows these. */
import { batch, signal, effect, computed, untracked } from '@preact/signals';
import type { Box, Mail, PaperId } from '../types';
import {
  act, askBenno, benno, box, closePaper, flipLamp, hesitate, hints, interrupt, lampOn, mailLog, mollSigns, muted, newReward,
  offer, openMail, openPaper, openPapers, papers, pipe, radio, receiveParcel, resume, save, seconds, signFalse, signedWrong, doubted, start, verdict,
} from '../state';
import type { RewardId } from '../story/rewards';
import { TUBE_ARRIVES_MS, sound } from '../audio/sound';
import { closeWindows } from '../computer/Computer';
import { geo, still } from './geo';

export type Scene = 'desk' | 'credits' | 'lines' | 'last';
export const scene = signal<Scene>('desk');
/** Around the false ending. 'falling': the lamp has gone out and it only gets darker. 'dark': after the thump, nothing but
    the capsule. 'lamp': the lamp is on again, the screen not yet. */
export const night = signal<null | 'falling' | 'dark' | 'lamp'>(null);
/** The signed sheet is going, the dimming behind it stays. The screen behind it is already dark. */
export const parting = signal(false);
export const screenDead = computed(() => scene.value === 'credits' || night.value !== null || parting.value);
export type Tab = 'computer' | 'papers' | 'form';
export const tab = signal<Tab>('form');

/** The box the player may know about. While the first certificate waits there is no seventh question,
    or nobody would believe the ending. After it, Benno is the one who says that the case is open again. */
export const openBox = computed<Box | null>(() => {
  const b = box.value;
  if (!b) return null;
  if (act.value === 'two' && b.number === 7 && !hasRead('thump')) return null;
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
/** Opened and put away again. */
const hasRead = (id: string) => mailLog.value.some((m) => m.id === id) && !(reading.value?.fresh && reading.value.list[0].id === id);
/** Papers that have just come out of a capsule and are still in the air. */
export const falling = signal<PaperId[]>([]);
export const bennoBusy = signal(false);

/** Post that the story is waiting for goes before everything that has not been read yet. */
const FIRST = ['afterB6', 'thump', 'reopened', 'mollSigned', 'afterCard', 'casimirLast'];
const rank = (m: Mail) => { const i = FIRST.indexOf(m.id); return i < 0 ? FIRST.length : i; };
const inOrder = (list: Mail[]) => [...list].sort((a, b) => rank(a) - rank(b));
function watchOrder() {
  effect(() => {
    const now = pipe.value;
    const want = inOrder(now);
    if (want.some((m, i) => m !== now[i])) pipe.value = want;
  });
  /* An older capsule goes back up to make room for her, or for Benno's answer. It comes again afterwards.
     An answer to a box that has been filled in the meantime does not come any more. */
  effect(() => {
    const now = openBox.value?.id;
    const old = (m: Mail) => !now || !(m.id.startsWith(`hint-${now}-`) || m.id.startsWith(`hint-${now}.`));
    if (hintPost.value.some(old)) hintPost.value = hintPost.value.filter((m) => !old(m));
    const c = capsule.value, first = pipe.value[0];
    if (!c || night.value) return;
    if (c.hint ? !old(c.mail) : !(hintPost.value.length || (first && c.mail.id !== first.id && rank(first) < FIRST.length))) return;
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
function watchTube() {
  effect(() => {
    const next = nextPost.value;
    const free = !certificate.value && !night.value && !capsule.value && !flying.value && !reading.value && scene.value === 'desk' && act.value !== 'title' && act.value !== 'falseEnding';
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
  const r = reading.value;
  if (!r) return;
  reading.value = null;
  sound.play('paper');
  /* On a phone the papers that came with it lie on another page. */
  if (r.fresh && r.list[r.at].papers?.length && geo.peek().phone) tab.value = 'papers';
}

/** Everything that can be read again: the post, and Benno's notes for this box. */
export const oldMessages = computed<Mail[]>(() => {
  const b = openBox.value;
  const waiting = new Set(hintPost.value.map((m) => m.id));
  const notes = b ? [[b.id, b.hints] as const, ...Object.entries(b.hintsFor ?? {}).map(([s, h]) => [`${b.id}.${s}`, h] as const)] : [];
  return [...mailLog.value, ...notes.flatMap(([key, list]) => list.slice(0, hints.value[key] ?? 0).map((t, i) => note(key, i, t))).filter((m) => !waiting.has(m.id))];
});
const note = (key: string, i: number, text: string): Mail => ({ id: `hint-${key}-${i}`, from: 'benno', text: [text] });
export function readOld() {
  const list = oldMessages.value;
  if (list.length) { sound.play('paper'); reading.value = { list, at: list.length - 1, fresh: false }; }
}

export function writeToBenno() {
  const b = openBox.value, key = benno.value?.key;
  if (!b || !key || bennoBusy.value) return;
  const text = askBenno();
  if (!text) return;
  const n = hints.value[key] ?? 1;
  bennoBusy.value = true;
  if (!capsule.value) { flying.value = 'out'; later(900, () => { if (flying.value === 'out') flying.value = null; }); }
  sound.play('capsuleSend');
  later(3400, () => {
    bennoBusy.value = false;
    /* The box may have been filled while he was writing. Then he keeps it to himself. */
    if (box.value?.id === b.id) hintPost.value = [...hintPost.value, note(key, n - 1, text)];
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

/** The ink is dry, the clerk's or Mrs Moll's. The lamp goes out, and it looks like the end. From here on it only gets darker. */
export function goodNight(by: 'clerk' | 'moll') {
  parting.value = true;
  later(420, () => batch(() => {
    night.value = 'falling';
    lampOn.value = false;
    sound.play('lampOff');
    /* The credits bring their own music. */
    radio.value = false;
    capsule.value = null;
    if (by === 'moll') mollSigns(); else signFalse();
    verdict.value = null;
  }));
  later(1200, () => { scene.value = 'credits'; sound.ambience(false); });
  /* Only when the credits have covered it, or the room would become lighter again. */
  later(2700, () => { certificate.value = null; parting.value = false; });
}
/** In the middle of the last line. */
export function thump() {
  sound.play('tubeThump');
  sound.radio(false);
}
export const DAWN = { fade: 600, hold: 1500, screen: 500 };
/** After the thump: the dark room with nothing to see but the capsule, then the lamp, then the screen. */
export function lightAgain() {
  sound.ambience(true);
  batch(() => {
    interrupt();
    /* Whatever else is waiting: what thumped was Benno. */
    pipe.value = inOrder(pipe.value);
    lampOn.value = false;
    capsule.value = nextPost.value;
    tab.value = 'form';
    night.value = 'dark';
    scene.value = 'desk';
  });
  later(DAWN.fade + DAWN.hold, () => batch(() => { lampOn.value = true; night.value = 'lamp'; sound.play('lampOn'); }));
  later(DAWN.fade + DAWN.hold + DAWN.screen, () => { night.value = null; });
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
  /* The lamps are changed while nobody can see it, and the brown paper stays on the desk. */
  later(1300, () => batch(() => { receiveParcel(); lampOn.value = false; }));
  later(1900, () => { lampOn.value = true; sound.play('lampOn'); });
  later(3800, () => { openPaper('parcel'); sound.play('paper'); unpacking.value = false; });
}

/* ---------- desk ---------- */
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
/** Height of the empty lines on the form. */
export const ruledRoom = signal(0);
/** The slip that lies there now: on the empty lines of the form or, where there are none, on the desk. */
export const given = signal<{ id: RewardId; at: 'form' | 'desk' } | null>(null);
export const SLIP_H = 74;
function watchRewards() {
  effect(() => {
    const r = newReward.value;
    if (!r) return;
    untracked(() => { stamps.value = [...stamps.value, r]; });
    newReward.value = null;
  });
  /* Nothing is given out while something else is being said. After the false ending Mrs Moll speaks first. */
  effect(() => {
    if (!stamps.value.length || given.value || scene.value !== 'desk' || certificate.value || night.value || reading.value) return;
    if (act.value === 'two' && (signedWrong.value || doubted.value) && !hasRead('reopened') && !hasRead('mollSigned')) return;
    const at = ruledRoom.value >= SLIP_H ? 'form' : 'desk';
    if (geo.value.phone && tab.value !== (at === 'form' ? 'form' : 'papers')) return;
    /* On the desk it would lie on the buttons of an open paper. */
    if (at === 'desk' && openPapers.value.length) return;
    given.value = { id: stamps.value[0], at };
    sound.play('reward');
    later(6500, () => batch(() => { given.value = null; stamps.value = stamps.value.slice(1); }));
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
      /* On a phone the letter would open behind the computer. */
      if (v.box === 'b11') { if (geo.value.phone) tab.value = 'papers'; return; }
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
  linesRead.value = false; lastShown = false; stamps.value = []; given.value = null; night.value = null; parting.value = false; ghost.value = null; overForm.value = false; scene.value = 'desk'; tab.value = 'form';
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


let wired = false;
export function wire() {
  if (wired) return;
  wired = true;
  watchOrder(); watchTube(); watchOffers(); watchEpilogue(); watchRewards(); watchVerdict();
  effect(() => sound.setMuted(muted.value));
  effect(() => {
    const r = radio.value;
    if (act.peek() === 'title') return;
    if (scene.peek() === 'desk') sound.radio(r);
  });
  window.setInterval(() => {
    if (document.visibilityState !== 'visible' || (act.value !== 'one' && act.value !== 'two')) return;
    seconds.value++;
    if (seconds.value % 15 === 0) save(true);
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(true); });
  /* A paper that has the focus rises above its neighbours, but it must not cover them once the mouse is moving. */
  const hand = (by: 'keys' | 'mouse') => () => { if (document.documentElement.dataset.by !== by) document.documentElement.dataset.by = by; };
  window.addEventListener('keydown', hand('keys'), true);
  window.addEventListener('pointermove', hand('mouse'), { passive: true });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented || act.value === 'title') return;
    if (scene.value !== 'desk' || certificate.value) return;
    /* One press puts one thing away: the computer leaves a used Escape alone. */
    if (putOneAway()) e.preventDefault();
  });
}

/** Puts the uppermost message or paper away, if there is one. Escape does it, and a click on the empty desk. */
export function putOneAway(): boolean {
  if (reading.value) { putMessageAway(); return true; }
  const top = openPapers.value.filter((p) => !leaving.value[p]).pop();
  if (top) putBack(top);
  return !!top;
}

/* A paper can also be carried to the form. */
export const overForm = signal(false);
export const ghost = signal<{ id: PaperId; x: number; y: number } | null>(null);
export function aboveForm(x: number, y: number) {
  const { form: f, phone } = geo.peek();
  return !phone && !!openBox.peek() && x > f.x && x < f.x + f.w && y > f.y && y < f.y + f.h;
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
