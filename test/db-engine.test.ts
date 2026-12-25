import { beforeAll, describe, expect, it } from 'vitest';
import { openOffice } from '../src/db/engine';
import { openTimed } from '../src/db/sqlite';
import type { Office } from '../src/db/contract';
import { EMPTY_QUOTE, ERRORS, FORGERY } from '../src/story/machine';
import type { QueryResult } from '../src/types';

let office: Office;
beforeAll(async () => { office = await openOffice(); });
const rows = (sql: string): QueryResult['rows'] => { const o = office.run(sql); if (!o.ok) throw new Error(`${o.message} (${o.raw})\n${sql}`); return o.result.rows; };
const says = (sql: string): string => { const o = office.run(sql); if (o.ok) throw new Error(`answered: ${sql}`); return o.message; };
const near = (sql: string) => { const o = office.run(sql); if (!o.ok) throw new Error(o.message); expect(o.result.rows).toEqual([]); return o.nearMiss; };
const say = (text: string, one = '', two = '') => text.replaceAll('$1', one).replaceAll('$2', two);

describe('the office', () => {
  it('shows six tables, and a seventh after the disk; the disk can come out again', async () => {
    const o = await openOffice();
    const names = () => o.tables().map((t) => t.name);
    const six = ['staff', 'suppliers', 'orders', 'weighbridge', 'payments', 'expenses'];
    expect(names()).toEqual(six);
    expect(o.run('SELECT * FROM index_cards').ok).toBe(false);
    expect(JSON.stringify(o.run('SELECT * FROM sqlite_master'))).not.toMatch(/index_cards/);
    o.insertDisk(); o.insertDisk();
    expect(names()).toEqual([...six, 'index_cards']);
    expect(o.run('SELECT COUNT(*) FROM index_cards')).toMatchObject({ ok: true, result: { rows: [[647]] } });
    o.ejectDisk!(); expect(names()).toEqual(six);
    o.insertDisk(); expect(o.run('SELECT * FROM index_cards LIMIT 1').ok).toBe(true);
  });
  it('describes its tables truthfully', () => {
    for (const t of office.tables()) {
      expect(rows(`SELECT COUNT(*) FROM ${t.name}`)[0][0]).toBe(t.rows);
      const o = office.run(`SELECT * FROM ${t.name} LIMIT 1`);
      expect(o.ok && o.result.columns).toEqual(t.columns);
      expect(t.note.length).toBeGreaterThan(20);
    }
  });
  it('looks up cards whether or not the disk is in', () => {
    expect(office.card('BR-07-RK')).toMatchObject({ item: 'Brass rod, 12 mm' });
    expect(office.card('WA-00-CH')).toBeUndefined();
    expect(office.card('WA-40-CH')).toBeUndefined();
  });
});

describe('nothing can be damaged', () => {
  it.each(['DROP TABLE orders', 'DELETE FROM orders', "UPDATE staff SET desk = 'A'", 'INSERT INTO staff VALUES (1,2,3,4,5,6)', 'CREATE TABLE x (a)', 'ALTER TABLE orders ADD x', 'PRAGMA query_only = OFF', "ATTACH 'x' AS y", 'VACUUM', '/* hm */ DROP TABLE orders',
    'WITH a AS (SELECT 1) DELETE FROM orders', 'WITH a AS (SELECT 1) UPDATE orders SET desk = 1'])('%s', (sql) => {
    expect(FORGERY.map((f) => f.say)).toContain(says(sql));
    expect(rows('SELECT COUNT(*) FROM orders')).toEqual([[652]]);
  });
  it('a second statement is not run', () => { expect(says('SELECT 1; DROP TABLE orders')).toBe(ERRORS.many); expect(rows('SELECT COUNT(*) FROM orders')).toEqual([[652]]); });
});

describe('a forgotten ON does not freeze the page', () => {
  it('the stop fits this version of sql.js', async () => expect((await openTimed()).canStop).toBe(true));
  it.each(['SELECT COUNT(*) FROM orders, weighbridge, payments, expenses', 'WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) SELECT MAX(x) FROM n', 'SELECT * FROM orders a, orders b, orders c ORDER BY a.item, b.item, c.item', 'SELECT * FROM orders, weighbridge'])('%s', (sql) => {
    const t = performance.now();
    expect(says(sql)).toBe(ERRORS.tooLong);
    expect(performance.now() - t).toBeLessThan(2500);
    expect(rows('SELECT COUNT(*) FROM orders')).toEqual([[652]]);
  });
  it('ordinary large answers are fine', () => expect(rows('SELECT * FROM orders, staff')).toHaveLength(3912));
});

