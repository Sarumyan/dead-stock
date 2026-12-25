/* What the screen remembers that the story does not need to know. */
import { computed, effect, signal } from '@preact/signals';
import type { QueryOutcome, Verdict } from '../types';
import { act, ask, attachResult, box, current, diskWaiting, draft, exhibits, history, mailLog, manualPage, offer, openPapers, outcome, slotKey, verdict } from '../state';
import { MANUAL } from '../story/machine';
import { sound } from '../audio/sound';

export type Panel = 'none' | 'manual' | 'cards' | 'disk';
export const booted = signal(false);
export const panel = signal<Panel>('none');
/** On a narrow screen the tables hide behind a button. */
export const drawer = signal(false);
/** The answer has the whole width and the tables are put away. Remembered on this computer. */
const WIDE = 'dead-stock-wide';
const wasWide = () => { try { return localStorage.getItem(WIDE) === '1'; } catch { return false; } };
export const wide = signal(wasWide());
/** An open paper lies over the place of the tables, so then the wide view waits. The setting stays as it was. */
export const papersOut = computed(() => openPapers.value.length > 0);
export const broad = computed(() => wide.value && !papersOut.value);
export function toggleWide() {
  if (papersOut.value) return;
  wide.value = !wide.value;
  try { localStorage.setItem(WIDE, wide.value ? '1' : '0'); } catch { /* then only until the page closes */ }
  // The focus may have been in the pane that has just gone, or on a button that has changed.
  if (wide.value && document.activeElement?.closest('.dc-tables')) backToEditor();
}
/** The question has been asked and nobody is working on it: a long one gives some of its room to the rows. */
export const settled = signal(false);
/** Mrs Moll's answer to the last attachment, kept while the same result is on the screen. */
export const reply = signal<(Verdict & { head: string; of: QueryOutcome }) | null>(null);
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
  if (handle) requestAnimationFrame(() => handle?.focus()); else wanted = true;
};

/** What the form can take now. A box from the second half must never show before the case is opened again. */
export const wants = computed<'box' | 'sign' | 'nothing'>(() => {
  if (offer.value === 'false' || act.value === 'falseEnding') return 'sign';
  if (!box.value) return 'nothing';
  return act.value !== 'two' && box.value.number > 6 ? 'sign' : 'box';
});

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
  const head = !v.ok ? `box ${b.number}: not yet.`
    : whole || !slot ? `box ${b.number}: filled.`
    : `box ${b.number}, ${slot.label[0].toLowerCase()}${slot.label.slice(1)}: accepted.`;
  reply.value = { ...v, head: `Mrs Moll, ${head}`, of: o };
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
export function openManual(page?: string) {
  if (page) manualPage.value = page;
  booted.value = true;
  panel.value = 'manual';
  sound.play('paperFlip');
}
export function openCards() {
  booted.value = true;
  panel.value = 'cards';
  sound.play('card');
}
export function openDisk() {
  if (!diskWaiting.value) return;
  booted.value = true;
  panel.value = 'disk';
}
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
  booted.value = false; closeWindows(); reply.value = null; settled.value = false; place = null; unsent = ''; wanted = false;
});
