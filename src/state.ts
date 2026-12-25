import { signal, computed, batch } from '@preact/signals';
import type { Act, BoxId, Mail, PaperId, QueryOutcome, QueryResult, Verdict } from './types';
import type { Office } from './db/contract';
import { BOXES, CARD, TOTAL, boxById, judgePaper, judgeResult } from './story/boxes';
import { AFTER_BOX, MAIL, START_PAPERS } from './story/mail';
import { CARD_FILE, FORGERY, SMALL_TALK } from './story/machine';
import { FALSE_CERT, TRUE_CERT } from './story/endings';
import type { RewardId } from './story/rewards';
import { isMonthlyCheck, rewardsFor } from './story/detect';

export interface Exhibit { kind: 'result' | 'paper' | 'card'; sql?: string; result?: QueryResult; paper?: PaperId; code?: string }
export interface Spoken { box: BoxId | 'form'; ok: boolean; say: string; at: number }
export type Offer = 'none' | 'false' | 'true';

const KEY = 'dead-stock-save-1';

/* ---------- signals ---------- */
export const act = signal<Act>('title');
export const current = signal<number>(0);
export const exhibits = signal<Record<string, Exhibit>>({});
export const papers = signal<PaperId[]>([]);
export const seenPapers = signal<PaperId[]>([]);
export const seenBacks = signal<PaperId[]>([]);
export const openPapers = signal<PaperId[]>([]);
/** Mail waiting in the pipe, and everything already read. */
export const pipe = signal<Mail[]>([]);
export const mailLog = signal<Mail[]>([]);
export const disk = signal(false);
export const outcome = signal<QueryOutcome | null>(null);
export const history = signal<string[]>([]);
export const draft = signal('');
export const verdict = signal<Spoken | null>(null);
/** Notes from Benno, by benno.key. */
export const hints = signal<Record<string, number>>({});
export const rewards = signal<RewardId[]>([]);
export const newReward = signal<RewardId | null>(null);
export const offer = signal<Offer>('none');
export const cardReply = signal<{ code: string; say: string[]; sealed: boolean; open: boolean } | null>(null);
export const lampOn = signal(true);
export const lampGreen = signal(false);
export const muted = signal(false);
export const radio = signal(false);
export const seconds = signal(0);
export const queries = signal(0);
export const signedWrong = signal(false);
/** The player would not sign, so Mrs Moll did. */
export const doubted = signal(false);
export const manualPage = signal('asking');

export const box = computed(() => BOXES[current.value]);
export const allFilled = computed(() => current.value >= BOXES.length);
export const hasSave = signal(false);

let office: Office | null = null;
let lampFlips = 0;
export const setOffice = (o: Office) => { office = o; if (disk.value) o.insertDisk(); };
export const getOffice = () => office;

/* ---------- helpers ---------- */
const add = <T,>(list: T[], item: T) => (list.includes(item) ? list : [...list, item]);
export const slotKey = (b: BoxId, slot: string) => `${b}.${slot}`;

export function speak(b: BoxId | 'form', v: Verdict) {
  verdict.value = { box: b, ...v, at: Date.now() };
}

export function reward(id: RewardId) {
  if (rewards.value.includes(id)) return;
  rewards.value = [...rewards.value, id];
  newReward.value = id;
}

export function send(...ids: string[]) {
  pipe.value = [...pipe.value, ...ids.map((i) => MAIL[i]).filter((m) => !mailLog.value.some((l) => l.id === m.id) && !pipe.value.some((l) => l.id === m.id))];
}

/** Unread letters that the story has overtaken go straight to the old messages. Their papers still land on the desk. */
function overtaken(stale: (m: Mail) => boolean) {
  const gone = pipe.value.filter(stale);
  if (!gone.length) return;
  pipe.value = pipe.value.filter((m) => !stale(m));
  mailLog.value = [...mailLog.value, ...gone];
  for (const m of gone) for (const p of m.papers ?? []) papers.value = add(papers.value, p);
}

/** The player opens the capsule that has arrived. Its papers land on the desk. */
export function openMail(): Mail | undefined {
  const [m, ...rest] = pipe.value;
  if (!m) return undefined;
  batch(() => {
    pipe.value = rest;
    mailLog.value = [...mailLog.value, m];
    for (const p of m.papers ?? []) papers.value = add(papers.value, p);
  });
  save();
  return m;
}