describe('habits', () => {
  const five = [[8114], [8171], [8236], [8309], [8377]];
  it.each([
    'SELECT order_no FROM orders WHERE item = "Walnut boards"',
    'SELECT order_no FROM orders WHERE item = \u2018Walnut boards\u2019',
    'SELECT order_no FROM orders WHERE item = \u201cWalnut boards\u201d',
    "SELECT order_no FROM orders WHERE item = 'Walnut boards\u2019",
    "SELECT order_no FROM orders WHERE item = 'Walnut boards';",
    "SELECT order_no FROM orders WHERE item = 'Walnut boards' ; ; -- thank you",
    "-- the walnut\nSELECT order_no FROM orders /* all of it */ WHERE item = 'Walnut boards'",
    "select ORDER_NO\u00a0from Orders where ITEM ilike 'WALNUT%'",
    "SELECT `order_no` FROM [orders] WHERE LOWER(item) LIKE '%walnut%'",
    "SELECT order_no FROM orders WHERE item ~* '^walnut'",
    "SELECT order_no FROM orders WHERE LEFT(item, 6) = 'Walnut' AND pieces::int > 0",
  ])('%s', (sql) => expect(rows(sql)).toEqual(five));

  it.each<[string, unknown]>([
    ["LEFT('walnut', 3)", 'wal'], ["RIGHT('BR-07-RK', 2)", 'RK'], ["YEAR('1998-11-14')", 1998], ["MONTH('1998-11-14')", 11], ["DAY('1998-11-14')", 14],
    ["TO_CHAR('1998-11-14', 'YYYY-MM')", '1998-11'], ["TO_CHAR('1998-11-14', 'Day DD Month')", 'Saturday 14 November'], ["DATE_FORMAT('1998-11-14', '%Y-%m')", '1998-11'],
    ["STRPOS('walnut', 'nut')", 4], ["POSITION('nut' IN 'walnut')", 4], ["CHARINDEX('nut', 'walnut')", 4], ["CONCAT('a', 1, 'b')", 'a1b'], ['NOW()', '1998-11-30 16:05:00'], ['CURRENT_DATE', '1998-11-30'], ["DATE('now')", '1998-11-30'],
    ["'1998-11-14'::date", '1998-11-14'], ["CAST('1998-11-14' AS DATE)", '1998-11-14'], ["'12'::int + 1", 13], ["(3 + 4)::text || 'x'", '7x'], ["'2.50'::numeric(10,2)", 2.5], ["SUBSTR('abc', 2)::text", 'bc'],
    ["EXTRACT(YEAR FROM '1998-11-14')", 1998], ["EXTRACT(dow FROM '1998-11-14')", 6], ["DATE_TRUNC('month', '1998-11-14')", '1998-11-01'], ["DATEDIFF('1998-11-16', '1998-11-14')", 2], ["DAYNAME('1998-11-14')", 'Saturday'],
    ["SUBSTRING('walnut' FROM 4 FOR 3)", 'nut'], ["LEN('walnut')", 6], ['GREATEST(1, 5, 3)', 5], ['LEAST(4, 2)', 2], ["LPAD('7', 2, '0')", '07'], ["DATE '1998-11-14'", '1998-11-14'], ["SPLIT_PART('BR-07-RK', '-', 3)", 'RK'], ['ROUND(2.567, 1)', 2.6], ["YEAR(NULL)", null],
  ])('SELECT %s', (what, answer) => expect(rows(`SELECT ${what}`)).toEqual([[answer]]));

  it('joins from the other side', () => {
    expect(rows('SELECT o.order_no FROM weighbridge w FULL JOIN orders o ON o.order_no = w.order_no').length).toBeGreaterThan(650);
    expect(rows('SELECT o.order_no FROM weighbridge w RIGHT JOIN orders o ON o.order_no = w.order_no').length).toBeGreaterThan(650);
    expect(rows('SELECT * FROM orders LEFT JOIN (SELECT 1 AS x) ON 1 = 1 LIMIT 3')).toHaveLength(3);
  });
  it('TOP, FETCH FIRST, SHOW TABLES, DESCRIBE', () => {
    expect(rows('SELECT TOP 5 * FROM orders ORDER BY pieces')).toHaveLength(5);
    expect(rows('SELECT * FROM orders FETCH FIRST 4 ROWS ONLY')).toHaveLength(4);
    expect(rows('SHOW TABLES')).toHaveLength(6);
    expect(rows('DESCRIBE staff;').map((r) => r[0])).toEqual(['desk', 'name', 'role', 'started_on', 'monthly_pay', 'bank_account']);
  });
  it('keeps the question as it was typed', () => { const o = office.run('SELECT NOW()::text;'); expect(o.ok && o.result.sql).toBe('SELECT NOW()::text;'); });
});

