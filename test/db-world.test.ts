import { describe, expect, it } from 'vitest';
import { buildWorld, type Value } from '../src/db/world';

const world = buildWorld();
type Row = Record<string, Value>;
const table = (name: string): Row[] => {
  const t = [...world.tables, world.cards].find((x) => x.name === name)!;
  return t.rows.map((r) => Object.fromEntries(t.columns.map((c, i) => [c.name, r[i]])));
};
const staff = table('staff'), suppliers = table('suppliers'), orders = table('orders'), slips = table('weighbridge');
const payments = table('payments'), expenses = table('expenses'), cards = table('index_cards');
const { index } = world;
const byNo = new Map(orders.map((o) => [o.order_no, o]));
const supplier = new Map(suppliers.map((s) => [s.supplier_id, s]));
const n = (v: Value) => Number(v);
const net = (no: Value) => slips.filter((s) => s.order_no === no).reduce((a, s) => a + n(s.kg_in) - n(s.kg_out), 0);
const dow = (d: Value) => new Date(`${d}T00:00:00Z`).getUTCDay();
const book = (o: Row) => n(o.pieces) * n(o.unit_weight);

describe('the size and shape of the books', () => {
  it('is the same every time', () => expect(JSON.stringify(buildWorld().tables)).toBe(JSON.stringify(world.tables)));
  it('has about as many rows as the design says', () => {
    expect(staff).toHaveLength(6);
    expect(suppliers).toHaveLength(41);
    expect(orders.length).toBeGreaterThan(630); expect(orders.length).toBeLessThan(670);
    expect(slips.length).toBeGreaterThan(245); expect(slips.length).toBeLessThan(280);
    expect(payments.length).toBeGreaterThan(625); expect(payments.length).toBeLessThan(665);
    expect(expenses.length).toBeGreaterThan(285); expect(expenses.length).toBeLessThan(315);
    expect(cards).toHaveLength(orders.length - 5);
  });
  it('numbers orders, slips, payments and claims without gaps, in order of date', () => {
    for (const [rows, no, on] of [[orders, 'order_no', 'ordered_on'], [slips, 'slip_no', 'weighed_on'], [payments, 'payment_no', 'paid_on'], [expenses, 'claim_no', 'claimed_on']] as const) {
      rows.forEach((r, i) => { if (i) { expect(n(r[no])).toBe(n(rows[i - 1][no]) + 1); expect(r[on] >= rows[i - 1][on]).toBe(true); } });
    }
  });
  it('stays between 2 January 1997 and 30 November 1998', () => {
    for (const [rows, on] of [[orders, 'ordered_on'], [slips, 'weighed_on'], [payments, 'paid_on'], [expenses, 'claimed_on'], [cards, 'filed_on']] as const) {
      for (const r of rows) { expect(r[on]).toMatch(/^199[78]-\d\d-\d\d$/); expect(r[on] >= '1997-01-02' && r[on] <= '1998-11-30').toBe(true); }
    }
    expect(orders[0].ordered_on).toBe('1997-01-02');
    expect(orders.at(-1)!.ordered_on).toBe('1998-11-30');
  });
  it('is closed at weekends, except for one Saturday', () => {
    expect(dow('1998-11-30')).toBe(1);
    expect(orders.filter((o) => dow(o.ordered_on) % 6 === 0).map((o) => o.order_no)).toEqual([8377]);
    for (const [rows, on] of [[slips, 'weighed_on'], [payments, 'paid_on'], [expenses, 'claimed_on'], [cards, 'filed_on']] as const) for (const r of rows) expect(dow(r[on]) % 6).not.toBe(0);
  });
  it('keeps office hours and never enters two orders in the same minute', () => {
    for (const o of orders) expect(o.ordered_at >= '06:30' && o.ordered_at <= '17:00').toBe(true);
    expect(new Set(orders.map((o) => `${o.ordered_on} ${o.ordered_at}`)).size).toBe(orders.length);
  });
});

