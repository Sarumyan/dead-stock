/* The whole office, 2 January 1997 to 30 November 1998. Always the same: nothing here asks the real clock or real chance. */
import type { DeskId, WorldIndex } from '../types';
import { BY_LORRY, BY_POST, DOG_REMARKS, REMARKS, SPECIAL, SUPPLIERS, type Staple } from './goods';
import { CLAIMS, SMALL_CLAIMS } from './claims';

export type Value = string | number;
export interface TableData { name: string; note: string; columns: { name: string; type: string }[]; rows: Value[][] }
export interface Card { card: string; order_no: number; filed_on: string }
export interface World { tables: TableData[]; cards: TableData; index: WorldIndex; items: Map<number, string> }

type Person = 'VH' | 'PS' | 'ID' | 'RK' | 'OT' | 'CH';
interface Order {
  no: number; on: string; at: string; who: Person; code: string; item: string; supplier: number;
  pieces: number; kg: number; price: number; lorry: boolean; arrived: string; walnut?: boolean;
}

const FIRST_ORDER = 7742;
const FIRST_SLIP = 2201;
const FIRST_PAYMENT = 5601;
const SWAP = '1998-11-23';
const LAST_DAY = '1998-11-30';
const OFFICE_ACCOUNT = '7731-905';
const POUND = 0.4536;

/* ---------- chance, but the same chance every time ---------- */
let seed = 0;
const chance = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const between = (a: number, b: number) => a + Math.floor(chance() * (b - a + 1));
const pick = <T,>(list: readonly T[]): T => list[Math.floor(chance() * list.length)];

/* ---------- the calendar ---------- */
const DAY = 86400000;
const time = (d: string) => Date.parse(`${d}T00:00:00Z`);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const plus = (d: string, days: number) => iso(time(d) + days * DAY);
const weekday = (d: string) => new Date(time(d)).getUTCDay();
const HOLIDAYS = new Set(['1997-01-01', '1997-03-28', '1997-03-31', '1997-05-01', '1998-01-01', '1998-04-10', '1998-04-13', '1998-05-01']);
const closed = (d: string) => weekday(d) === 0 || weekday(d) === 6 || HOLIDAYS.has(d) || /-12-(2[4-9]|3[01])$/.test(d);
const workday = (d: string) => { while (closed(d)) d = plus(d, 1); return d; };
const later = (d: string, workdays: number) => { for (let i = 0; i < workdays; i++) d = workday(plus(d, 1)); return d; };
const frozen = (d: string) => d >= '1998-02-03' && d <= '1998-02-06';

export function deskOf(who: Person, on: string): DeskId {
  if (who === 'ID') return on < SWAP ? 'F' : 'C';
  if (who === 'CH') return on < SWAP ? 'C' : 'F';
  return ({ VH: 'A', PS: 'B', RK: 'D', OT: 'E' } as const)[who];
}
/** Director, through the years. The licence of 1 October 1998 says 31. */
const dogWeight = (d: string) => (d < '1997-10-01' ? 27 : d < '1998-06-15' ? 28 : d < '1998-09-01' ? 29 : d < '1998-10-01' ? 30 : 31);

