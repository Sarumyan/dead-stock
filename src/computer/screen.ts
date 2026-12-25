/* What the screen remembers that the story does not need to know. */
import { computed, effect, signal } from '@preact/signals';
import type { QueryOutcome, Verdict } from '../types';
import { disk, act, ask, attachResult, box, current, diskWaiting, draft, exhibits, history, mailLog, manualPage, offer, openPapers, outcome, slotKey, verdict } from '../state';
import { MANUAL } from '../story/machine';
import { sound } from '../audio/sound';

export type Panel = 'none' | 'manual' | 'cards' | 'disk';
export const booted = signal(false);
export const panel = signal<Panel>('none');
/** On a narrow screen the tables hide behind a button. */
export const drawer = signal(false);
/** The list of tables folds into a strip when an answer needs the width. What the player decides with F4 wins,
    until the next game. Remembered on this computer. */
type Choice = 'fold' | 'open' | null;
const WIDE = 'dead-stock-wide';
const remembered = (): Choice => { try { const v = localStorage.getItem(WIDE); return v === 'fold' || v === 'open' ? v : null; } catch { return null; } };
const choice = signal<Choice>(remembered());
function choose(c: Choice) {
  choice.value = c;
  try { if (c) localStorage.setItem(WIDE, c); else localStorage.removeItem(WIDE); } catch { /* then only until the page closes */ }
}
const byItself = signal(false);
const folded = computed(() => choice.value === 'fold' || (!choice.value && byItself.value));
/** An open paper lies over the place of the tables, so then the strip waits. */
export const papersOut = computed(() => openPapers.value.length > 0);
export const broad = computed(() => folded.value && !papersOut.value);
/** The focus must not stay in a list that has just gone. */
const leaveTables = () => { if (folded.value && document.activeElement?.closest('.dc-tables')) backToEditor(); };
export function toggleWide() {
  if (papersOut.value) return;
  choose(folded.value ? 'open' : 'fold');
  leaveTables();
}
/** An answer wants more width than it has. */
export function makeRoom() { byItself.value = true; leaveTables(); }
/** A question begins: the names are needed again. */
export function bringTables() { byItself.value = false; }
/** The strip has been pressed. */
export function unfold() {
  byItself.value = false;
  if (choice.value === 'fold') choose(null);
  setTimeout(() => document.querySelector<HTMLElement>('.dc-tree [tabindex="0"]')?.focus());
}
/** The question has been asked and nobody is working on it: a long one gives some of its room to the rows. */
export const settled = signal(false);
/** Mrs Moll's answer to the last attachment, kept while the same result is on the screen. */
export const reply = signal<(Verdict & { place: string; of: QueryOutcome }) | null>(null);
/** Columns that lie to the right of the visible part, and the way there. */
export const beyond = signal<{ more: number; go(): void } | null>(null);
/** The last real answer, so that an error does not take it away. */
export const kept = signal<Extract<QueryOutcome, { ok: true }> | null>(null);

type EditorHandle = {
  focus(): void;
  /** A name or a value, at the cursor, with the spaces and commas a person would type. */
  insert(text: string, kind: 'table' | 'column' | 'value'): void;
  replace(text: string): void;
  mark(word: string | null): void;
  /** Show the beginning again. */
  top(): void;
  /** Put the list of suggestions away. */
  hush(): void;
};
let handle: EditorHandle | null = null;
let wanted = false;
export const setHandle = (h: EditorHandle | null) => { handle = h; if (h && wanted) { wanted = false; h.focus(); } };
export const editor = () => handle;

/** A finger does not want the keyboard to jump up unasked. */
const touch = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
export const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const backToEditor = () => {
  if (touch()) return;
  // At once, so that no letter is lost, and again when a window that lay over it has gone.
  if (handle) { handle.focus(); requestAnimationFrame(() => handle?.focus()); } else wanted = true;
};

/** What the form can take now. A box from the second half must never show before the case is opened again,
    and it is Benno's letter that opens it. */
export const wants = computed<'box' | 'sign' | 'nothing'>(() => {
  if (offer.value === 'false' || act.value === 'falseEnding') return 'sign';
  if (!box.value) return 'nothing';
  if (box.value.number > 6 && act.value !== 'two') return 'sign';
  if (box.value.number === 7 && !mailLog.value.some((m) => m.id === 'thump')) return 'sign';
  return 'box';
});
/** The box still waits for something that this program can give. */
export const fits = computed(() => wants.value === 'box' && box.value.slots.some((s) => s.kind === 'result' && !exhibits.value[slotKey(box.value.id, s.id)]));

/* ---------- asking ---------- */
let place: number | null = null;
let unsent = '';

export function run() {
  const text = draft.value;
  handle?.hush();
  // Nothing was asked, so there is nothing to complain about either.
  if (!text.trim()) { if (!dismiss()) backToEditor(); return; }
  panel.value = 'none';
  drawer.value = false;
  place = null;
  reply.value = null;
  sound.play('run');
  const out = ask(text);
  if (!out) return;
  sound.play(out.ok ? 'rows' : 'error');
  handle?.mark(out.ok ? null : culprit(out.raw));
  settled.value = true;
  if (out.ok) handle?.top();
}