describe('the five', () => {
  const five = [
    [8114, '1998-03-17', '12:40', 41, 20, 16800, '1998-03-19', 3128, 3100, 'Director on board.'],
    [8171, '1998-05-12', '12:35', 41, 35, 29400, '1998-05-14', 3100, 3100, 'Quick trip.'],
    [8236, '1998-07-14', '12:50', 41, 50, 42000, '1998-07-16', 3129, 3100, 'Director on board.'],
    [8309, '1998-09-22', '12:45', 57, 70, 58800, '1998-09-24', 3130, 3100, 'Director on board. Pleased with himself.'],
    [8377, '1998-11-14', '14:20', 57, 100, 84000, '1998-11-16', 3131, 3100, 'Director on board.'],
  ];
  it.each(five)('order %i is as in the design', (no, on, at, sup, pieces, crowns, weighed, kgIn, kgOut, remark) => {
    expect(byNo.get(no as number)).toMatchObject({ ordered_on: on, ordered_at: at, desk: 'C', supplier_id: sup, item: 'Walnut boards', pieces, unit_weight: 40, unit_price: 840, carrier: 'lorry' });
    expect(slips.filter((s) => s.order_no === no)).toMatchObject([{ weighed_on: weighed, kg_in: kgIn, kg_out: kgOut, remark }]);
    expect(payments.filter((p) => p.order_no === no)).toMatchObject([{ crowns, supplier_id: sup }]);
  });
  it('are the only walnut, cost 231,000, and are known to the index', () => {
    expect(orders.filter((o) => /walnut/i.test(String(o.item))).map((o) => o.order_no)).toEqual(five.map((f) => f[0]));
    expect(five.reduce((a, f) => a + n(f[5]), 0)).toBe(231000);
    expect(index.walnut).toEqual(five.map((f) => f[0]));
  });
  it('have no cards, and every other order has exactly one', () => {
    const with1 = cards.map((c) => c.order_no);
    expect(new Set(with1).size).toBe(with1.length);
    expect(orders.map((o) => n(o.order_no)).filter((o) => !with1.includes(o))).toEqual(index.walnut);
  });
});

describe('nobody innocent looks guilty', () => {
  const honest = orders.filter((o) => !index.walnut.includes(n(o.order_no)));
  it('no other lorry comes home with less than 150 kilos, not even on one of two trips', () => {
    for (const s of slips) if (!index.walnut.includes(n(s.order_no))) expect(n(s.kg_in) - n(s.kg_out)).toBeGreaterThan(149);
  });
  it('every other lorry order was weighed and agrees with the books, apart from the pounds, the crates and the frost', () => {
    const odd = honest.filter((o) => o.carrier === 'lorry').filter((o) => { const d = net(o.order_no) - book(o); return d < -5 || d > 36; }).map((o) => o.order_no);
    expect(odd).toEqual([...index.pounds, ...index.noSlip, ...index.dropped].sort((a, b) => a - b));
  });
  it('the post does not go over the weighbridge', () => {
    for (const s of slips) expect(byNo.get(s.order_no)!.carrier).toBe('lorry');
    for (const s of slips) { expect(n(s.kg_out)).toBeGreaterThan(3080); expect(n(s.kg_out)).toBeLessThan(3120); expect(s.weighed_on > byNo.get(s.order_no)!.ordered_on).toBe(true); }
  });
  it('no staff account is a supplier account, and shared supplier accounts are explained', () => {
    const accounts = suppliers.map((s) => s.bank_account);
    for (const s of staff) expect(accounts).not.toContain(s.bank_account);
    expect(new Set(staff.map((s) => s.bank_account)).size).toBe(6);
    const shared = [...new Set(accounts)].filter((a) => accounts.filter((b) => a === b).length > 1)
      .map((a) => suppliers.filter((s) => s.bank_account === a).map((s) => s.name));
    expect(shared).toEqual([['Lindqvist Glass', 'Lindqist Glass'], ['Brenner & Daughters', 'Brenner and Daughters'], ['Nordwald Timber', 'Nord-Wald Timber']]);
  });
  it('every claim goes to the claimant, to the Harbour Cafe, or once to 7731-905', () => {
    const cafe = suppliers.find((s) => s.name === 'Harbour Cafe')!.bank_account;
    const person = (desk: Value, on: Value) => {
      if (desk === 'C' || desk === 'F') return (desk === 'C') === (on < '1998-11-23') ? 'Casimir Halvet' : 'Irma Dolk';
      return staff.find((s) => s.desk === desk)!.name;
    };
    const direct: number[] = [], strange: number[] = [];
    for (const e of expenses) {
      const own = staff.find((s) => s.name === person(e.desk, e.claimed_on))!.bank_account;
      if (e.paid_to === cafe) { direct.push(n(e.claim_no)); expect(e.what).toMatch(/coffee|soup/i); } else if (e.paid_to !== own) strange.push(n(e.claim_no));
    }
    expect(direct).toEqual(index.honestDirectClaims);
    expect(direct.length).toBeGreaterThan(8);
    expect(strange).toEqual([index.slipUpClaim]);
    expect(expenses.find((e) => e.claim_no === index.slipUpClaim)).toMatchObject({ claimed_on: '1998-07-22', desk: 'C', what: 'Seminar: The Paperless Office', crowns: 640, paid_to: '7731-905' });
  });
  it('only Nordwald sells walnut, and Nordwald sells nothing else', () => {
    for (const o of orders) expect([41, 57].includes(n(o.supplier_id))).toBe(o.item === 'Walnut boards');
    expect(supplier.get(41)).toMatchObject({ name: 'Nordwald Timber', bank_account: '7731-905' });
    expect(supplier.get(57)).toMatchObject({ name: 'Nord-Wald Timber', bank_account: '7731-905' });
  });
  it('nothing in the books hints at a plant, because Mrs Moll has looked', () => {
    for (const t of world.tables) for (const r of t.rows) expect(r.join(' ')).not.toMatch(/\bplants?\b|flower|watering/i);
  });
  it('no order was expensive enough to compete with the walnut', () => {
    const top = honest.map((o) => n(o.pieces) * n(o.unit_price)).sort((a, b) => b - a)[0];
    expect(top).toBeLessThan(25000);
  });
});

