import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { openOffice } from '../src/db/engine';
import type { Office } from '../src/db/contract';
import type { PaperId } from '../src/types';
import { CARD_FILE } from '../src/story/machine';

const store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
});

type State = typeof import('../src/state');
let spare: Office;
beforeAll(async () => { spare = await openOffice(); });
beforeEach(() => store.clear());

/** A freshly opened page. Loading state.ts again is what a reload does. */
async function page(office?: Office): Promise<State> {
  vi.resetModules();
  const s = await import('../src/state');
  s.setOffice(office ?? await openOffice());
  s.lookForSave();
  return s;
}

const SAVED = ['act', 'current', 'exhibits', 'papers', 'seenPapers', 'seenBacks', 'pipe', 'mailLog', 'disk', 'history', 'draft', 'hints', 'rewards', 'offer', 'lampGreen', 'queries', 'signedWrong', 'doubted', 'manualPage'] as const;
const snapshot = (s: State) => JSON.parse(JSON.stringify(Object.fromEntries(SAVED.map((k) => [k, s[k].value]))));

const result = (s: State, sql: string, box: string) => {
  const o = s.ask(sql);
  expect(o?.ok, JSON.stringify(o)).toBe(true);
  const v = s.attachResult();
  expect(v?.ok, `${box}: ${v?.say}`).toBe(true);
};
const paper = (s: State, p: PaperId) => {
  expect(s.papers.value).toContain(p);
  s.openPaper(p);
  const v = s.attachPaper(p);
  expect(v?.ok, `${p}: ${v?.say}`).toBe(true);
};
const mail = (s: State, ...ids: string[]) => {
  const got: string[] = [];
  while (s.pipe.value.length) got.push(s.openMail()!.id);
  expect(got).toEqual(ids);
};