/** The floppy arrives with Benno's capsule; the player puts it into the computer. */
export const diskWaiting = computed(() => !disk.value && mailLog.value.some((m) => m.disk));
export function insertDisk() {
  if (disk.value) return;
  office?.insertDisk();
  disk.value = true;
  save();
}

/* ---------- the computer ---------- */
export function ask(sql: string): QueryOutcome | null {
  const text = sql.trim();
  if (!text || !office) return null;
  if (history.value[history.value.length - 1] !== text) history.value = [...history.value.slice(-99), text];
  const talk = SMALL_TALK.find((t) => t.test.test(text));
  const forged = FORGERY.find((t) => t.test.test(text));
  let out: QueryOutcome;
  if (talk) {
    out = { ok: false, message: talk.say, raw: '', quip: 'talk' };
    if (/^\s*(please|pls|thank)/i.test(text)) reward('polite');
  } else if (forged) {
    out = { ok: false, message: forged.say, raw: '', quip: 'forgery' };
    if (!/^\s*(pragma|attach|detach|vacuum|begin|commit|rollback)/i.test(text)) reward('forger');
  } else {
    out = office.run(text);
    queries.value++;
    if (out.ok) {
      for (const r of rewardsFor(out.result, office.index)) reward(r);
      if (isMonthlyCheck(text, out.result)) reward('everyMonth');
    }
  }
  outcome.value = out;
  save();
  return out;
}

/* ---------- Form 9 ---------- */
function fill(b: BoxId, slot: string, e: Exhibit) {
  exhibits.value = { ...exhibits.value, [slotKey(b, slot)]: e };
  const spec = boxById(b);
  if (spec.slots.every((s) => exhibits.value[slotKey(b, s.id)])) {
    current.value++;
    if (b === 'b11') overtaken(() => true);
    send(...(AFTER_BOX[b] ?? []));
    if (b === 'b6') offer.value = 'false';
    if (b === 'b11') { papers.value = add(papers.value, 'letter'); openPaper('letter'); offer.value = 'true'; }
  }
}

const blocked = () => allFilled.value || offer.value === 'false' || act.value === 'falseEnding';

export function attachResult(): Verdict | null {
  const o = outcome.value;
  if (!o || !o.ok || !office || blocked()) return null;
  const b = box.value;
  const slot = b.slots.find((s) => s.kind === 'result' && !exhibits.value[slotKey(b.id, s.id)]);
  let v: Verdict;
  if (!slot) {
    v = { ok: false, say: b.slots[0].kind === 'card' ? 'This box wants a card, not a list. The card file is under F3.' : 'This box wants a paper from the desk, not a list from the computer.' };
  } else {
    v = judgeResult(b.id, o.result, office.index);
  }
  batch(() => {
    speak(b.id, v);
    if (v.ok && slot) {
      if (!/\bfrom\b/i.test(o.result.sql)) reward('byHeart');
      const small = { ...o.result, rows: o.result.rows.slice(0, 12) };
      fill(b.id, slot.id, { kind: 'result', sql: o.result.sql, result: small });
    }
  });
  save();
  return v;
}

export function attachPaper(p: PaperId): Verdict | null {
  if (blocked()) return null;
  const b = box.value;
  const slot = b.slots.find((s) => s.kind === 'paper' && !exhibits.value[slotKey(b.id, s.id)]);
  const v: Verdict = slot
    ? judgePaper(b.id, p, seenBacks.value.includes(p))
    : { ok: false, say: b.slots[0].kind === 'card' ? 'Not a paper this time. A card, from the computer.' : 'A paper is only a paper. This box wants to see it in the books, from the computer.' };
  batch(() => {
    speak(b.id, v);
    if (v.ok && slot) fill(b.id, slot.id, { kind: 'paper', paper: p });
  });
  save();
  return v;
}

/** What Benno would talk about now. He does not go on about the half that is done. */
export const benno = computed(() => {
  const b = box.value;
  if (!b) return null;
  const open = b.slots.filter((s) => !exhibits.value[slotKey(b.id, s.id)]);
  const own = b.slots.length > 1 && open.length === 1 ? b.hintsFor?.[open[0].id] : undefined;
  return own ? { key: slotKey(b.id, open[0].id), hints: own } : { key: b.id as string, hints: b.hints };
});

