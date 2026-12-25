import { beforeAll, describe, expect, it } from 'vitest';
import { openOffice } from '../src/db/engine';
import type { Office } from '../src/db/contract';
import { isMonthlyCheck, rewardsFor } from '../src/story/detect';
import { MANUAL } from '../src/story/machine';
import type { RewardId } from '../src/story/rewards';

let office: Office;
beforeAll(async () => { office = await openOffice(); office.insertDisk(); });

const earns = (sql: string): RewardId[] => {
  const o = office.run(sql);
  if (!o.ok) throw new Error(`${o.message} (${o.raw})\n${sql}`);
  return [...rewardsFor(o.result, office.index), ...(isMonthlyCheck(sql, o.result) ? (['everyMonth'] as const) : [])];
};

describe('each small stamp can be earned by a natural question', () => {
  it.each<[RewardId, string]>([
    ['haystack', 'SELECT * FROM orders'],
    ['haystack', 'SELECT order_no, item, name FROM orders JOIN suppliers USING (supplier_id)'],
    ['goodDog', "SELECT * FROM weighbridge WHERE remark LIKE '%Director%'"],
    ['goodDog', "SELECT weighed_on, kg_in - kg_out - pieces * unit_weight AS dog, remark FROM weighbridge JOIN orders USING (order_no) WHERE remark LIKE '%Director%' AND item <> 'Walnut boards' ORDER BY weighed_on"],
    ['goodDog', "SELECT MIN(kg_in - kg_out - pieces * unit_weight), MAX(kg_in - kg_out - pieces * unit_weight) FROM weighbridge JOIN orders USING (order_no) WHERE remark LIKE 'Director%' AND item <> 'Walnut boards'"],
    ['goodDog', "SELECT weighed_on, kg_in - kg_out - pieces * unit_weight AS dog FROM weighbridge JOIN orders USING (order_no) WHERE remark LIKE '%Director%' AND item <> 'Walnut boards'"],
    ['musicLover', "SELECT * FROM expenses WHERE what LIKE '%reeds%'"],
    ['musicLover', "SELECT * FROM expenses WHERE what LIKE '%accordion%'"],
    ['musicLover', "SELECT claimed_on, what, crowns FROM expenses WHERE what LIKE '%music%'"],
    ['teaTime', "SELECT * FROM orders WHERE item = 'Peppermint tea'"],
    ['teaTime', "SELECT ordered_on, desk, item FROM orders WHERE item LIKE '%peppermint%' ORDER BY ordered_on"],
    ['pounds', "SELECT * FROM orders WHERE supplier_id = (SELECT supplier_id FROM suppliers WHERE name LIKE 'Murray%')"],
    ['pounds', "SELECT o.order_no, item, pieces * unit_weight AS book, kg_in - kg_out AS scale FROM orders o JOIN weighbridge USING (order_no) JOIN suppliers USING (supplier_id) WHERE town = 'Leith'"],
    ['pounds', "SELECT o.order_no FROM orders o JOIN weighbridge w USING (order_no) GROUP BY 1 HAVING SUM(kg_in - kg_out) BETWEEN 0.3 * pieces * unit_weight AND 0.6 * pieces * unit_weight"],
    ['noCard', 'SELECT orders.order_no, item, card FROM orders LEFT JOIN index_cards ON index_cards.order_no = orders.order_no WHERE card IS NULL'],
    ['noCard', 'SELECT * FROM orders WHERE order_no NOT IN (SELECT order_no FROM index_cards)'],
    ['noCard', 'SELECT order_no FROM orders EXCEPT SELECT order_no FROM index_cards'],
    ['biscuits', "SELECT item, SUM(pieces * unit_price) AS crowns FROM orders WHERE item IN ('Dog biscuits', 'Peppermint tea') GROUP BY item"],
    ['everyMonth', 'SELECT staff.name FROM staff JOIN suppliers ON staff.bank_account = suppliers.bank_account'],
    ['everyMonth', MANUAL.find((p) => p.id === 'odd')!.example!],
  ])('%s: %s', (id, sql) => expect(earns(sql)).toContain(id));
});

it('every one of Mr Sorn\u2019s musical claims counts as one', () => {
  const list = office.index.accordionClaims;
  expect(list.length).toBeGreaterThan(9);
  const reeds = list.slice(0, 2);
  for (const c of list.slice(2)) expect(earns(`SELECT * FROM expenses WHERE claim_no IN (${[...reeds, c].join(', ')})`)).toContain('musicLover');
});

it('the storekeeper\u2019s beeswax is only beeswax', () => {
  // He buys it once. Repeated five times here, because the stamp needs three lines of music.
  const sql = "SELECT orders.* FROM orders, (SELECT * FROM suppliers LIMIT 5) WHERE item = 'Beeswax, block'";
  const o = office.run(sql);
  expect(o.ok && o.result.rows).toHaveLength(5);
  expect(earns(sql)).toEqual([]);
});

describe('and not by accident', () => {
  it.each([
    'SELECT * FROM staff', 'SELECT * FROM suppliers', 'SELECT * FROM weighbridge', 'SELECT * FROM payments', 'SELECT * FROM expenses', 'SELECT * FROM index_cards',
    'SELECT * FROM orders LIMIT 10', 'SELECT * FROM orders ORDER BY ordered_on DESC LIMIT 10', 'SELECT * FROM orders ORDER BY pieces * unit_price DESC LIMIT 10',
    'SELECT * FROM orders ORDER BY ordered_on DESC LIMIT 12', 'SELECT * FROM weighbridge LIMIT 3', 'SELECT * FROM expenses LIMIT 60', "SELECT * FROM expenses WHERE desk = 'B'",
    'SELECT COUNT(*) FROM orders', "SELECT * FROM orders WHERE item LIKE '%beeswax%'", "SELECT * FROM orders WHERE desk = 'F'", "SELECT * FROM orders WHERE desk = 'E' LIMIT 12",
    "SELECT * FROM orders WHERE item = 'Walnut boards'", 'SELECT * FROM weighbridge WHERE kg_in - kg_out < 40', 'SELECT * FROM weighbridge WHERE order_no = 8377',
    'SELECT desk, COUNT(*) FROM orders GROUP BY desk', 'SELECT item, COUNT(*) FROM orders GROUP BY item ORDER BY 2 DESC LIMIT 10',
    "SELECT * FROM suppliers WHERE name = 'nobody'", "SELECT name FROM staff WHERE bank_account = '7731-905'",
    'SELECT * FROM orders JOIN weighbridge USING (order_no) WHERE order_no = 8377',
  ])('%s', (sql) => expect(earns(sql)).toEqual([]));
});