interface Step { name: string; go: (s: State) => void; box?: number }
const upToSigning: Step[] = [
  { name: 'reads the welcome', go: (s) => mail(s, 'welcome') },
  { name: 'box 1', box: 1, go: (s) => result(s, "SELECT * FROM orders WHERE item = 'Walnut boards' AND pieces = 100", 'b1') },
  { name: 'box 2', box: 2, go: (s) => { result(s, 'SELECT * FROM weighbridge WHERE order_no = 8377', 'b2'); mail(s, 'afterB2'); } },
  { name: 'box 3', box: 3, go: (s) => { paper(s, 'licence'); mail(s, 'afterB3'); expect(s.papers.value).toEqual(expect.arrayContaining(['murray', 'scale', 'fairclaim'])); expect(s.papers.value).not.toContain('clipping'); } },
  { name: 'box 4', box: 4, go: (s) => { result(s, 'SELECT order_no, SUM(kg_in - kg_out) AS goods FROM weighbridge GROUP BY order_no HAVING goods < 40', 'b4'); mail(s, 'afterB4'); } },
  { name: 'box 5', box: 5, go: (s) => result(s, "SELECT SUM(pieces * unit_price) FROM orders WHERE item = 'Walnut boards'", 'b5') },
  { name: 'box 6', box: 6, go: (s) => { result(s, "SELECT order_no, name FROM orders JOIN staff ON staff.desk = orders.desk WHERE item = 'Walnut boards'", 'b6'); mail(s, 'afterB6'); expect(s.offer.value).toBe('false'); } },
];
const falseEnding: Step[] = [
  {
    name: 'signs the wrong certificate, and the tube thumps', go: (s) => {
      s.signFalse();
      expect(s.act.value).toBe('falseEnding'); expect(s.signedWrong.value).toBe(true); expect(s.pipe.value).toEqual([]);
      s.interrupt();
      expect(s.act.value).toBe('two');
      mail(s, 'thump', 'reopened');
    },
  },
];
const doubting: Step[] = [
  {
    name: 'says "Not yet", and is asked why', go: (s) => {
      s.hesitate();
      expect(s.verdict.value).toMatchObject({ box: 'form', ok: false });
      expect(s.offer.value).toBe('false'); expect(s.act.value).toBe('one');
    },
  },
  {
    name: 'has only a feeling, so Mrs Moll signs, and the tube thumps', go: (s) => {
      s.mollSigns();
      expect(s.act.value).toBe('falseEnding'); expect(s.doubted.value).toBe(true); expect(s.signedWrong.value).toBe(false);
      expect(s.offer.value).toBe('none'); expect(s.rewards.value).not.toContain('notYet');
      s.interrupt();
      expect(s.act.value).toBe('two'); expect(s.rewards.value).toContain('notYet');
      mail(s, 'thump', 'mollSigned');
    },
  },
];
const toTheEnd: Step[] = [
  {
    name: 'puts in the disk', go: (s) => {
      expect(s.getOffice()!.tables().map((t) => t.name)).not.toContain('index_cards');
      expect(s.ask('SELECT * FROM index_cards')!.ok).toBe(false);
      expect(s.diskWaiting.value).toBe(true);
      s.insertDisk();
      expect(s.diskWaiting.value).toBe(false);
      expect(s.getOffice()!.tables().map((t) => t.name)).toContain('index_cards');
    },
  },
  { name: 'box 7', box: 7, go: (s) => { paper(s, 'register'); mail(s, 'sornFound', 'afterB7'); expect(s.papers.value).toContain('clipping'); } },
  { name: 'box 8, in the books', go: (s) => result(s, "SELECT ordered_on, desk, card FROM orders JOIN index_cards USING (order_no) WHERE desk = 'C'", 'b8') },
  { name: 'box 8, on paper, after looking at the back', box: 8, go: (s) => { expect(s.attachPaper('notice')?.ok).toBe(false); s.sawBack('notice'); paper(s, 'notice'); mail(s); } },
  { name: 'box 9', box: 9, go: (s) => { result(s, "SELECT * FROM expenses WHERE paid_to = '7731-905'", 'b9'); mail(s, 'afterB9'); } },
  { name: 'box 10', box: 10, go: (s) => { s.tryCard('WA-00-CH'); expect(s.cardReply.value).toMatchObject({ sealed: false, open: false }); paper(s, 'hospital'); mail(s, 'afterB10'); } },
  {
    name: 'box 11, the card and its question', box: 11, go: (s) => {
      s.tryCard('WA-40-CH'); expect(s.cardReply.value!.say[0]).toMatch(/Forty/);
      s.tryCard('WA-00-ID'); expect(s.cardReply.value!.say[0]).toMatch(/sister/);
      s.tryCard('BR-07-RK'); expect(s.cardReply.value!.say[0]).toMatch(/^Brass rod, 12 mm, order \d{4}, filed 199[78]-\d\d-\d\d\. Everything in order\.$/);
      s.tryCard('ZZ-99-RK'); expect(s.cardReply.value!.say[0]).toBe('No such card.');
      s.tryCard('wa 00 ch'); expect(s.cardReply.value).toMatchObject({ sealed: true, open: false });
      expect(s.breakSeal('84,000')).toBe(false);
      expect(s.cardReply.value).toMatchObject({ say: [CARD_FILE.sealedWrong], sealed: true, open: false });
      // the walnut and the seminar together
      expect(s.breakSeal('231,640')).toBe(false);
      expect(s.cardReply.value).toMatchObject({ say: [CARD_FILE.sealedSeminar], sealed: true, open: false });
      expect(s.breakSeal('231,000 crowns')).toBe(true);
      expect(s.papers.value).toContain('letter'); expect(s.offer.value).toBe('true');
      mail(s, 'afterCard');
    },
  },
  {
    name: 'signs the true certificate', go: (s) => {
      expect(s.signTrue('', '').ok).toBe(false);
      expect(s.signTrue('fire', 'casimir').ok).toBe(false);
      expect(s.signTrue('walnut', 'irma').ok).toBe(false);
      expect(s.act.value).toBe('two');
      expect(s.signTrue('walnut', 'casimir').ok).toBe(true);
      expect(s.act.value).toBe('epilogue'); expect(s.rewards.value).toContain('ownHand');
      mail(s, 'casimirLast');
    },
  },
  { name: 'receives the parcel', go: (s) => { s.receiveParcel(); expect(s.papers.value).toContain('parcel'); expect(s.lampGreen.value).toBe(true); } },
];

