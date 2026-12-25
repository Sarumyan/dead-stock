import { beforeAll, describe, expect, it } from 'vitest';
import { openOffice } from '../src/db/engine';
import type { Office } from '../src/db/contract';
import { BOXES, boxById, judgePaper, judgeResult } from '../src/story/boxes';
import { MANUAL } from '../src/story/machine';
import type { BoxId, PaperId, QueryResult, Verdict } from '../src/types';

let office: Office;
beforeAll(async () => { office = await openOffice(); office.insertDisk(); });

const ask = (sql: string): QueryResult => {
  const o = office.run(sql);
  if (!o.ok) throw new Error(`${o.message} (${o.raw})\n${sql}`);
  return o.result;
};
const judge = (box: BoxId, sql: string): Verdict => judgeResult(box, ask(sql), office.index);

const RIGHT: Partial<Record<BoxId, string[]>> = {
  b1: [
    "SELECT * FROM orders WHERE item = 'Walnut boards' AND pieces = 100",
    'SELECT * FROM orders WHERE order_no = 8377',
    "SELECT order_no FROM orders WHERE item LIKE '%walnut%' ORDER BY ordered_on DESC LIMIT 1",
    "SELECT item, pieces, ordered_on, pieces * unit_price AS crowns FROM orders WHERE pieces * unit_price = 84000",
    "WITH w AS (SELECT * FROM orders WHERE item LIKE 'Walnut%') SELECT * FROM w WHERE pieces = (SELECT MAX(pieces) FROM w)",
    "SELECT o.order_no, s.name, o.pieces FROM orders o JOIN suppliers s USING (supplier_id) WHERE s.name = 'Nord-Wald Timber' AND o.ordered_on >= '1998-11-01'",
    "SELECT * FROM (SELECT *, RANK() OVER (ORDER BY pieces * unit_price DESC) AS r FROM orders) WHERE r = 1",
    'SELECT * FROM payments WHERE crowns = 84000',
    "SELECT * FROM orders WHERE order_no IN (SELECT order_no FROM weighbridge WHERE weighed_on = '1998-11-16') AND pieces = 100 AND unit_weight = 40",
    "SELECT item, pieces, unit_price FROM orders WHERE item = 'Walnut boards' AND pieces = 100",
    "SELECT order_no AS number, item, pieces FROM orders WHERE item = 'Walnut boards' AND ordered_on LIKE '1998-11%'",
  ],
  b2: [
    'SELECT kg_in, kg_out, kg_in - kg_out AS goods, remark FROM weighbridge WHERE order_no = 8377',
    'SELECT * FROM weighbridge WHERE order_no = 8377',
    'SELECT kg_in - kg_out FROM weighbridge WHERE order_no = 8377',
    "SELECT o.order_no, o.pieces * o.unit_weight AS paper, w.kg_in - w.kg_out AS scale FROM orders o JOIN weighbridge w ON w.order_no = o.order_no WHERE o.item = 'Walnut boards' AND o.pieces = 100",
    "SELECT * FROM weighbridge WHERE weighed_on = '1998-11-16' AND order_no = (SELECT order_no FROM orders WHERE item LIKE 'Walnut%' AND pieces = 100)",
    'SELECT order_no, SUM(kg_in - kg_out) AS goods FROM weighbridge GROUP BY order_no HAVING order_no = 8377',
    "WITH w AS (SELECT * FROM weighbridge NATURAL JOIN orders) SELECT item, kg_in, kg_out FROM w WHERE item = 'Walnut boards' ORDER BY weighed_on DESC LIMIT 1",
    'SELECT * FROM orders LEFT JOIN weighbridge ON weighbridge.order_no = orders.order_no WHERE orders.order_no = 8377',
    'SELECT pieces * unit_weight AS paper, kg_in - kg_out AS scale FROM orders JOIN weighbridge USING (order_no) WHERE order_no = 8377',
    "SELECT slip_no, kg_in, kg_out FROM weighbridge WHERE order_no = 8377",
    "SELECT ordered_on, weighed_on, kg_in - kg_out AS goods FROM orders JOIN weighbridge USING (order_no) WHERE item = 'Walnut boards'",
  ],
  b4: [
    'SELECT order_no, SUM(kg_in - kg_out) AS goods FROM weighbridge GROUP BY order_no HAVING goods < 40',
    'SELECT * FROM weighbridge WHERE kg_in - kg_out < 40',
    'SELECT order_no, kg_in - kg_out AS goods, remark FROM weighbridge WHERE kg_in - kg_out < 40',
    'SELECT o.order_no, o.item, SUM(w.kg_out - w.kg_in) AS lost FROM orders o JOIN weighbridge w ON w.order_no = o.order_no GROUP BY o.order_no HAVING SUM(w.kg_in - w.kg_out) <= 31',
    'SELECT o.order_no, pieces * unit_weight - SUM(kg_in - kg_out) AS missing FROM orders o JOIN weighbridge USING (order_no) GROUP BY o.order_no HAVING missing > 700',
    "SELECT order_no, (kg_in - kg_out) || ' kg' AS scale FROM weighbridge WHERE kg_in - kg_out < 40",
    'SELECT order_no, SUM(kg_in), SUM(kg_out) FROM weighbridge GROUP BY order_no HAVING SUM(kg_in) - SUM(kg_out) < 40',
    'WITH t AS (SELECT order_no, SUM(kg_in) - SUM(kg_out) AS net FROM weighbridge GROUP BY order_no) SELECT orders.*, net FROM orders JOIN t USING (order_no) WHERE net < 0.1 * pieces * unit_weight',
    'SELECT DISTINCT order_no, net FROM (SELECT order_no, SUM(kg_in - kg_out) OVER (PARTITION BY order_no) AS net FROM weighbridge) WHERE net < 100',
    'SELECT * FROM weighbridge WHERE order_no IN (SELECT order_no FROM orders EXCEPT SELECT order_no FROM index_cards)',
    'SELECT * FROM orders o JOIN weighbridge w ON w.order_no = o.order_no WHERE NOT EXISTS (SELECT 1 FROM index_cards c WHERE c.order_no = o.order_no)',
    'SELECT slip_no, weighed_on, kg_in - kg_out AS goods FROM weighbridge WHERE kg_in - kg_out BETWEEN 0 AND 35',
    'SELECT order_no AS n, kg_in AS full, kg_out AS empty FROM weighbridge WHERE kg_in < 3140 AND kg_out = 3100',
  ],
  b5: [
    'SELECT SUM(crowns) FROM payments WHERE order_no IN (8114, 8171, 8236, 8309, 8377)',
    "SELECT SUM(pieces * unit_price) AS total FROM orders WHERE item = 'Walnut boards'",
    "SELECT SUM(p.crowns) FROM payments p JOIN orders o ON o.order_no = p.order_no WHERE o.item LIKE 'walnut%'",
    "SELECT SUM(crowns) FROM payments JOIN suppliers USING (supplier_id) WHERE name LIKE 'Nord%wald%'",
    "SELECT bank_account, SUM(crowns) FROM payments JOIN suppliers ON suppliers.supplier_id = payments.supplier_id WHERE bank_account = '7731-905' GROUP BY bank_account",
    'WITH empty AS (SELECT order_no FROM weighbridge GROUP BY order_no HAVING SUM(kg_in - kg_out) < 40) SELECT SUM(crowns) FROM payments WHERE order_no IN empty',
    'SELECT SUM(crowns) FROM payments WHERE supplier_id IN (41, 57)',
    "SELECT order_no, crowns, SUM(crowns) OVER (ORDER BY paid_on) AS so_far FROM payments WHERE supplier_id IN (41, 57)",
    'SELECT SUM(crowns) FROM payments p WHERE NOT EXISTS (SELECT 1 FROM index_cards c WHERE c.order_no = p.order_no)',
    "SELECT COUNT(*), SUM(pieces), SUM(pieces * unit_price), MIN(ordered_on), MAX(ordered_on) FROM orders WHERE unit_price = 840",
  ],
  b6: [
    "SELECT orders.order_no, staff.name FROM orders JOIN staff ON staff.desk = orders.desk WHERE item = 'Walnut boards'",
    "SELECT DISTINCT name, item FROM staff JOIN orders USING (desk) WHERE item = 'Walnut boards'",
    "SELECT staff.name, ordered_on FROM staff JOIN orders USING (desk) WHERE item = 'Walnut boards'",
    "SELECT DISTINCT staff.name, suppliers.name FROM staff JOIN orders USING (desk) JOIN suppliers USING (supplier_id) WHERE item = 'Walnut boards'",
    'SELECT s.name, COUNT(*) AS n, SUM(o.pieces * o.unit_price) AS crowns FROM orders o, staff s WHERE s.desk = o.desk AND o.supplier_id IN (41, 57) GROUP BY s.name',
    "SELECT o.*, (SELECT name FROM staff s WHERE s.desk = o.desk) AS who FROM orders o WHERE o.item = 'Walnut boards'",
    "SELECT * FROM orders NATURAL JOIN staff WHERE order_no IN (8114, 8171, 8236, 8309, 8377)",
    "WITH e AS (SELECT order_no FROM weighbridge GROUP BY 1 HAVING SUM(kg_in - kg_out) < 40) SELECT e.order_no, name, role FROM e JOIN orders USING (order_no) JOIN staff USING (desk)",
    'SELECT name, item FROM orders JOIN staff ON staff.desk = orders.desk WHERE order_no = 8377',
    "SELECT orders.order_no, orders.desk, suppliers.name, staff.name FROM orders JOIN suppliers USING (supplier_id) JOIN staff USING (desk) WHERE item = 'Walnut boards'",
  ],
  b8: [
    "SELECT card, ordered_on FROM index_cards JOIN orders ON orders.order_no = index_cards.order_no WHERE desk = 'C' ORDER BY ordered_on",
    "SELECT * FROM orders JOIN index_cards USING (order_no) WHERE desk = 'C'",
    "SELECT desk, SUBSTR(card, -2) AS person, MIN(ordered_on), MAX(ordered_on) FROM orders JOIN index_cards ON index_cards.order_no = orders.order_no WHERE desk = 'C' GROUP BY desk, person",
    "SELECT desk, SUBSTR(card, -2) AS person, COUNT(*) FROM orders JOIN index_cards USING (order_no) GROUP BY 1, 2",
    "SELECT order_no, card FROM index_cards WHERE order_no IN (SELECT order_no FROM orders WHERE desk = 'C')",
    "WITH c AS (SELECT * FROM orders WHERE desk = 'C') SELECT c.ordered_on, c.desk, i.card FROM c JOIN index_cards i ON i.order_no = c.order_no",
    "SELECT DISTINCT desk, RIGHT(card, 2) AS initials FROM orders JOIN index_cards USING (order_no)",
    "SELECT desk, ordered_on, card, LAG(card) OVER (ORDER BY ordered_on) AS before FROM orders JOIN index_cards USING (order_no) WHERE desk = 'C'",
    "SELECT * FROM orders o JOIN index_cards c ON c.order_no = o.order_no WHERE desk = 'C' AND ordered_on < '1998-11-21' ORDER BY ordered_on DESC LIMIT 5",
    "SELECT card, desk FROM index_cards NATURAL JOIN orders WHERE card LIKE '%CH'",
    // The lunches: claimed at desk C, paid to him
    "SELECT * FROM expenses JOIN staff ON staff.bank_account = expenses.paid_to WHERE expenses.desk = 'C'",
    "SELECT expenses.desk, name, claimed_on, what FROM expenses JOIN staff ON staff.bank_account = paid_to WHERE expenses.desk = 'C'",
    'SELECT expenses.desk, name, COUNT(*), MIN(claimed_on), MAX(claimed_on) FROM expenses JOIN staff ON staff.bank_account = paid_to GROUP BY 1, 2',
    "SELECT * FROM expenses WHERE desk = 'C' AND paid_to = '7731-881'",
  ],
  b9: [
    "SELECT claim_no, claimed_on, desk, what, name FROM expenses JOIN suppliers ON expenses.paid_to = suppliers.bank_account WHERE name LIKE 'Nord%'",
    "SELECT claim_no, paid_to FROM expenses WHERE paid_to = '7731-905'",
    "SELECT * FROM expenses WHERE paid_to = '7731-905'",
    "SELECT * FROM expenses WHERE paid_to = (SELECT bank_account FROM suppliers WHERE name = 'Nordwald Timber')",
    "SELECT * FROM expenses e WHERE EXISTS (SELECT 1 FROM suppliers s WHERE s.bank_account = e.paid_to AND s.name NOT LIKE 'Harbour%')",
    'SELECT * FROM expenses WHERE paid_to IN (SELECT bank_account FROM suppliers JOIN orders USING (supplier_id) WHERE item = \'Walnut boards\')',
    "SELECT what, paid_to FROM expenses WHERE paid_to NOT IN (SELECT bank_account FROM staff) AND paid_to <> '7731-044'",
    "SELECT DISTINCT claim_no, paid_to, crowns FROM expenses, suppliers WHERE paid_to = bank_account AND town = 'Karsund'",
    "WITH w AS (SELECT DISTINCT bank_account FROM suppliers WHERE name LIKE 'Nord%ald%') SELECT claimed_on, desk, what, crowns, paid_to FROM expenses JOIN w ON w.bank_account = paid_to",
    'SELECT paid_to, COUNT(*), MIN(what) FROM expenses GROUP BY paid_to HAVING paid_to NOT IN (SELECT bank_account FROM staff) AND COUNT(*) = 1',
    'SELECT e.what, s.name FROM suppliers s JOIN expenses e ON e.paid_to = s.bank_account WHERE s.supplier_id IN (41, 57)',
  ],
};