describe('the honest mess', () => {
  it('two trips: four orders, two slips each', () => {
    expect(index.twoTrips).toHaveLength(4);
    const twice = [...new Set(slips.map((s) => s.order_no))].filter((o) => slips.filter((s) => s.order_no === o).length > 1);
    expect(twice).toEqual(index.twoTrips);
  });
  it('the frozen scale: two lorry orders and no slips from 3 to 6 February 1998', () => {
    expect(index.noSlip).toHaveLength(2);
    for (const o of index.noSlip) { expect(byNo.get(o)!.ordered_on >= '1998-02-03' && byNo.get(o)!.ordered_on <= '1998-02-06').toBe(true); expect(net(o)).toBe(0); }
    expect(slips.filter((s) => s.weighed_on >= '1998-02-03' && s.weighed_on <= '1998-02-06')).toEqual([]);
  });
  it('Murray & Pike: six orders in pounds, net 45% of the book', () => {
    expect(index.pounds).toHaveLength(6);
    for (const o of index.pounds) { expect(supplier.get(byNo.get(o)!.supplier_id)).toMatchObject({ name: 'Murray & Pike', town: 'Leith' }); expect(net(o) / book(byNo.get(o)!)).toBeCloseTo(0.4536, 2); }
    expect(orders.filter((o) => o.supplier_id === 28)).toHaveLength(6);
  });
  it('two crates dropped, loudly, once', () => {
    const loud = slips.filter((s) => /dropped/i.test(String(s.remark)));
    expect(loud).toMatchObject([{ order_no: index.dropped[0], remark: 'Two crates dropped. Loudly.' }]);
    const o = byNo.get(index.dropped[0])!;
    expect(book(o) - net(o.order_no)).toBe(2 * n(o.unit_weight));
  });
  it('one payment made twice and refunded in 1997; every other order paid once, in full', () => {
    const minus = payments.filter((p) => n(p.crowns) < 0);
    expect(minus).toHaveLength(1);
    expect(String(minus[0].paid_on)).toMatch(/^1997/);
    for (const o of orders) {
      const mine = payments.filter((p) => p.order_no === o.order_no);
      expect(mine).toHaveLength(o.order_no === minus[0].order_no ? 3 : mine.length ? 1 : 0);
      if (mine.length) expect(mine.reduce((a, p) => a + n(p.crowns), 0)).toBe(n(o.pieces) * n(o.unit_price)); else expect(o.ordered_on > '1998-11-10').toBe(true);
      for (const p of mine) { expect(p.supplier_id).toBe(o.supplier_id); expect(p.paid_on > o.ordered_on).toBe(true); }
    }
  });
  it('Director was on 25 honest lorries, and grew from 27 to 31 kilos', () => {
    const dog = slips.filter((s) => /director/i.test(String(s.remark)) && !index.walnut.includes(n(s.order_no)));
    expect(dog).toHaveLength(25);
    const kilos = dog.map((s) => n(s.kg_in) - n(s.kg_out) - book(byNo.get(s.order_no)!));
    expect(kilos[0]).toBe(27); expect(kilos.at(-1)).toBe(31);
    kilos.forEach((k, i) => { if (i) expect(k).toBeGreaterThanOrEqual(kilos[i - 1]); });
  });
});