const after = (s: State, step: Step) => { if (step.box) { expect(s.current.value, step.name).toBe(step.box); } };

describe('from the first evening to the epilogue', () => {
  it.each([['by way of the false ending', falseEnding], ['by refusing to sign', doubting]])('%s', async (_, middle) => {
    const s = await page();
    s.start();
    for (const step of [...upToSigning, ...middle, ...toTheEnd]) { step.go(s); after(s, step); }
    expect(s.allFilled.value).toBe(true);
  });

  it.each([['the false ending', falseEnding], ['refusing to sign', doubting]])('closing and opening the page after every step, with %s', async (_, middle) => {
    let s = await page();
    s.start();
    for (const step of [...upToSigning, ...middle, ...toTheEnd]) {
      step.go(s); after(s, step);
      const before = snapshot(s);
      s = await page();
      expect(s.hasSave.value).toBe(true);
      s.resume();
      expect(snapshot(s), `after ${step.name}`).toEqual(before);
      expect(s.getOffice()!.tables().some((t) => t.name === 'index_cards')).toBe(s.disk.value);
    }
    expect(s.act.value).toBe('epilogue');
  });

  it('giving in after "Not yet" is an ordinary wrong signature', async () => {
    const s = await page();
    s.start();
    for (const step of upToSigning) step.go(s);
    s.hesitate(); s.signFalse(); s.mollSigns(); s.interrupt();
    expect(s.doubted.value).toBe(false); expect(s.rewards.value).not.toContain('notYet');
    mail(s, 'thump', 'reopened');
  });

  it.each([['signing', 'reopened'], ['Mrs Moll signing', 'mollSigned']])('closing the page during the false credits after %s still brings the thump', async (who, letter) => {
    let s = await page();
    s.start();
    for (const step of upToSigning) step.go(s);
    if (who === 'signing') s.signFalse(); else s.mollSigns();
    expect(s.act.value).toBe('falseEnding');
    s = await page();
    s.resume();
    expect(s.act.value).toBe('two');
    expect(s.rewards.value.includes('notYet')).toBe(who !== 'signing');
    mail(s, 'thump', letter);
  });

  it('nothing can be attached while the false certificate lies on the desk', async () => {
    const s = await page();
    s.start();
    for (const step of upToSigning) step.go(s);
    expect(s.attachPaper('register')).toBeNull();
    expect(s.attachResult()).toBeNull();
    expect(s.askBenno()).toBeNull();
  });

  it('Benno gives three hints and then repeats the last; asking costs the reward for not asking', async () => {
    const s = await page(spare);
    s.start();
    const said = [s.askBenno(), s.askBenno(), s.askBenno(), s.askBenno()];
    expect(new Set(said).size).toBe(3);
    expect(said[3]).toBe(said[2]);
  });

  it('polite, forging and curious players are noticed', async () => {
    const s = await page(spare);
    s.start();
    s.ask('please'); s.ask('DROP TABLE orders'); s.ask('SELECT * FROM orders');
    for (let i = 0; i < 8; i++) s.flipLamp();
    const all: PaperId[] = ['appointment', 'cover', 'claim', 'police', 'statements', 'licence', 'murray', 'scale', 'fairclaim', 'clipping', 'register', 'notice', 'deskcard', 'watchman', 'locksmith', 'hospital'];
    all.forEach((p) => s.sawBack(p));
    expect(s.rewards.value).toEqual(['polite', 'forger', 'haystack', 'lampPlay', 'backs']);
    expect(s.ask('SELECT COUNT(*) FROM orders')).toMatchObject({ ok: true, result: { rows: [[652]] } });
  });
});