/** Tempting, wrong, and what Mrs Moll should say about it. */
const WRONG: [BoxId, string, RegExp][] = [
  ['b1', "SELECT * FROM orders WHERE item = 'Walnut'", /empty sheet/],
  ['b1', "SELECT * FROM orders WHERE item = 'Walnut boards'", /several lots/],
  ['b1', 'SELECT * FROM orders', /652 rows/],
  ['b1', 'SELECT * FROM orders WHERE order_no = 8114', /not the walnut that burned/],
  ['b1', 'SELECT * FROM orders WHERE pieces = 100', /100 bundles|with company|That is the one/],
  ['b1', 'SELECT * FROM orders WHERE order_no = 7800', /nothing to do with the claim/],
  ['b1', "SELECT * FROM orders WHERE ordered_on BETWEEN '1998-11-10' AND '1998-11-16'", /with company/],
  ['b2', 'SELECT * FROM orders WHERE order_no = 8377', /not have is a weight/],
  ['b2', 'SELECT pieces * unit_weight FROM orders WHERE order_no = 8377', /should have weighed/],
  ['b2', 'SELECT * FROM weighbridge', /Only the walnut of 16 November/],
  ['b2', 'SELECT * FROM weighbridge WHERE order_no = 7750', /somebody else/],
  // Director's 31 kilos on an honest lorry, beside that lorry's own order number
  ['b2', 'SELECT order_no, kg_in - kg_out - pieces * unit_weight AS dog FROM weighbridge JOIN orders USING (order_no) WHERE remark LIKE \'%Director%\' AND item <> \'Walnut boards\' ORDER BY order_no DESC LIMIT 1', /somebody else/],
  ['b2', 'SELECT order_no, 31 AS pieces FROM orders WHERE order_no = 7750', /somebody else/],
  ['b2', 'SELECT * FROM payments WHERE order_no = 8377', /not have is a weight/],
  ['b4', 'SELECT SUM(kg_in - kg_out) AS goods FROM weighbridge GROUP BY order_no HAVING goods < 40', /order_no column/],
  ['b4', 'SELECT * FROM weighbridge WHERE order_no = 8377', /I see one/],
  ['b4', "SELECT * FROM orders WHERE supplier_id = 41", /Three, all from one supplier/],
  ['b4', "SELECT order_no FROM weighbridge GROUP BY order_no HAVING SUM(kg_in - kg_out) BETWEEN 1 AND 40", /dog stayed at home/],
  ['b4', 'SELECT * FROM weighbridge WHERE remark LIKE \'%Director%\'', /honest deliveries/],
  ['b4', 'SELECT o.order_no FROM orders o JOIN weighbridge w USING (order_no) WHERE kg_in - kg_out < 0.9 * pieces * unit_weight', /two trips/],
  ['b4', 'SELECT o.order_no FROM orders o JOIN weighbridge w USING (order_no) GROUP BY o.order_no HAVING SUM(kg_in - kg_out) < 0.8 * pieces * unit_weight', /Murray & Pike/],
  ['b4', "SELECT o.order_no FROM orders o JOIN weighbridge w USING (order_no) WHERE supplier_id <> 28 GROUP BY o.order_no HAVING SUM(kg_in - kg_out) < 0.95 * pieces * unit_weight", /two crates short/],
  ['b4', "SELECT o.order_no, COALESCE(SUM(kg_in - kg_out), 0) AS goods FROM orders o LEFT JOIN weighbridge w USING (order_no) WHERE carrier = 'lorry' GROUP BY 1 HAVING goods < 40", /frozen/],
  ['b4', 'SELECT * FROM weighbridge', /carrying what they said/],
  ['b4', "SELECT o.order_no, COALESCE(SUM(kg_in - kg_out), 0) AS goods FROM orders o LEFT JOIN weighbridge w USING (order_no) GROUP BY 1 HAVING goods < 40", /rows/],
  ...([
    "SELECT * FROM orders WHERE item = 'Walnut boards'",
    'SELECT order_no FROM orders EXCEPT SELECT order_no FROM index_cards',
    "SELECT payment_no, crowns FROM payments WHERE supplier_id IN (41, 57)",
    'SELECT order_no FROM weighbridge WHERE kg_in - kg_out < 40',
    'SELECT order_no, kg_in - kg_out < 40 AS light FROM weighbridge WHERE kg_in - kg_out < 40',
    "SELECT order_no, pieces * unit_weight AS paper FROM orders WHERE item = 'Walnut boards'",
    'SELECT order_no, 31 AS kg FROM orders WHERE supplier_id IN (41, 57)',
  ].map((sql) => ['b4', sql, /what the scale said beside them/] as [BoxId, string, RegExp])),
  ['b5', 'SELECT SUM(crowns) FROM payments WHERE supplier_id = 41', /both/],
  ['b5', 'SELECT SUM(crowns) FROM payments WHERE supplier_id = 57', /both/],
  ['b5', 'SELECT * FROM payments WHERE supplier_id IN (41, 57)', /add them up/],
  ['b5', 'SELECT bank_account, SUM(crowns) FROM payments JOIN suppliers USING (supplier_id) GROUP BY bank_account', /One number, please/],
  ['b5', 'SELECT crowns FROM payments WHERE supplier_id IN (41, 57)', /add them up/],
  ['b5', 'SELECT supplier_id, SUM(crowns) FROM payments WHERE supplier_id IN (41, 57) GROUP BY supplier_id', /add them up/],
  ['b5', 'SELECT * FROM payments WHERE order_no = 8377', /last one/],
  ['b5', 'SELECT SUM(crowns) FROM payments', /what left the bank/],
  ...([
    "SELECT * FROM staff WHERE desk = 'C'",
    "SELECT name FROM staff WHERE desk = 'C'",
    "SELECT * FROM staff WHERE desk IN (SELECT desk FROM orders WHERE item LIKE '%walnut%')",
    "SELECT DISTINCT name FROM staff JOIN orders USING (desk) WHERE item = 'Walnut boards'",
    "SELECT name, COUNT(*) FROM staff JOIN orders USING (desk) WHERE item = 'Walnut boards' GROUP BY name",
  ].map((sql) => ['b6', sql, /only a rumour/] as [BoxId, string, RegExp])),
  ...([
    "SELECT name, item, ordered_on FROM orders JOIN staff USING (desk) WHERE desk = 'C' AND ordered_on > '1998-11-22'",
    "SELECT name, ordered_on FROM orders JOIN staff USING (desk) WHERE desk = 'C' AND ordered_on > '1998-11-22'",
    "SELECT name, item, ordered_on FROM orders JOIN staff USING (desk) WHERE desk = 'C' AND ordered_on BETWEEN '1998-11-10' AND '1998-11-20'",
    "SELECT order_no, name FROM orders JOIN staff USING (desk) WHERE desk = 'C' AND ordered_on BETWEEN '1998-11-10' AND '1998-11-20'",
    "SELECT name, what FROM expenses JOIN staff USING (desk) WHERE desk = 'C' AND claimed_on LIKE '1998-07%'",
  ].map((sql) => ['b6', sql, /beside other orders/] as [BoxId, string, RegExp])),
  ['b6', "SELECT DISTINCT desk FROM orders WHERE item = 'Walnut boards'", /desk cannot sign/i],
  ['b6', 'SELECT * FROM staff', /most of the staff/],
  ['b6', "SELECT * FROM orders WHERE item = 'Walnut boards'", /desk cannot sign/i],
  ['b6', "SELECT name, item, ordered_on FROM orders JOIN staff USING (desk) WHERE desk = 'C'", /Only the walnut/],
  ['b6', "SELECT order_no, name FROM orders JOIN suppliers USING (supplier_id) WHERE item = 'Walnut boards'", /who sold it/],
  ['b6', 'SELECT * FROM suppliers WHERE supplier_id = 41', /who sold it/],
  ['b6', 'SELECT * FROM suppliers', /do not see a name/],
  ['b6', "SELECT order_no, item FROM orders WHERE item = 'Walnut boards'", /do not see a name/],
  ['b6', "SELECT order_no, name FROM orders JOIN staff USING (desk) WHERE item = 'Peppermint tea' AND desk = 'C'", /other orders/],
  ...([
    "SELECT order_no, item, name FROM orders, staff WHERE item = 'Walnut boards' AND name LIKE 'Casimir%'",
    "SELECT order_no, 'Casimir Halvet' AS who FROM orders WHERE item = 'Walnut boards'",
    "SELECT order_no, item, name FROM orders, staff WHERE item = 'Walnut boards' AND name LIKE 'Olle%'",
  ].map((sql) => ['b6', sql, /not what the staff table says/] as [BoxId, string, RegExp])),
  // Joined by desk, or not joined at all: his account beside her name, or his name beside everything
  ...([
    "SELECT * FROM expenses JOIN staff USING (desk) WHERE desk = 'C'",
    "SELECT * FROM expenses JOIN staff ON staff.desk = expenses.desk WHERE paid_to = '7731-881'",
    "SELECT expenses.desk, name, what FROM expenses, staff WHERE expenses.desk = 'C'",
    "SELECT expenses.desk, name, what FROM expenses, staff WHERE expenses.desk = 'C' AND name LIKE 'Casimir%'",
    "SELECT claim_no, expenses.desk, name FROM expenses, staff WHERE expenses.desk = 'C' AND name LIKE 'Casimir%'",
    "SELECT orders.desk, name, item, ordered_on FROM orders, staff WHERE orders.desk = 'C' AND name LIKE 'Casimir%' AND ordered_on LIKE '1998-03%'",
    'SELECT * FROM staff',
  ].map((sql) => ['b8', sql, /ought to meet/] as [BoxId, string, RegExp])),
  ['b8', 'SELECT * FROM expenses JOIN staff ON staff.bank_account = expenses.paid_to', /One desk would be enough/],
  ['b8', "SELECT * FROM index_cards WHERE card LIKE '%CH'", /do not know the desk/],
  ['b8', "SELECT card FROM index_cards WHERE card LIKE '%CH'", /do not know the desk/],
  ['b8', "SELECT DISTINCT SUBSTR(card, -2) FROM index_cards", /do not know the desk/],
  ['b8', 'SELECT * FROM index_cards', /One desk would be enough/],
  ['b8', "SELECT * FROM staff WHERE desk = 'C'", /ought to meet/],
  ['b8', "SELECT * FROM orders WHERE item = 'Peppermint tea'", /tea is not a signature/],
  ['b8', "SELECT card, ordered_on FROM index_cards JOIN orders USING (order_no) WHERE desk = 'C' AND ordered_on > '1998-11-22'", /before 23 November/],
  ['b8', "SELECT * FROM orders WHERE desk = 'C'", /ought to meet/],
  ['b9', 'SELECT * FROM expenses', /enjoying the crowd/],
  ...([
    'SELECT claim_no, claimed_on, desk, what, name FROM expenses JOIN suppliers ON expenses.paid_to = suppliers.bank_account',
    'SELECT claim_no, paid_to FROM expenses JOIN suppliers ON bank_account = paid_to',
    'SELECT * FROM expenses e WHERE EXISTS (SELECT 1 FROM suppliers s WHERE s.bank_account = e.paid_to)',
    'SELECT paid_to, COUNT(*), MIN(what) FROM expenses GROUP BY paid_to HAVING paid_to NOT IN (SELECT bank_account FROM staff)',
  ].map((sql) => ['b9', sql, /among the coffees/] as [BoxId, string, RegExp])),
  ['b9', "SELECT * FROM expenses WHERE claimed_on BETWEEN '1998-07-20' AND '1998-07-29'", /with company/],
  ['b9', "SELECT claim_no, what, crowns FROM expenses WHERE what LIKE '%Paperless%'", /account beside it/],
  ['b9', "SELECT * FROM suppliers WHERE bank_account = '7731-905'", /Where else/],
  ['b9', 'SELECT * FROM payments JOIN suppliers USING (supplier_id) WHERE bank_account = \'7731-905\'', /no business being/],
  ['b9', "SELECT * FROM expenses WHERE paid_to = '7731-044'", /not coffee/],
  ['b9', "SELECT * FROM expenses WHERE paid_to = '7731-208'", /somebody innocent/],
  ['b9', "SELECT * FROM expenses WHERE paid_to = '7731-096'", /somebody innocent/],
  ['b9', "SELECT * FROM expenses WHERE paid_to = '7731-881'", /His own account/],
  ['b9', "SELECT claim_no, what, name, bank_account FROM expenses JOIN staff ON paid_to = bank_account WHERE name LIKE 'Casimir%'", /His own account/],
  ['b9', 'SELECT * FROM expenses JOIN staff ON paid_to = bank_account', /went back to the people/],
  ['b9', 'SELECT claimed_on, what, name FROM expenses JOIN staff ON paid_to = bank_account', /went back to the people/],
  ['b9', "SELECT what, crowns FROM expenses WHERE what LIKE '%coffee%'", /not coffee/],
];