/** Sends a tube to Benno. Returns the hint, or null when there is nothing to ask. */
export function askBenno(): string | null {
  if (blocked() || !benno.value) return null;
  const b = benno.value;
  const n = Math.min((hints.value[b.key] ?? 0) + 1, 3);
  hints.value = { ...hints.value, [b.key]: n };
  save();
  return b.hints[n - 1];
}

/* ---------- card file ---------- */
export function tryCard(raw: string) {
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^([A-Z]{2})(\d{2})([A-Z]{2})$/, '$1-$2-$3');
  const say = (...s: string[]) => { cardReply.value = { code, say: s, sealed: false, open: false }; };
  if (!/^[A-Z]{2}-\d{2}-[A-Z]{2}$/.test(code)) return say(CARD_FILE.shape);
  // Before its box, every walnut card gets the same answer, so that a guess proves nothing.
  if (code.startsWith('WA-00-') && box.value && box.value.id !== 'b11') return say(CARD_FILE.early);
  if (code === CARD) {
    if (allFilled.value) return say(CARD_FILE.open);
    cardReply.value = { code, say: CARD_FILE.sealed, sealed: true, open: false };
    return;
  }
  const [goods, weight, who] = code.split('-');
  if (goods === 'WA') {
    if (weight === '40') return say(CARD_FILE.forty);
    if (weight === '31') return say(CARD_FILE.thirtyone);
    if (weight === '00') {
      const by: Record<string, string> = { ID: CARD_FILE.dolk, OT: CARD_FILE.olle, VH: CARD_FILE.viktor, PS: CARD_FILE.sorn, RK: CARD_FILE.kask };
      return say(by[who] ?? CARD_FILE.other);
    }
  }
  const found = office?.card(code);
  if (found) return say(CARD_FILE.ordinary.replace('$1', found.filed_on).replace('$2', found.item).replace('$3', String(found.order_no)));
  say(goods[0] === 'W' && goods !== 'WA' ? CARD_FILE.goods : CARD_FILE.none);
}

/** 231,000 and 231 000 and 231000.00 are the same money. */
export const crowns = (raw: string) => Number(raw.trim().replace(/[.,]\d{1,2}$/, '').replace(/[^\d]/g, ''));

export function breakSeal(raw: string): boolean {
  if (box.value?.id !== 'b11' || !cardReply.value?.sealed) return false;
  const n = crowns(raw);
  if (n !== TOTAL) {
    cardReply.value = { code: CARD, say: [n === TOTAL + 640 ? CARD_FILE.sealedSeminar : CARD_FILE.sealedWrong], sealed: true, open: false };
    return false;
  }
  batch(() => {
    cardReply.value = { code: CARD, say: [CARD_FILE.open], sealed: false, open: true };
    speak('b11', { ok: true, say: 'It is open. You read it first.' });
    fill('b11', 'main', { kind: 'card', code: CARD });
  });
  save();
  return true;
}

/* ---------- signing ---------- */
export function signFalse() {
  if (offer.value !== 'false') return;
  batch(() => { offer.value = 'none'; signedWrong.value = true; act.value = 'falseEnding'; openPapers.value = []; });
  save();
}
/** "Not yet": Moll asks why. The player answers with a feeling (mollSigns) or gives in (signFalse). */
export function hesitate() {
  if (offer.value !== 'false') return;
  speak('form', { ok: false, say: FALSE_CERT.whyWait });
}
/** "It is only a feeling." Moll says FALSE_CERT.mollSigns, signs herself, and the false ending runs all the same. */
export function mollSigns() { // unread post stays in the pipe: there may be papers in it
  if (offer.value !== 'false') return;
  batch(() => { offer.value = 'none'; doubted.value = true; act.value = 'falseEnding'; openPapers.value = []; });
  save();
}
/** Benno's capsule, in the middle of the false credits. */
export function interrupt() {
  if (act.value === 'two' || act.value === 'epilogue') return;
  batch(() => {
    offer.value = 'none';
    act.value = 'two';
    lampOn.value = true;
    send('thump', ...(signedWrong.value ? ['reopened'] : doubted.value ? ['mollSigned'] : []));
    if (doubted.value) reward('notYet');
  });
  save();
}
export function signTrue(cause: string, person: string): Verdict {
  if (offer.value !== 'true') return { ok: false, say: 'Not yet.' };
  const c = TRUE_CERT.causes.find((x) => x.id === cause);
  const p = TRUE_CERT.people.find((x) => x.id === person);
  let v: Verdict;
  if (!c || !p) v = { ok: false, say: 'Both lines, please.' };
  else if (cause !== TRUE_CERT.rightCause) v = { ok: false, say: c.say };
  else if (person !== TRUE_CERT.rightPerson) v = { ok: false, say: p.say };
  else v = { ok: true, say: TRUE_CERT.signed };
  batch(() => {
    speak('form', v);
    if (v.ok) {
      offer.value = 'none';
      if (!Object.keys(hints.value).length) reward('ownHand');
      act.value = 'epilogue';
      overtaken(() => true);
      openPapers.value = [];
      send('casimirLast');
    }
  });
  save();
  return v;
}
export function receiveParcel() {
  papers.value = add(papers.value, 'parcel');
  lampGreen.value = true;
  lampOn.value = true;
  save();
}