/** Everybody has their own hours. Miss Dolk's are exact. Lunch is twelve to one, except for Casimir. */
function clock(who: Person): string {
  const spans: Record<Person, [number, number]> = { VH: [600, 1010], PS: [590, 960], ID: [480, 945], RK: [450, 930], OT: [400, 900], CH: [555, 1005] };
  let m: number;
  do m = between(...spans[who]); while (who !== 'CH' && m >= 720 && m < 780);
  if (who === 'ID') m -= m % 15;
  if (who === 'ID' && m >= 720 && m < 780) m = 780;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

const STAFF: { who: Person; name: string; role: string; started: string; pay: number; account: string }[] = [
  { who: 'VH', name: 'Viktor Halvet', role: 'Partner, designs lamps', started: '1968-05-06', pay: 14500, account: '7731-012' },
  { who: 'PS', name: 'Pauli Sorn', role: 'Partner, sells lamps', started: '1974-09-02', pay: 14500, account: '7731-013' },
  { who: 'ID', name: 'Irma Dolk', role: 'Bookkeeper', started: '1987-03-02', pay: 9800, account: '7731-208' },
  { who: 'RK', name: 'Remi Kask', role: 'Storekeeper', started: '1992-08-17', pay: 8900, account: '7731-377' },
  { who: 'OT', name: 'Olle Tamm', role: 'Gate and weighbridge', started: '1979-06-12', pay: 8400, account: '7731-096' },
  { who: 'CH', name: 'Casimir Halvet', role: 'Office manager', started: '1998-02-02', pay: 13900, account: '7731-881' },
];

/** The five. Everything about them is fixed. */
const WALNUT = [
  { no: 8114, on: '1998-03-17', at: '12:40', supplier: 41, pieces: 20, weighed: '1998-03-19', kgIn: 3128, remark: 'Director on board.' },
  { no: 8171, on: '1998-05-12', at: '12:35', supplier: 41, pieces: 35, weighed: '1998-05-14', kgIn: 3100, remark: 'Quick trip.' },
  { no: 8236, on: '1998-07-14', at: '12:50', supplier: 41, pieces: 50, weighed: '1998-07-16', kgIn: 3129, remark: 'Director on board.' },
  { no: 8309, on: '1998-09-22', at: '12:45', supplier: 57, pieces: 70, weighed: '1998-09-24', kgIn: 3130, remark: 'Director on board. Pleased with himself.' },
  { no: 8377, on: '1998-11-14', at: '14:20', supplier: 57, pieces: 100, weighed: '1998-11-16', kgIn: 3131, remark: 'Director on board.' },
];

/* ---------- orders ---------- */
type Draft = Omit<Order, 'no' | 'arrived'>;

function handwritten(): Draft[] {
  const out: Draft[] = SPECIAL.trim().split('\n').map((line) => {
    const [on, who, code, item, supplier, pieces, kg, price, lorry] = line.split('|');
    return { on, at: clock(who as Person), who: who as Person, code, item, supplier: +supplier, pieces: +pieces, kg: +kg, price: +price, lorry: lorry === 'lorry' };
  });
  // Peppermint tea: the last working Friday of every month, at nine.
  for (let m = 0; m < 23; m++) {
    let on = iso(Date.UTC(1997, m + 1, 0));
    while (weekday(on) !== 5 || closed(on)) on = plus(on, -1);
    out.push({ on, at: '09:00', who: 'ID', code: 'TE', item: 'Peppermint tea', supplier: 8, pieces: 1, kg: 0.5, price: on < '1998' ? 18 : 19, lorry: false });
  }
  for (const w of WALNUT) {
    out.push({ on: w.on, at: w.at, who: 'CH', code: 'WA', item: 'Walnut boards', supplier: w.supplier, pieces: w.pieces, kg: 40, price: 840, lorry: true, walnut: true });
  }
  return out;
}

const key = (o: { on: string; at: string }) => `${o.on} ${o.at}`;

function allOrders(): Order[] {
  const drafts = handwritten();
  const last = new Map<string, number>();
  for (const d of drafts) if (d.who === 'RK') last.set(d.item, Math.max(last.get(d.item) ?? 0, time(d.on)));

  /** Remi Kask reorders what he has not ordered for a while. */
  const restock = (on: string, byLorry: boolean): Draft => {
    const month = +on.slice(5, 7);
    let best: Staple | undefined;
    let score = -1;
    for (const st of byLorry ? BY_LORRY : BY_POST) {
      if (st.winter && month > 3 && month < 10) continue;
      const near = drafts.some((d) => d.item === st.item && Math.abs(time(d.on) - time(on)) < 24 * DAY);
      const s = (near ? 0.01 : 1) * st.often * (0.25 + chance());
      const idle = drafts.filter((d) => d.item === st.item).length;
      const v = s / (1 + idle / (st.often * 4));
      if (v > score) { score = v; best = st; }
    }
    const st = best!;
    let supplier = st.supplier;
    if (supplier === 2 && on > '1997-06-17' && chance() < 0.3) supplier = 30;   // Lindqist, by a tired clerk
    if (supplier === 6 && on > '1997-10-21' && chance() < 0.35) supplier = 32;  // Brenner "and" Daughters
    const price = on < '1998' ? st.price : Math.round(st.price * 1.03);
    return { on, at: clock('RK'), who: 'RK', code: st.code, item: st.item, supplier, pieces: pick(st.amounts), kg: st.kg, price, lorry: byLorry };
  };

  // Between two walnut orders there is a fixed number of honest ones.
  const edges = [
    { from: '1997-01-02', to: '1998-03-17', want: WALNUT[0].no - FIRST_ORDER },
    ...WALNUT.slice(1).map((w, i) => ({ from: WALNUT[i].on, to: w.on, want: w.no - WALNUT[i].no - 1 })),
    { from: '1998-11-16', to: LAST_DAY, want: 16 },
  ];
  edges.forEach(({ from, to, want }, n) => {
    const lo = n === 0 || n === 5 ? '' : key(WALNUT[n - 1]);
    const hi = n === 5 ? '9' : key(WALNUT[n]);
    const inside = drafts.filter((d) => !d.walnut && key(d) > (n === 5 ? key(WALNUT[4]) : lo) && key(d) < hi).length;
    const missing = want - inside;
    if (missing < 0) throw new Error(`too many handwritten orders between ${from} and ${to}: ${inside} of ${want}`);
    const span = time(to) - time(from);
    for (let i = 0; i < missing; i++) {
      let d: Draft;
      do {
        const on = workday(iso(time(from) + Math.floor(((i + chance()) / missing) * span / DAY) * DAY));
        const quiet = on > '1998-11-19' || (on >= '1998-02-02' && on <= '1998-02-06');
        d = restock(on, !quiet && chance() < 0.58);
      } while (key(d) <= lo || key(d) >= hi || d.on > '1998-11-27' || drafts.some((x) => key(x) === key(d)));
      drafts.push(d);
    }
  });

  drafts.sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
  return drafts.map((d, i) => {
    let arrived: string;
    if (d.walnut) arrived = WALNUT.find((w) => w.on === d.on)!.weighed;
    else if (d.lorry && frozen(d.on)) arrived = later(d.on, 2);
    else {
      arrived = later(d.on, d.lorry ? between(1, 4) : between(2, 5));
      if (d.lorry && frozen(arrived)) arrived = '1998-02-09';
    }
    return { ...d, no: FIRST_ORDER + i, arrived };
  });
}

/* ---------- everything else follows from the orders ---------- */
export function buildWorld(): World {
  seed = 1961;
  const orders = allOrders();
  const honest = orders.filter((o) => !o.walnut);
  const desks = new Map(orders.map((o) => [o.no, deskOf(o.who, o.on)] as const));

  /* weighbridge */
  const poundsOrders = honest.filter((o) => o.supplier === 28);
  const twoTrips = honest.filter((o) => o.lorry && o.pieces * o.kg >= 3000);
  const noSlip = honest.filter((o) => o.lorry && frozen(o.arrived));
  const dropped = honest.find((o) => o.on === '1997-11-20' && o.code === 'GC')!;
  interface Trip { on: string; order: Order; net: number; remark: string }
  const trips: Trip[] = [];
  const ordinary: Trip[] = [];
  for (const o of honest) {
    if (!o.lorry || noSlip.includes(o)) continue;
    const book = o.pieces * o.kg;
    if (twoTrips.includes(o)) {
      const first = Math.ceil(o.pieces / 2) * o.kg;
      trips.push({ on: o.arrived, order: o, net: first + between(0, 4), remark: 'First half.' });
      trips.push({ on: o.arrived, order: o, net: book - first + between(0, 4), remark: 'Second half.' });
    } else if (poundsOrders.includes(o)) {
      trips.push({ on: o.arrived, order: o, net: Math.round(book * POUND), remark: o.on < '1997-05' ? 'Lighter than the paper.' : 'Glass from Leith.' });
    } else if (o === dropped) {
      trips.push({ on: o.arrived, order: o, net: book - 2 * o.kg, remark: 'Two crates dropped. Loudly.' });
    } else {
      const t = { on: o.arrived, order: o, net: book + between(-2, 5), remark: '' };
      trips.push(t); ordinary.push(t);
    }
  }
  // Director comes along about once a month.
  const fits = (r: string, on: string) => {
    const m = +on.slice(5, 7);
    return (!r.startsWith('w ') || m === 12 || m <= 2) && (!r.startsWith('s ') || (m >= 5 && m <= 8));
  };
  const trim = (r: string) => r.replace(/^[ws] /, '');
  ordinary.sort((a, b) => a.order.arrived.localeCompare(b.order.arrived) || a.order.no - b.order.no);
  const DOGS = 25;
  const dogDays = Array.from({ length: DOGS }, (_, i) => ordinary[Math.floor(((i + 0.2 + 0.6 * chance()) / DOGS) * ordinary.length)]);
  dogDays[0] = ordinary[1];
  const more = [...DOG_REMARKS];
  dogDays.forEach((t, i) => {
    t.net = t.order.pieces * t.order.kg + dogWeight(t.on);
    t.remark = 'Director on board.';
    if (i % 2 === 1) {
      const j = more.findIndex((r) => fits(r, t.on));
      if (j >= 0) t.remark += ` ${trim(more.splice(j, 1)[0])}`;
    }
  });
  const plain = ordinary.filter((t) => !t.remark);
  const wait = [...REMARKS];
  for (let i = 3; i < plain.length && wait.length; i += between(3, 7)) {
    const t = plain[i];
    const ok = wait.filter((r) => fits(r, t.on) && !(/Halvet/.test(r) && t.on > '1998-11-09') && !(/brass/.test(r) && !/^B/.test(t.order.code)));
    if (!ok.length) continue;
    const r = pick(ok);
    wait.splice(wait.indexOf(r), 1);
    t.remark = trim(r);
  }
  const xmas = plain.filter((t) => t.on > '1997-12-15' && t.on < '1998').pop();
  if (xmas) xmas.remark = 'Last one before Christmas.';

  const slipRows: Value[][] = [];
  const orderOfSlip = new Map<number, number>();
  const weighings = [
    ...trips.map((t) => { const out = between(3088, 3112); return { on: t.on, no: t.order.no, kgIn: out + t.net, out, remark: t.remark }; }),
    ...WALNUT.map((w) => ({ on: w.weighed, no: w.no, kgIn: w.kgIn, out: 3100, remark: w.remark })),
  ].sort((a, b) => a.on.localeCompare(b.on) || a.no - b.no);
  weighings.forEach((w, i) => {
    slipRows.push([FIRST_SLIP + i, w.on, w.no, w.kgIn, w.out, w.remark]);
    orderOfSlip.set(FIRST_SLIP + i, w.no);
  });

  const book = new Map(orders.map((o) => [o.no, o.pieces * o.kg]));
  const weighed: WorldIndex['weighed'] = new Map();
  for (const g of weighings) {
    const so = weighed.get(g.no) ?? { kgIn: 0, kgOut: 0, book: book.get(g.no)! };
    weighed.set(g.no, { ...so, kgIn: so.kgIn + g.kgIn, kgOut: so.kgOut + g.out });
  }

  /* payments: Fridays. Most suppliers wait a week or two. Nordwald never waited. */
  const friday = (d: string) => { while (weekday(d) !== 5) d = plus(d, 1); return closed(d) ? plus(d, -1) : d; };
  const paid: { on: string; order: Order; crowns: number }[] = [];
  const twice = honest.find((o) => o.lorry && o.on >= '1997-04-14' && o.supplier !== 28)!;
  for (const o of orders) {
    const crowns = o.pieces * o.price;
    const on = friday(plus(o.arrived, o.walnut ? 1 : o.arrived > '1998-10-31' ? 7 : between(7, 13)));
    if (on > LAST_DAY) continue;
    paid.push({ on, order: o, crowns });
    if (o === twice) {
      paid.push({ on: friday(plus(on, 5)), order: o, crowns });
      paid.push({ on: friday(plus(on, 26)), order: o, crowns: -crowns });
    }
  }
  paid.sort((a, b) => a.on.localeCompare(b.on) || a.order.no - b.order.no);
  const orderOfPayment = new Map<number, number>();
  const payRows = paid.map((p, i): Value[] => {
    orderOfPayment.set(FIRST_PAYMENT + i, p.order.no);
    return [FIRST_PAYMENT + i, p.on, p.order.no, p.order.supplier, p.crowns];
  });

  /* expenses */
  const claims = CLAIMS.trim().split('\n').map((line, n) => {
    const [on, who, what, crowns, cafe] = line.split('|');
    return { on, who: who as Person, what, crowns: +crowns, cafe: cafe === 'cafe', n };
  });
  for (const [who, what, crowns, times] of SMALL_CLAIMS) {
    for (let i = 0; i < times; i++) {
      const on = workday(plus('1997-01-13', Math.floor(((i + 0.15 + 0.7 * chance()) / times) * 650)));
      claims.push({ on, who: who as Person, what, crowns, cafe: false, n: claims.length });
    }
  }
  claims.sort((a, b) => a.on.localeCompare(b.on) || a.n - b.n);
  const account = new Map(STAFF.map((s) => [s.who, s.account]));
  const cafe = SUPPLIERS.find((s) => s[1] === 'Harbour Cafe')![3];
  const fair = claims.findIndex((c) => c.on === '1998-11-16' && c.who === 'PS');
  const firstClaim = 291 - fair;   // Mr Sorn's slip about the fair is number 291 on paper
  let slipUpClaim = 0;
  const honestDirectClaims: number[] = [];
  const accordionClaims: number[] = [];
  const claimRows = claims.map((c, i): Value[] => {
    const no = firstClaim + i;
    const slip = c.what === 'Seminar: The Paperless Office';
    if (slip) slipUpClaim = no;
    if (c.cafe) honestDirectClaims.push(no);
    if (/reeds|leather strap|beeswax \(|parking, beeswax|sheet music/i.test(c.what)) accordionClaims.push(no);
    return [no, c.on, deskOf(c.who, c.on), c.what, c.crowns, slip ? OFFICE_ACCOUNT : c.cafe ? cafe : account.get(c.who)!];
  });

  /* Miss Dolk's cards: the weight as she weighed it herself, never below 01, and only what is true */
  const orderOfCard = new Map<string, number>();
  const cardRows = honest.map((o): Value[] => {
    const kilos = Math.min(99, Math.max(1, Math.round(o.supplier === 28 ? o.kg * POUND : o.kg)));
    const card = `${o.code}-${String(kilos).padStart(2, '0')}-${o.who}`;
    if (!orderOfCard.has(card)) orderOfCard.set(card, o.no);
    const seen = o.arrived > LAST_DAY || o.on > '1998-11-19' ? o.on : o.arrived;
    const filed = workday(o.at > '15:30' || seen !== o.on ? seen : o.on);
    return [card, o.no, filed > LAST_DAY ? LAST_DAY : filed];
  });

  const firstUse = new Map<number, string>();
  for (const o of orders) if (!firstUse.has(o.supplier)) firstUse.set(o.supplier, o.on);

  const staffRows = STAFF.map((s): Value[] => [deskOf(s.who, LAST_DAY), s.name, s.role, s.started, s.pay, s.account])
    .sort((a, b) => String(a[0]).localeCompare(String(b[0])));

  const col = (list: string) => list.split(', ').map((c) => { const [name, type] = c.split(' '); return { name, type: type ?? 'TEXT' }; });
  const nos = (list: Order[]) => list.map((o) => o.no);
  return {
    tables: [
      { name: 'staff', note: 'Six people, six desks. I change it when somebody moves.', columns: col('desk, name, role, started_on, monthly_pay INTEGER, bank_account'), rows: staffRows },
      { name: 'suppliers', note: 'Everybody who has ever sent us a bill. Some of them can spell.', columns: col('supplier_id INTEGER, name, town, bank_account, first_used'), rows: SUPPLIERS.map((s) => [s[0], s[1], s[2], s[3], s[4] || firstUse.get(s[0])!]) },
      { name: 'orders', note: 'What we asked for, when, and at which desk.', columns: col('order_no INTEGER, ordered_on, ordered_at, desk, supplier_id INTEGER, item, pieces INTEGER, unit_weight REAL, unit_price INTEGER, carrier'), rows: orders.map((o) => [o.no, o.on, o.at, desks.get(o.no)!, o.supplier, o.item, o.pieces, o.kg, o.price, o.lorry ? 'lorry' : 'post']) },
      { name: 'weighbridge', note: 'Olle\u2019s numbers. The lorry full, then the lorry empty. The post does not go over the scale.', columns: col('slip_no INTEGER, weighed_on, order_no INTEGER, kg_in INTEGER, kg_out INTEGER, remark'), rows: slipRows },
      { name: 'payments', note: 'What left the bank. A minus means that it came back.', columns: col('payment_no INTEGER, paid_on, order_no INTEGER, supplier_id INTEGER, crowns INTEGER'), rows: payRows },
      { name: 'expenses', note: 'What people say they spent. I copy it exactly as they wrote it.', columns: col('claim_no INTEGER, claimed_on, desk, what, crowns INTEGER, paid_to'), rows: claimRows },
    ],
    cards: { name: 'index_cards', note: 'One card for each order. If one is missing, I know about it.', columns: col('card, order_no INTEGER, filed_on'), rows: cardRows },
    items: new Map(orders.map((o) => [o.no, o.item])),
    index: {
      orderNos: new Set(nos(orders)), deskOfOrder: desks, orderOfSlip, orderOfPayment, orderOfCard,
      walnut: WALNUT.map((w) => w.no), walnutDates: new Set(WALNUT.flatMap((w) => [w.on, w.weighed])), weighed, pounds: nos(poundsOrders), twoTrips: nos(twoTrips), noSlip: nos(noSlip), dropped: [dropped.no],
      slipUpClaim, honestDirectClaims, accordionClaims,
      teaOrders: nos(orders.filter((o) => o.item === 'Peppermint tea')),
    },
  };
}