describe('results that must be accepted', () => {
  for (const [box, list] of Object.entries(RIGHT)) {
    it.each(list!)(`${box}: %s`, (sql) => { const v = judge(box as BoxId, sql); expect(v.ok, v.say).toBe(true); });
  }
  it('has at least eight different ways for every box that wants a result', () => {
    for (const b of BOXES) if (b.slots.some((s) => s.kind === 'result')) expect(RIGHT[b.id]!.length).toBeGreaterThanOrEqual(8);
  });
});

describe('tempting results that must be refused, with the reply that helps', () => {
  it.each(WRONG)('%s: %s', (box, sql, reply) => { const v = judge(box, sql); expect(v.say).toMatch(reply); if (!/month after month|That is the one/.test(reply.source)) expect(v.ok).toBe(false); });
});

describe('Benno', () => {
  const inHint = (box: BoxId, sql: string) => { expect(boxById(box).hints[2]).toContain(sql.split(' WHERE ')[0]); return sql; };
  it.each<[BoxId, string]>([
    ['b1', "SELECT * FROM orders WHERE item = 'Walnut boards' AND pieces = 100"],
    ['b2', 'SELECT kg_in, kg_out, kg_in - kg_out AS goods, remark FROM weighbridge WHERE order_no = 8377'],
    ['b4', 'SELECT order_no, kg_in - kg_out AS goods, remark FROM weighbridge WHERE kg_in - kg_out < 40'],
    ['b5', 'SELECT SUM(crowns) FROM payments WHERE order_no IN (8114, 8171, 8236, 8309, 8377)'],
    ['b6', "SELECT orders.order_no, staff.name FROM orders JOIN staff ON staff.desk = orders.desk WHERE item = 'Walnut boards'"],
    ['b8', "SELECT card, ordered_on FROM index_cards JOIN orders ON orders.order_no = index_cards.order_no WHERE desk = 'C' ORDER BY ordered_on"],
    ['b9', "SELECT claim_no, claimed_on, desk, what, name FROM expenses JOIN suppliers ON expenses.paid_to = suppliers.bank_account WHERE name LIKE 'Nord%'"],
  ])('the third hint for %s works as written', (box, sql) => {
    const v = judge(box, inHint(box, sql));
    expect(v.ok, v.say).toBe(true);
  });
  it('the hint for the pocket is one claim, once for each spelling', () => {
    const sql = "SELECT claim_no, claimed_on, desk, what, name FROM expenses JOIN suppliers ON expenses.paid_to = suppliers.bank_account WHERE name LIKE 'Nord%'";
    expect(boxById('b9').hints[2]).toBe(sql);
    const r = ask(sql);
    expect(r.rows).toHaveLength(2);
    expect(new Set(r.rows.map((x) => x[0]))).toEqual(new Set([office.index.slipUpClaim]));
    expect(new Set(r.rows.map((x) => x[4])).size).toBe(2);
  });
  it('the hint for desk C reads CH until 20 November and ID after it', () => {
    const r = ask("SELECT card, ordered_on FROM index_cards JOIN orders ON orders.order_no = index_cards.order_no WHERE desk = 'C' ORDER BY ordered_on");
    for (const [card, on] of r.rows) expect(String(card).slice(-2)).toBe(String(on) <= '1998-11-20' ? 'CH' : 'ID');
    expect(r.rows.length).toBeGreaterThan(20);
  });
});

