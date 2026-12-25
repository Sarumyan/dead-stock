/* A stand-in for the records clerk: right columns, right walnut, the rest is noise. */
import initSqlJs from 'sql.js/dist/sql-asm.js';
import type { Office, TableInfo } from '../src/db/contract';
import type { Cell, DeskId, WorldIndex } from '../src/types';

export async function fakeOffice(): Promise<Office> {
  const db = new (await initSqlJs()).Database();
  let seed = 7;
  const rnd = (n: number) => { seed = (seed * 16807) % 2147483647; return seed % n; };
  db.run(`CREATE TABLE staff(desk,name,role,started_on,monthly_pay,bank_account);
    CREATE TABLE suppliers(supplier_id,name,town,bank_account,first_used);
    CREATE TABLE orders(order_no,ordered_on,ordered_at,desk,supplier_id,item,pieces,unit_weight,unit_price,carrier);
    CREATE TABLE weighbridge(slip_no,weighed_on,order_no,kg_in,kg_out,remark);
    CREATE TABLE payments(payment_no,paid_on,order_no,supplier_id,crowns);
    CREATE TABLE expenses(claim_no,claimed_on,desk,what,crowns,paid_to);
    CREATE TABLE cards_hidden(card,order_no,filed_on);`);
  const put = (t: string, r: Cell[]) => db.run(`INSERT INTO ${t} VALUES(${r.map(() => '?').join()})`, r);
  [['A', 'Viktor Halvet', 'Partner, lamp design', '1961-04-01', 9200, '2210-114'], ['B', 'Pauli Sorn', 'Partner, sales', '1961-04-01', 9200, '2210-115'], ['C', 'Irma Dolk', 'Bookkeeper', '1987-09-01', 6400, '3305-871'], ['D', 'Remi Kask', 'Storekeeper', '1979-02-12', 5100, '3305-220'], ['E', 'Olle Tamm', 'Gate and weighbridge', '1983-06-06', 4900, '1190-007'], ['F', 'Casimir Halvet', 'Office manager', '1998-02-02', 7800, '8120-333']].forEach((r) => put('staff', r));
  const goods = ['Brass tube', 'Opal glass shades', 'Dog biscuits', 'Peppermint tea', 'Lamp cord, brown', 'Lacquer'];
  for (let i = 1; i < 41; i++) put('suppliers', [i, `Supplier ${i}`, 'Vennby', `40${i}-22${i}`, '1997-01-02']);
  put('suppliers', [41, 'Nordwald Timber', 'Norrhem', '7731-905', '1998-03-17']); put('suppliers', [57, 'Nord-Wald Timber', 'Norrhem', '7731-905', '1998-09-22']);
  const w: WorldIndex = { orderNos: new Set(), deskOfOrder: new Map(), orderOfSlip: new Map(), orderOfPayment: new Map(), orderOfCard: new Map(), walnut: [8114, 8171, 8236, 8309, 8377], pounds: [], twoTrips: [], noSlip: [], dropped: [], slipUpClaim: 512, honestDirectClaims: [], accordionClaims: [], teaOrders: [] };
  const walnut: Record<number, Cell[]> = { 8114: ['1998-03-17', '12:40', 41, 20, 3128], 8171: ['1998-05-12', '12:35', 41, 35, 3100], 8236: ['1998-07-14', '12:50', 41, 50, 3129], 8309: ['1998-09-22', '12:45', 57, 70, 3130], 8377: ['1998-11-14', '14:20', 57, 100, 3131] };
  let slip = 3001;
  for (let no = 7751; no < 8391; no++) {
    const x = walnut[no];
    const date = x ? String(x[0]) : new Date(Date.UTC(1997, 0, 2 + Math.floor((no - 7751) * 1.08))).toISOString().slice(0, 10);
    const desk: DeskId = x ? 'C' : 'ABCDEF'[rnd(6)] as DeskId;
    const g = rnd(goods.length);
    const pieces = x ? Number(x[3]) : 1 + rnd(60);
    const kg = x ? 40 : 1 + g * 3;
    const price = x ? 840 : 12 + rnd(300);
    const lorry = !!x || rnd(5) < 2;
    put('orders', [no, date, x ? x[1] : `${10 + rnd(7)}:${10 + rnd(49)}`, desk, x ? x[2] : 1 + rnd(40), x ? 'Walnut boards' : goods[g], pieces, kg, price, lorry ? 'lorry' : 'post']);
    put('payments', [no + 1000, date, no, x ? x[2] : 1, pieces * price]);
    w.orderNos.add(no); w.deskOfOrder.set(no, desk); w.orderOfPayment.set(no + 1000, no);
    if (lorry) { put('weighbridge', [slip, date, no, x ? x[4] : 3100 + pieces * kg, 3100, x ? (no === 8171 ? 'Quick trip.' : no === 8309 ? 'Director on board. Pleased with himself.' : 'Director on board.') : rnd(6) ? null : 'Snow.']); w.orderOfSlip.set(slip++, no); }
    if (!x) { const card = `${goods[g].slice(0, 2).toUpperCase()}-${String(kg).padStart(2, '0')}-${desk === 'C' ? 'CH' : 'RK'}`; put('cards_hidden', [card, no, date]); w.orderOfCard.set(card, no); }
  }
  for (let i = 300; i < 600; i++) put('expenses', [i, '1998-07-22', i === 512 ? 'C' : 'B', i === 512 ? 'Seminar: The Paperless Office' : 'Coffee', i === 512 ? 640 : 14, i === 512 ? '7731-905' : '2210-115']);
  const notes: Record<string, string> = { staff: 'Who sits where. I change it when somebody moves, and I do not keep the old one.', suppliers: 'Everybody we buy from.', orders: 'Everything we ever asked for, and who asked.', weighbridge: 'Olle\u2019s numbers. In, out, and what he thought of it.', payments: 'Money going out.', expenses: 'Money people say they spent.', index_cards: 'My cards. One for every order that was true.' };
  let disk = false;
  return {
    index: w,
    insertDisk() { if (!disk) db.run('ALTER TABLE cards_hidden RENAME TO index_cards'); disk = true; },
    card: (code) => { const no = w.orderOfCard.get(code); return no ? { order_no: no, item: 'Brass tube', filed_on: '1998-01-05' } : undefined; },
    tables: () => Object.keys(notes).filter((n) => disk || n !== 'index_cards').map((name): TableInfo => ({
      name, note: notes[name], rows: Number(db.exec(`SELECT COUNT(*) FROM ${name}`)[0].values[0][0]),
      columns: db.exec(`PRAGMA table_info(${name})`)[0].values.map((r) => String(r[1])),
    })),
    run(sql) {
      const t = performance.now();
      try {
        const s = db.prepare(sql);
        const rows: Cell[][] = [];
        while (rows.length < 20000 && s.step()) rows.push(s.get() as Cell[]);
        const columns = s.getColumnNames();
        s.free();
        return { ok: true, result: { sql, columns, rows, ms: performance.now() - t } };
      } catch (e) { const raw = (e as Error).message; return { ok: false, raw, message: `There is a problem with that: ${raw}` }; }
    },
  };
}