describe('nothing found, but nearly', () => {
  it.each<[string, string | undefined]>([
    ["SELECT * FROM orders WHERE item = 'walnut boards'", 'case'], ["SELECT * FROM staff WHERE desk = 'c'", 'case'], ["SELECT * FROM staff WHERE name IN ('irma dolk')", 'case'], ["SELECT * FROM orders WHERE item = 'WALNUT BOARDS' AND pieces = 100", 'case'],
    ["SELECT * FROM orders WHERE item = '%walnut%'", 'like'], ["SELECT * FROM orders WHERE item = 'Walnut'", 'like'], ["SELECT * FROM orders WHERE item LIKE 'walnut'", 'like'],
    ['SELECT * FROM orders WHERE ordered_on = 1998-11-14', 'quote'], ['SELECT * FROM orders WHERE ordered_on = 1998-3-17', 'date'], ["SELECT * FROM orders WHERE ordered_on = '14.11.1998'", 'date'], ["SELECT * FROM orders WHERE ordered_on = '14 November 1998'", 'date'], ["SELECT * FROM orders WHERE ordered_on = '11/14/1998'", 'date'],
    ["SELECT * FROM orders WHERE ordered_on = '1996-05-05'", undefined], ["SELECT * FROM orders WHERE item = 'Oak boards'", undefined], ["SELECT * FROM orders WHERE item = 'walnut boards' AND pieces = 3", undefined],
    ['SELECT staff.name FROM staff JOIN suppliers ON suppliers.bank_account = staff.bank_account', undefined],
  ])('%s: %s', (sql, why) => expect(near(sql)).toBe(why));
});

describe('a forgotten quote makes a subtraction', () => {
  it.each([
    ['SELECT * FROM expenses WHERE paid_to = 7731-905', '7731-905'], ['SELECT * FROM suppliers WHERE bank_account IN (7731-905)', '7731-905'],
    ['SELECT name FROM staff WHERE bank_account = 7731-905', '7731-905'], ['SELECT * FROM orders WHERE ordered_on = 1998-11-14', '1998-11-14'],
    ['SELECT * FROM orders WHERE ordered_on BETWEEN 1998-11-01 AND 1998-11-30', '1998-11-01'], ['SELECT * FROM orders WHERE ordered_on = 1998-11-15', '1998-11-15'],
  ])('%s', (sql, wrote) => expect(office.run(sql)).toMatchObject({ ok: true, nearMiss: 'quote', hint: say(EMPTY_QUOTE, wrote) }));
  it.each(['SELECT * FROM orders WHERE order_no = 8377-100000', 'SELECT * FROM orders WHERE pieces = 7731 - 905', "SELECT * FROM staff WHERE bank_account = '7731-905'"])('but not %s', (sql) => {
    const o = office.run(sql);
    expect(o.ok && o.result.rows).toEqual([]);
    expect(o).not.toHaveProperty('hint'); expect(o).not.toHaveProperty('nearMiss');
  });
});