describe('the manual', () => {
  const example = (id: string) => ask(MANUAL.find((p) => p.id === id)!.example!);
  it('asking: dog biscuits by the boxful', () => { const r = example('asking'); expect(r.rows.length).toBeGreaterThan(3); expect(r.rows.every((x) => Number(x[6]) > 5 && x[5] === 'Dog biscuits')).toBe(true); });
  it('sorting: ten dearest orders', () => expect(example('sorting').rows).toHaveLength(10));
  it('joining: what Olle ordered, and from whom', () => { const r = example('joining'); expect(r.columns).toEqual(['order_no', 'item', 'name']); expect(r.rows.length).toBeGreaterThan(20); });
  it('likeness: one loud slip', () => expect(example('likeness').rows).toHaveLength(1));
  it('sums: one row, three payments', () => { const r = example('sums'); expect(r.rows).toHaveLength(1); expect(r.rows[0][0]).toBe(3); });
  it('heaps: every desk that ordered more than twenty times', () => { const r = example('heaps'); expect(r.rows.length).toBeGreaterThan(3); expect(r.rows.every((x) => Number(x[1]) > 20)).toBe(true); });
  it('odd: gives nothing, every month', () => expect(example('odd').rows).toEqual([]));
  it('cards: all the brass is Remi Kask\u2019s, in the order it was filed', () => {
    const r = example('cards');
    expect(r.rows.length).toBeGreaterThan(10);
    for (const [card, person] of r.rows) { expect(card).toMatch(/^BR-/); expect(person).toBe('RK'); }
    expect(r.rows.map((x) => String(x[2]))).toEqual(r.rows.map((x) => String(x[2])).sort());
  });
});