/** The word SQLite complained about, so that the editor can underline it. */
function culprit(raw: string): string | null {
  const m = /near "([^"]+)"|no such (?:column|table|function): ([\w.]+)|ambiguous column name: ([\w.]+)|misuse of aggregate(?: function)?:? (\w+)/i.exec(raw);
  return m ? m[1] ?? m[2] ?? m[3] ?? m[4] : null;
}

export function recall(step: -1 | 1) {
  const list = history.value;
  if (!list.length) return;
  if (place === null) {
    if (step === 1) return;
    unsent = draft.value;
    place = list.length;
    // The newest question is usually the one still standing there.
    if (list[place - 1] === unsent.trim()) place--;
  }
  place = Math.max(0, place + step);
  if (place >= list.length) { place = null; handle?.replace(unsent); } else handle?.replace(list[place]);
}

/** After an error: put the last answer back, so that it can still be attached. False if there was no error. */
export function dismiss(): boolean {
  const o = outcome.value;
  if (!o || o.ok) return false;
  outcome.value = kept.value;
  handle?.mark(null);
  backToEditor();
  return true;
}

export function attach() {
  const o = outcome.value;
  if (!o || !o.ok || wants.value !== 'box') return;
  const b = box.value;
  const slot = b.slots.find((s) => s.kind === 'result' && !exhibits.value[slotKey(b.id, s.id)]);
  const v = attachResult();
  if (!v) return;
  sound.play('attach');
  // Box 8 has two places. It is filled when both are.
  const whole = b.slots.every((s) => exhibits.value[slotKey(b.id, s.id)]);
  const place = !v.ok ? `box ${b.number}: not yet.`
    : whole || !slot ? `box ${b.number}: filled.`
    : `box ${b.number}, ${slot.label[0].toLowerCase()}${slot.label.slice(1)}: accepted.`;
  reply.value = { ...v, place, of: o };
}

/** Puts a ready question in the editor. What stood there is kept among the earlier ones. */
export function hand(sql: string) {
  const old = draft.value.trim();
  if (old && history.value[history.value.length - 1] !== old) history.value = [...history.value.slice(-99), old];
  place = null;
  panel.value = 'none';
  handle?.replace(sql);
  backToEditor();
}

/* ---------- windows ---------- */
export const pages = (withDisk: boolean) => MANUAL.filter((p) => withDisk || p.id !== 'cards');

/** Opens the manual, at a page if one is given. The form may call this too. */
/** Nothing takes the window away while the disk is being read, or the disk would be lost. */
const reading = () => panel.value === 'disk' && !disk.value;
export function openManual(page?: string) {
  if (reading()) return;
  if (page) manualPage.value = page;
  booted.value = true;
  panel.value = 'manual';
  sound.play('paperFlip');
}
export function openCards() {
  if (reading()) return;
  booted.value = true;
  panel.value = 'cards';
  sound.play('card');
}
export function openDisk() {
  if (!diskWaiting.value) return;
  booted.value = true;
  diskLeft.value = true;
  panel.value = 'disk';
}
/** The disk is on its way: nothing on the screen may say that it lies on the desk. */
export const diskLeft = signal(false);
export const diskLeaves = () => { diskLeft.value = true; };
let slotHand: (() => void) | null = null;
/** The room tells how a hand puts the disk into the real slot. */
export const diskHand = (f: (() => void) | null) => { slotHand = f; };
export const wishDisk = () => { if (slotHand) slotHand(); else openDisk(); };
export function closePanel() {
  panel.value = 'none';
  backToEditor();
}

/** For the room: puts every window away and leaves the focus alone. */
export function closeWindows() {
  panel.value = 'none';
  drawer.value = false;
}
// The letter has come out of the card file: the file has done its work.
effect(() => { if ((offer.value === 'true' || act.value === 'epilogue') && panel.peek() === 'cards') closeWindows(); });

/** Beside her last letter the screen is quiet: no old question, no old answer. */
let letter = false;
effect(() => {
  const now = offer.value === 'true';
  if (now && !letter) { draft.value = ''; outcome.value = null; place = null; unsent = ''; byItself.value = false; }
  letter = now;
});

/** The manual follows the form: a new box turns it to the page that helps there. */
let lastBox = current.peek();
effect(() => {
  const now = current.value;
  if (now === lastBox) return;
  lastBox = now;
  const b = box.peek();
  if (b) manualPage.value = b.manual;
});
effect(() => {
  const o = outcome.value;
  if (!o) kept.value = null;
  else if (o.ok) kept.value = o;
});
// Mrs Moll's reply leaves when something newer has been said, or when the player moves on.
effect(() => { void verdict.value; void mailLog.value; void act.value; reply.value = null; });
effect(() => { void draft.value; if (reply.peek()?.ok) reply.value = null; });
// A new game, also one begun from the last page of the old one: nothing asked and nothing received yet.
effect(() => {
  if (act.value !== 'title' && (mailLog.value.length || history.value.length)) return;
  // The page also stands on the title before an old game goes on, and that game keeps its choice.
  if (act.value !== 'title') choose(null);
  byItself.value = false; diskLeft.value = false;
  booted.value = false; closeWindows(); reply.value = null; settled.value = false; place = null; unsent = ''; wanted = false;
});