/* ---------- desk ---------- */
export function openPaper(p: PaperId) {
  openPapers.value = [...openPapers.value.filter((x) => x !== p), p];
  seenPapers.value = add(seenPapers.value, p);
}
export const closePaper = (p: PaperId) => { openPapers.value = openPapers.value.filter((x) => x !== p); };
/** Papers whose back is worth turning (all of them have one). */
export function sawBack(p: PaperId) {
  seenBacks.value = add(seenBacks.value, p);
  const all: PaperId[] = ['appointment', 'cover', 'claim', 'police', 'statements', 'licence', 'murray', 'scale', 'fairclaim', 'clipping', 'register', 'notice', 'deskcard', 'watchman', 'locksmith', 'hospital'];
  if (all.every((x) => seenBacks.value.includes(x))) reward('backs');
  save();
}
export function flipLamp() {
  lampOn.value = !lampOn.value;
  if (++lampFlips >= 8) reward('lampPlay');
}

/* ---------- starting and saving ---------- */
export function start() {
  try { localStorage.removeItem(KEY); } catch { /* private window */ }
  office?.ejectDisk?.();
  batch(() => {
    act.value = 'one'; current.value = 0; exhibits.value = {}; papers.value = [...START_PAPERS];
    seenPapers.value = []; seenBacks.value = []; openPapers.value = []; pipe.value = []; mailLog.value = [];
    disk.value = false; outcome.value = null; history.value = []; draft.value = ''; verdict.value = null; hints.value = {};
    rewards.value = []; newReward.value = null; offer.value = 'none'; cardReply.value = null; lampOn.value = true; lampGreen.value = false;
    seconds.value = 0; queries.value = 0; signedWrong.value = false; doubted.value = false; radio.value = false; manualPage.value = 'asking';
    send('welcome');
  });
  save();
}

const saved = { act, current, exhibits, papers, seenPapers, seenBacks, pipe, mailLog, disk, history, draft, hints, rewards, offer, lampGreen, muted, radio, seconds, queries, signedWrong, doubted, manualPage } as const;

/** Another tab has saved since this one did something. Then only a real step here may write over it. */
let elsewhere = false;
if (typeof window !== 'undefined') window.addEventListener?.('storage', (e) => { if (e.key === KEY && e.newValue) elsewhere = true; });

/** `quiet`: nothing has happened, it is only time to save. */
export function save(quiet = false) {
  if (act.value === 'title' || (quiet && elsewhere)) return;
  elsewhere = false;
  const data: Record<string, unknown> = {};
  for (const [k, s] of Object.entries(saved)) data[k] = s.value;
  try { localStorage.setItem(KEY, JSON.stringify(data)); hasSave.value = true; } catch { /* private window: play on without saving */ }
}

let stored: Record<string, unknown> | null = null;
export function lookForSave() {
  try { stored = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { stored = null; }
  if (!stored || typeof stored !== 'object' || !['one', 'falseEnding', 'two', 'epilogue'].includes(String(stored.act))) stored = null;
  hasSave.value = !!stored;
  if (stored) muted.value = stored.muted === true;
}
export function resume() {
  if (!stored) return start();
  batch(() => {
    for (const [k, s] of Object.entries(saved)) if (stored && k in stored) (s as { value: unknown }).value = stored[k];
    if (act.value === 'falseEnding') { act.value = 'one'; interrupt(); }
  });
  if (disk.value) office?.insertDisk();
}