describe('papers', () => {
  const all: PaperId[] = ['appointment', 'cover', 'claim', 'police', 'statements', 'licence', 'murray', 'scale', 'fairclaim', 'clipping', 'register', 'notice', 'deskcard', 'watchman', 'locksmith', 'hospital', 'letter', 'parcel'];
  it.each<[BoxId, PaperId]>([['b3', 'licence'], ['b7', 'register'], ['b8', 'notice'], ['b10', 'hospital']])('%s wants only the %s', (box, right) => {
    for (const p of all) { const v = judgePaper(box, p, true); expect(v.ok).toBe(p === right); expect(v.say.length).toBeGreaterThan(5); }
  });
  it('the notice counts only when the back has been seen', () => expect(judgePaper('b8', 'notice', false)).toMatchObject({ ok: false, say: expect.stringMatching(/only shown me the front/) }));
});

describe('found by the independent reviewer', () => {
  const good: [BoxId, string][] = [
    ['b1', "SELECT item, pieces*unit_price AS total FROM orders WHERE item='Walnut boards' AND pieces=100"],
    ['b1', "SELECT ordered_on, item FROM orders WHERE item='Walnut boards' AND pieces=100"],
    ['b1', "SELECT item, crowns FROM orders JOIN payments USING (order_no) WHERE item='Walnut boards' AND pieces=100"],
    ['b2', 'SELECT order_no, kg_out - kg_in AS diff FROM weighbridge WHERE order_no=8377'],
    ['b2', 'SELECT kg_out - kg_in AS diff FROM weighbridge WHERE order_no=8377'],
    ['b5', "SELECT printf('%,d', SUM(crowns)) FROM payments WHERE order_no IN (8114, 8171, 8236, 8309, 8377)"],
    ['b5', "SELECT SUM(crowns) || ' crowns' FROM payments WHERE order_no IN (8114, 8171, 8236, 8309, 8377)"],
    ['b8', "SELECT ordered_on, SUBSTR(card, -2) AS person FROM index_cards JOIN orders ON orders.order_no = index_cards.order_no WHERE desk = 'C' ORDER BY ordered_on"],
    ['b8', "SELECT SUBSTR(card,-2), MIN(ordered_on), MAX(ordered_on), COUNT(*) FROM index_cards JOIN orders USING (order_no) WHERE desk='C' GROUP BY 1"],
    ['b8', "SELECT o.desk, s.name, MIN(o.ordered_on) AS a, MAX(o.ordered_on) AS b FROM orders o JOIN index_cards c USING (order_no) JOIN staff s ON SUBSTR(c.card,-2) = SUBSTR(s.name,1,1) || SUBSTR(s.name, INSTR(s.name,' ')+1, 1) WHERE o.desk='C' GROUP BY 1, 2"],
    ['b9', "SELECT desk, crowns, paid_to, claimed_on FROM expenses WHERE paid_to='7731-905'"],
  ];
  it.each(good)('%s accepts %s', (box, sql) => expect(judge(box, sql).say + judge(box, sql).ok).toMatch(/true$/));
  const bad: [BoxId, string, RegExp][] = [
    ['b1', "SELECT item, pieces*unit_price AS total FROM orders WHERE item='Walnut boards' AND pieces=70", /./],
    ['b2', 'SELECT kg_in FROM weighbridge WHERE order_no=8377', /one weight/],
    ['b5', "SELECT printf('%,d', SUM(crowns)) FROM payments", /./],
    ['b8', "SELECT ordered_on, SUBSTR(card, -2) AS person FROM index_cards JOIN orders USING (order_no) WHERE desk = 'F'", /./],
    ['b8', "SELECT ordered_on, SUBSTR(card, -2) AS person FROM index_cards JOIN orders USING (order_no) WHERE card LIKE '%CH' OR card LIKE '%ID'", /do not know the desk/],
    ['b8', "SELECT filed_on, SUBSTR(card, -2) AS person FROM index_cards WHERE card LIKE '%CH' OR card LIKE '%ID'", /do not know the desk/],
    ['b9', "SELECT desk, paid_to FROM expenses WHERE paid_to='7731-905'", /which claim/],
    ['b9', "SELECT crowns, claimed_on FROM expenses WHERE paid_to='7731-905'", /account beside it/],
    ['b9', 'SELECT * FROM payments WHERE crowns = 640', /./],
  ];
  it.each(bad)('%s refuses %s', (box, sql, say) => { const v = judge(box, sql); expect(v.ok, v.say).toBe(false); expect(v.say).toMatch(say); });
});