describe('mistakes, in her words', () => {
  it.each<[string, string]>([
    ['SELECT itme FROM orders', say(ERRORS.noColumnNear, 'itme', 'item')],
    ['SELECT o.itme FROM orders o', say(ERRORS.noColumnNear, 'o.itme', 'o.item')],
    ['SELECT quantity FROM orders', say(ERRORS.noColumnNear, 'quantity', 'pieces')],
    ['SELECT date FROM weighbridge', say(ERRORS.noColumnNear, 'date', 'weighed_on')],
    ['SELECT kg_in FROM orders', say(ERRORS.noColumnNear, 'kg_in', 'weighbridge.kg_in')],
    ['SELECT zebra FROM orders', say(ERRORS.noColumn, 'zebra')],
    ['SELECT * FROM orders WHERE item = Walnut', say(ERRORS.noColumnQuote, 'Walnut')],
    ['SELECT * FROM orders WHERE item = Walnut boards AND pieces = 100', say(ERRORS.noColumnQuote, 'Walnut boards')],
    ['SELECT * FROM orders WHERE item LIKE %walnut%', say(ERRORS.noColumnQuote, '%walnut%')],
['SELECT * FROM suppliers WHERE name = Nord-Wald Timber', say(ERRORS.noColumnQuote, 'Nord-Wald Timber')], ["SELECT * FROM suppliers WHERE name = BR-07-RK", say(ERRORS.noColumnQuote, 'BR-07-RK')],
    ['SELECT * FROM orders WHERE pieces = order_no-unit_wieght', say(ERRORS.noColumnNear, 'unit_wieght', 'unit_weight')],
    ['SELECT * FROM orders WHERE desk = C', say(ERRORS.noColumnQuote, 'C')],
    ['SELECT * FROM ordres', say(ERRORS.noTableNear, 'ordres', 'orders')],
    ['SELECT * FROM supplier', say(ERRORS.noTableNear, 'supplier', 'suppliers')],
    ['SELECT * FROM order', say(ERRORS.noTableNear, 'order', 'orders')],
    ['SELECT * FROM lamps', say(ERRORS.noTable, 'lamps')],
    ['SELECT order_no FROM orders JOIN weighbridge ON orders.order_no = weighbridge.order_no', say(ERRORS.ambiguous, 'order_no')],
    ['SELECT name FROM staff JOIN suppliers ON staff.bank_account = suppliers.bank_account', say(ERRORS.ambiguous.replace('orders.', 'staff.'), 'name')],
    ['SELECT order_no FROM weighbridge WHERE SUM(kg_in - kg_out) < 40 GROUP BY order_no', ERRORS.aggregateWhere],
    ['SELECT order_no, FROM orders', say(ERRORS.syntaxNear, 'FROM')],
    ['SELECT * FROM orders WHERE (item = 1', ERRORS.incomplete], ["SELECT * FROM orders WHERE item = 'Walnut", ERRORS.incomplete], ['SELECT * FROM orders WHERE', ERRORS.incomplete],
    ['SELECT 1; SELECT 2', ERRORS.many], ['SELECT WEIGH(item) FROM orders', say(ERRORS.noFunction, 'WEIGH')],
  ])('%s', (sql, message) => expect(says(sql)).toBe(message));
  it('never throws, whatever is typed', () => {
    for (const s of ['', ' ', ';', "'", '"', '(', ')', '::', '::int', 'SELECT ::int', 'SELECT CAST(', 'SELECT EXTRACT(', 'SELECT POSITION(', '%', '\u2018', '--', '/*', 'SELECT * FROM orders WHERE item = ?', 'SELECT :a', '\u0000', '\ud83d\udc15', 'SELECT 1 FROM', 'SHOW', 'DESCRIBE', 'DESCRIBE nothing', 'SELECT TOP', 'EXPLAIN SELECT 1', 'VALUES (1)', "SELECT zeroblob(10)", 'SELECT x\'00ff\'']) {
      const o = office.run(s);
      if (!o.ok) { expect(o.message.length).toBeGreaterThan(3); expect(o.message).not.toMatch(/\$[12]/); }
    }
  });
});

describe('words from after her time', () => {
  it.each([
    ["SELECT s.name, x.order_no FROM staff s, LATERAL (SELECT order_no FROM orders WHERE desk=s.desk LIMIT 1) x", 'LATERAL'],
    ['SELECT DISTINCT ON (desk) desk, order_no FROM orders', 'DISTINCT ON'],
    ["SELECT ordered_on + interval '1 day' FROM orders", 'INTERVAL'],
    ['SELECT * FROM generate_series(1,3)', 'GENERATE_SERIES'],
  ])('%s', async (sql, word) => {
    const o = (await openOffice()).run(sql);
    expect(o.ok).toBe(false);
    if (!o.ok) expect(o.message).toContain(`I do not know ${word}.`);
  });
});