describe('the lamp fair is in March and September, and only then', () => {
  const at = (d: Value) => String(d).slice(0, 7);
  it('a stand for each fair, paid to the Lissa Fair Office shortly before', () => {
    const fees = orders.filter((o) => o.supplier_id === 22 && /one (week|day)/.test(String(o.item)));
    expect(fees.map((o) => at(o.ordered_on))).toEqual(['1997-02', '1997-09', '1998-02', '1998-09']);
    expect(orders.filter((o) => o.supplier_id === 22).every((o) => /^199[78]-0[29]/.test(String(o.ordered_on)))).toBe(true);
  });
  it('a hotel for each fair, and one claim in November with neither stand nor hotel', () => {
    const fair = expenses.filter((e) => /lamp fair/i.test(String(e.what)));
    expect(fair.filter((e) => /hotel/i.test(String(e.what))).map((e) => at(e.claimed_on))).toEqual(['1997-03', '1997-09', '1998-03', '1998-09']);
    expect(fair.filter((e) => !/hotel/i.test(String(e.what))).map((e) => e.claim_no)).toEqual([291]);
  });
  it('Mr Sorn is not in two places during a fair', () => {
    for (const [from, to] of [['1997-03-04', '1997-03-07'], ['1997-09-09', '1997-09-12'], ['1998-03-03', '1998-03-05'], ['1998-09-15', '1998-09-18']]) {
      expect(orders.filter((o) => o.desk === 'B' && o.ordered_on >= from && o.ordered_on <= to)).toEqual([]);
      for (const e of expenses) if (e.desk === 'B' && e.claimed_on >= from && e.claimed_on <= to) expect(e.what).toMatch(/Lissa/);
    }
  });
});