describe('answers typed from memory', () => {
  const at = async (box: number) => {
    const s = await page(spare);
    s.start();
    for (const step of upToSigning.slice(0, upToSigning.findIndex((x) => x.box === box))) step.go(s);
    return s;
  };
  it('a right one without FROM earns the stamp, once it is attached', async () => {
    const s = await at(5);
    s.ask('SELECT 231000');
    expect(s.rewards.value).not.toContain('byHeart');
    expect(s.attachResult()?.ok).toBe(true);
    expect(s.rewards.value).toContain('byHeart');
  });
  it('a wrong one does not', async () => {
    const s = await at(5);
    s.ask('SELECT 84000');
    expect(s.attachResult()?.ok).toBe(false);
    expect(s.rewards.value).not.toContain('byHeart');
  });
  it('nor does a right one that was asked for', async () => {
    const s = await at(5);
    result(s, 'select sum(crowns)\nfrom payments where supplier_id in (41, 57)', 'b5');
    expect(s.rewards.value).not.toContain('byHeart');
  });
});

describe('starting again', () => {
  it('on the same page takes the disk out', async () => {
    const s = await page();
    s.start(); s.insertDisk(); s.start();
    expect(s.disk.value).toBe(false);
    expect(s.getOffice()!.tables().map((t) => t.name)).not.toContain('index_cards');
  });
  it('works in a browser that refuses storage', async () => {
    const s = await page(spare);
    vi.stubGlobal('localStorage', { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } });
    try { expect(() => s.start()).not.toThrow(); } finally {
      vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
    }
  });
});

describe('what the third tester found', () => {
  it('a letter that the story has overtaken does not arrive after the ending', async () => {
    const s = await page(spare);
    s.start();
    s.pipe.value = []; s.current.value = 10; s.act.value = 'two';
    s.send('afterB9', 'afterB10');
    s.tryCard('WA-00-CH');
    expect(s.breakSeal('231000')).toBe(true);
    expect(s.pipe.value.map((m) => m.id)).toEqual(['afterCard']);
    expect(s.mailLog.value.map((m) => m.id)).toEqual(['afterB9', 'afterB10']);
    expect(s.papers.value).toEqual(expect.arrayContaining(['watchman', 'locksmith', 'hospital', 'letter']));
    s.signTrue('walnut', 'casimir');
    expect(s.pipe.value.map((m) => m.id)).toEqual(['casimirLast']);
  });
  it('before its box, a guessed card proves nothing about anybody', async () => {
    const s = await page(spare);
    s.start();
    s.current.value = 7;
    const says = ['CH', 'ID', 'PS', 'RK', 'OT', 'VH', 'XX'].map((who) => { s.tryCard(`WA-00-${who}`); return s.cardReply.value!.say.join(' '); });
    expect(new Set(says)).toEqual(new Set([CARD_FILE.early]));
    expect(s.cardReply.value!.sealed).toBe(false);
  });
});

describe('Benno in a box with two halves', () => {
  it('talks only about the half that is still empty', async () => {
    const s = await page(spare);
    s.start();
    s.current.value = 7; s.act.value = 'two';
    expect(s.askBenno()).toContain('desks get moved');
    s.papers.value = [...s.papers.value, 'notice']; s.sawBack('notice');
    expect(s.attachPaper('notice')?.ok).toBe(true);
    s.insertDisk();
    expect([s.askBenno(), s.askBenno(), s.askBenno()].join(' ')).not.toContain('radiator');
    const last = s.askBenno()!;
    result(s, last.slice(0, last.indexOf('. Read')), 'b8');
  });
});