describe('everyday life', () => {
  it('suppliers are used, and the new ones were numbered as they came', () => {
    const news = suppliers.filter((s) => n(s.supplier_id) >= 28);
    news.forEach((s, i) => { if (i) expect(s.first_used >= news[i - 1].first_used).toBe(true); expect(s.first_used).toBe(orders.find((o) => o.supplier_id === s.supplier_id)!.ordered_on); });
    for (const s of suppliers) expect(orders.some((o) => o.supplier_id === s.supplier_id)).toBe(true);
  });
  it('peppermint tea every month from Miss Dolk, the last one from the window', () => {
    const tea = orders.filter((o) => o.item === 'Peppermint tea');
    expect(tea.map((o) => o.order_no)).toEqual(index.teaOrders);
    expect(new Set(tea.map((o) => String(o.ordered_on).slice(0, 7))).size).toBe(23);
    expect(tea.at(-1)).toMatchObject({ ordered_on: '1998-11-27', desk: 'C' });
    expect(tea.slice(0, -1).every((o) => o.desk === 'F')).toBe(true);
  });
  it('desk C was empty before 2 February 1998; C and F changed places on 23 November', () => {
    for (const rows of [orders.map((o) => [o.desk, o.ordered_on]), expenses.map((e) => [e.desk, e.claimed_on])]) expect(rows.filter(([d, on]) => d === 'C' && on < '1998-02-02')).toEqual([]);
    for (const c of cards) {
      const o = byNo.get(c.order_no)!;
      const who = String(c.card).slice(-2);
      if (o.desk === 'C') expect(who).toBe(o.ordered_on <= '1998-11-20' ? 'CH' : 'ID');
      if (o.desk === 'F') expect(who).toBe(o.ordered_on <= '1998-11-20' ? 'ID' : 'CH');
      if (!'CF'.includes(String(o.desk))) expect(who).toBe({ A: 'VH', B: 'PS', D: 'RK', E: 'OT' }[String(o.desk)]);
    }
    for (const d of ['C', 'F']) for (const later of [true, false]) expect(orders.some((o) => o.desk === d && (o.ordered_on >= '1998-11-23') === later && !index.walnut.includes(n(o.order_no)))).toBe(true);
    expect(staff).toMatchObject([{ desk: 'A', name: 'Viktor Halvet' }, { desk: 'B', name: 'Pauli Sorn' }, { desk: 'C', name: 'Irma Dolk', started_on: '1987-03-02' }, { desk: 'D', name: 'Remi Kask' }, { desk: 'E', name: 'Olle Tamm' }, { desk: 'F', name: 'Casimir Halvet', started_on: '1998-02-02' }]);
  });
  it('Viktor orders nothing after going to hospital', () => {
    expect(orders.filter((o) => o.desk === 'A' && o.ordered_on >= '1998-11-10')).toEqual([]);
    expect(expenses.filter((e) => e.desk === 'A' && e.claimed_on >= '1998-11-10')).toEqual([]);
  });
  it('cards are goods, weight and person; no other goods start with WA, and two goods never share letters with a person', () => {
    for (const c of cards) {
      const o = byNo.get(c.order_no)!;
      expect(c.card).toMatch(/^[A-Z]{2}-\d\d-(VH|PS|ID|RK|OT|CH)$/);
      const [goods, kilos] = String(c.card).split('-');
      expect(goods).not.toBe('WA');
      expect(['VH', 'PS', 'ID', 'RK', 'OT', 'CH']).not.toContain(goods);
      expect(n(kilos)).toBe(Math.max(1, Math.round(n(o.unit_weight) * (o.supplier_id === 28 ? 0.4536 : 1))));
      expect(c.filed_on >= o.ordered_on).toBe(true);
      expect(String(o.item)).not.toMatch(/^wa/i);
    }
    expect(cards.some((c) => c.card === 'BR-07-RK')).toBe(true);
    expect(cards.filter((c) => String(c.card).startsWith('TE-')).every((c) => c.card === 'TE-01-ID')).toBe(true);
  });
  it('agrees with the papers: slip 291, the licence, the locksmith, the hospital', () => {
    expect(expenses[0].claim_no).toBe(1);
    expect(expenses.find((e) => e.claim_no === 291)).toMatchObject({ claimed_on: '1998-11-16', desk: 'B', what: 'Lamp fair, Lissa: lunch, parking, beeswax', crowns: 38 + 12 + 9 });
    expect(expenses.some((e) => e.crowns === 85 && e.claimed_on === '1998-10-09' && e.desk === 'A')).toBe(true);
  });
  it('is not generated to death: few lines repeat often, and dog biscuits cost more than tea', () => {
    const count = (rows: Row[], c: string) => { const m = new Map<Value, number>(); for (const r of rows) m.set(r[c], (m.get(r[c]) ?? 0) + 1); return m; };
    expect(count(orders, 'item').size).toBeGreaterThan(200);
    expect(Math.max(...[...count(orders, 'item')].filter(([i]) => i !== 'Dog biscuits' && i !== 'Peppermint tea').map(([, c]) => c))).toBeLessThanOrEqual(22);
    expect(count(expenses, 'what').size).toBeGreaterThan(170);
    const said = slips.filter((s) => s.remark && !/Director|half|Leith/.test(String(s.remark))).map((s) => s.remark);
    expect(new Set(said).size).toBe(said.length);
    const spent = (item: string) => orders.filter((o) => o.item === item).reduce((a, o) => a + n(o.pieces) * n(o.unit_price), 0);
    expect(spent('Dog biscuits')).toBeGreaterThan(spent('Peppermint tea'));
  });
});
