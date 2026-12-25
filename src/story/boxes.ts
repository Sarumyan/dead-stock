import type { Box, BoxId, Cell, PaperId, QueryResult, Verdict, WorldIndex } from '../types';

export const TOTAL = 231000;
export const CARD = 'WA-00-CH';
export const ACCOUNT = '7731-905';

export const BOXES: Box[] = [
  {
    id: 'b1', number: 1,
    question: 'What did the insurer pay for?',
    note: 'The claim says 100 bundles of walnut boards. Find that order in the firm\u2019s books and attach it.',
    slots: [{ id: 'main', kind: 'result', label: 'The order' }],
    manual: 'asking',
    hints: [
      'Hello from the basement! The orders are in a table called orders. I know. They had a naming committee.',
      'You can ask for only the rows you want with WHERE. The column with the goods in it is called item, and the goods were walnut.',
      'If I were you, and I sometimes pretend to be: SELECT * FROM orders WHERE item = \'Walnut boards\' AND pieces = 100. Without the last part you get more than one.',
    ],
    finding: 'Order 8377. Walnut boards, 100 bundles, 84,000 crowns.',
  },
  {
    id: 'b2', number: 2,
    question: 'Did it arrive?',
    note: 'Every lorry is weighed coming in full and going out empty. The difference is the goods.',
    slots: [{ id: 'main', kind: 'result', label: 'The weights' }],
    manual: 'asking',
    hints: [
      'Olle at the gate weighed everything that moved. His numbers are in weighbridge. They let me have a weighbridge once. It was bathroom scales.',
      'The weighbridge table has an order_no column, so you can look up the slip for the walnut order. Compare kg_in with kg_out.',
      'SELECT kg_in, kg_out, kg_in - kg_out AS goods, remark FROM weighbridge WHERE order_no = 8377. Then sit down for a moment. I did.',
    ],
    finding: '4,000 kg on paper. 31 kg on the scale.',
  },
  {
    id: 'b3', number: 3,
    question: 'What weighs thirty-one kilos?',
    note: 'Something was in that lorry. It was not walnut. The answer is on one of the papers.',
    slots: [{ id: 'main', kind: 'paper', label: 'Who weighs 31 kilos' }],
    manual: 'paper',
    hints: [
      'Read Olle\u2019s remark on the slip. Olle does not waste words, so each one is worth having.',
      '\u201cDirector on board.\u201d But the firm had partners, not directors. So who is Director? I looked at every paper in the box before I understood.',
      'It is the dog. Director is the dog. Attach his licence, and please notice his photograph.',
    ],
    finding: 'Director. A dog. He enjoys the lorry.',
  },
  {
    id: 'b4', number: 4,
    question: 'Was that the only time?',
    note: 'Find every delivery where the lorry came home with nothing, or only the dog. I want the orders, what the scale said, and no innocent ones.',
    slots: [{ id: 'main', kind: 'result', label: 'The deliveries that never came' }],
    manual: 'sorting',
    hints: [
      'You are looking for lorries that weighed the same in as out. Give or take one dog.',
      'The computer can subtract while it searches. Put kg_in - kg_out in your WHERE and ask for the small ones. A dog is under forty.',
      'SELECT order_no, kg_in - kg_out AS goods, remark FROM weighbridge WHERE kg_in - kg_out < 40. I ran it twice. The second time was just for company.',
    ],
    finding: 'Five loads of walnut. Together they weighed four dogs, or one dog four times.',
  },
  {
    id: 'b5', number: 5,
    question: 'How much did the firm pay for them?',
    note: 'All five, in one number. The box on the form is small.',
    slots: [{ id: 'main', kind: 'result', label: 'One number' }],
    manual: 'sums',
    hints: [
      'The money that left the firm is in payments, in crowns. Mrs Moll wants one number, so let the computer do the adding, with SUM.',
      'payments has an order_no too. Ask for your five orders by number, not by supplier, because this supplier is written down under two names.',
      'SELECT SUM(crowns) FROM payments WHERE order_no IN (8114, 8171, 8236, 8309, 8377). It is a lot of money for one dog.',
    ],
    finding: '231,000 crowns.',
  },
  {
    id: 'b6', number: 6,
    question: 'Who ordered it?',
    note: 'The orders only know the desk. I would like a name beside each of the five.',
    slots: [{ id: 'main', kind: 'result', label: 'A name' }],
    manual: 'joining',
    hints: [
      'orders has a desk, staff has a desk. I would introduce them to each other.',
      'JOIN staff ON staff.desk = orders.desk, and keep only the five walnut orders. Then read the name.',
      'SELECT orders.order_no, staff.name FROM orders JOIN staff ON staff.desk = orders.desk WHERE item = \'Walnut boards\'. I am sorry. I had started to like her too.',
    ],
    finding: 'Desk C. Irma Dolk, bookkeeper.',
  },
  {
    id: 'b7', number: 7,
    question: 'Where was Miss Dolk on 14 November?',
    note: 'The last walnut order was entered at desk C on Saturday 14 November 1998, at 14:20.',
    slots: [{ id: 'main', kind: 'paper', label: 'Where she was that day' }],
    manual: 'paper',
    hints: [
      'I have sent you what was behind the radiator. It is warm there. Things settle.',
      'One of those papers has a date on it that you know very well by now.',
      'The church book from Orsa. She was at her sister\u2019s wedding all day, five hours away by train. She corrected the seating plan.',
    ],
    finding: 'In Orsa, five hours away, holding her sister\u2019s bouquet.',
  },
  {
    id: 'b8', number: 8,
    question: 'So who sat at desk C?',
    note: 'The walnut was ordered at that desk five times. Prove who sat there then: once on paper, once in the books.',
    slots: [
      { id: 'paper', kind: 'paper', label: 'On paper' },
      { id: 'books', kind: 'result', label: 'In the books' },
    ],
    manual: 'cards',
    hints: [
      'The staff table only knows who sits where now, and desks get moved. Miss Dolk never wasted the back of a sheet. And her floppy disk has a new table on it.',
      'Hold the stock-count notice up to the lamp. Then look at index_cards: every card ends in somebody\u2019s initials. Whose initials are on the orders from desk C?',
      'On paper: the back of the stock-count notice. In the books: SELECT card, ordered_on FROM index_cards JOIN orders ON orders.order_no = index_cards.order_no WHERE desk = \'C\' ORDER BY ordered_on. Read the last two letters as you go down.',
    ],
    hintsFor: {
      books: [
        'You have the paper half, so now the books. The floppy disk brought a new table, index_cards, and every card ends in somebody\u2019s initials. But a card does not know its desk. The orders know the desk.',
        'Introduce them to each other, as you did with the staff. Both have an order_no. The manual has it under \u201cTwo tables at once\u201d. Then keep only desk C, and read the last two letters.',
        'SELECT card, ordered_on FROM index_cards JOIN orders ON orders.order_no = index_cards.order_no WHERE desk = \'C\' ORDER BY ordered_on. Read the last two letters as you go down. I read them aloud.',
      ],
      paper: [
        'You have the books, so now the paper half. Miss Dolk never wasted the back of a sheet.',
        'It is one of the papers from behind the radiator. Hold the stock-count notice up to the lamp.',
        'The back of the stock-count notice. Turn it over, and then attach it.',
      ],
    },
    finding: 'Casimir Halvet, until Friday 20 November. Miss Dolk had it for the last week.',
  },
  {
    id: 'b9', number: 9,
    question: 'Whose pocket did it go into?',
    note: 'The walnut money was paid to one bank account. Somewhere else in the books, somebody was careless with that same account.',
    slots: [{ id: 'main', kind: 'result', label: 'The careless moment' }],
    manual: 'odd',
    hints: [
      'Everybody has to be paid somehow. People write their account number on an expense claim without thinking, because it is always the same one. Nearly always.',
      'Find the walnut supplier\u2019s bank_account in suppliers. Then look for the same number in expenses, in the paid_to column.',
      'SELECT claim_no, claimed_on, desk, what, name FROM expenses JOIN suppliers ON expenses.paid_to = suppliers.bank_account WHERE name LIKE \'Nord%\'',
    ],
    finding: 'One seminar, 640 crowns, claimed from desk C in July and paid into the walnut account.',
  },
  {
    id: 'b10', number: 10,
    question: 'Who let himself in on the night of the fire?',
    note: 'At 20:40 somebody opened the gate with a key. Attach the paper that puts that key in a pocket.',
    slots: [{ id: 'main', kind: 'paper', label: 'Who had the key' }],
    manual: 'paper',
    hints: [
      'Read the night watchman first. He has ears. I have ears too, but down here there is only the boiler.',
      'The lock shrieked. The locksmith\u2019s bill says which of the three keys does that. Then ask where that key was in November.',
      'It is Mr Viktor Halvet\u2019s old key, and he was in hospital. The hospital wrote down who came to fetch it. Attach the hospital\u2019s letter.',
    ],
    finding: 'The old key. Handed to the nephew on 12 November, to water the plants. The fire came the evening before the stock count.',
  },
  {
    id: 'b11', number: 11,
    question: 'What did Miss Dolk write on the walnut\u2019s card?',
    note: 'There are five walnut orders and not one card. She did make one, on her last day, and sealed it. Open the card file (F3) and type its code.',
    slots: [{ id: 'main', kind: 'card', label: 'Card code' }],
    manual: 'cards',
    hints: [
      'All her cards are made the same way: goods, weight of one piece, person. \u201cI only file what is true,\u201d she says. So what is true about that walnut?',
      'The goods are WA. The weight is not what the book says. Take the dog off the scale and see what is left. And the person is not the desk. Desks move.',
      'Goods WA. True weight 00. Initials of the man who really ordered it. I have not typed it in myself. I think it should be you.',
    ],
    finding: 'Filed 30 November 1998, 15:50. Read.',
  },
];

export const boxById = (id: BoxId): Box => BOXES.find((b) => b.id === id)!;

/* ------------------------------------------------------------------ */
/* Judging. Never look at the text of the query, only at what came back */

const norm = (c: string) => c.toLowerCase().replace(/["`\[\]]/g, '').split('.').pop()!.trim();

function colIndex(r: QueryResult, name: string): number {
  return r.columns.findIndex((c) => norm(c) === name);
}

/** Which orders a result is about, whatever columns the player kept. Row by row; undefined if unknown. */
export function ordersPerRow(r: QueryResult, w: WorldIndex): (number | undefined)[] {
  const byNo = colIndex(r, 'order_no');
  const bySlip = colIndex(r, 'slip_no');
  const byPay = colIndex(r, 'payment_no');
  const byCard = colIndex(r, 'card');
  let guess = -1;
  if (byNo < 0 && bySlip < 0 && byPay < 0 && byCard < 0 && r.rows.length) {
    guess = r.columns.findIndex((_, i) => r.rows.every((row) => typeof row[i] === 'number' && w.orderNos.has(row[i] as number)));
  }
  return r.rows.map((row) => {
    if (byNo >= 0 && row[byNo] != null) return Number(row[byNo]);
    if (bySlip >= 0) return w.orderOfSlip.get(Number(row[bySlip]));
    if (byPay >= 0) return w.orderOfPayment.get(Number(row[byPay]));
    if (byCard >= 0) return w.orderOfCard.get(String(row[byCard]));
    if (guess >= 0) return Number(row[guess]);
    return undefined;
  });
}

const orderSet = (r: QueryResult, w: WorldIndex) =>
  new Set(ordersPerRow(r, w).filter((o): o is number => o !== undefined));

const cells = (r: QueryResult): Cell[] => r.rows.flat();
const has = (r: QueryResult, v: Cell) => cells(r).some((c) => c === v || (typeof v === 'number' && c !== null && c !== '' && Number(c) === v));
const hasText = (r: QueryResult, re: RegExp) => cells(r).some((c) => typeof c === 'string' && re.test(c));

/** The scale is visible: a column from the slips, or a column with the true weight of every order in some form. */
function showsScale(r: QueryResult, w: WorldIndex): boolean {
  if (['kg_in', 'kg_out', 'slip_no', 'remark', 'weighed_on'].some((c) => colIndex(r, c) >= 0)) return true;
  const per = ordersPerRow(r, w);
  return r.columns.some((_, i) => r.rows.every((row, k) => {
    const t = w.weighed.get(per[k] ?? -1);
    const kg = typeof row[i] === 'number' ? Math.abs(row[i]) : Math.abs(parseFloat(String(row[i])));
    return !!t && [t.kgIn - t.kgOut, t.book - (t.kgIn - t.kgOut), t.kgIn, t.kgOut].some((x) => Math.abs(x - kg) < 0.01);
  }));
}

/** Is this row about the walnut? By its order, or by the goods, the supplier, the day, or the price of all five. */
function walnutRow(row: Cell[], order: number | undefined, w: WorldIndex): boolean {
  if (order !== undefined) return w.walnut.includes(order);
  return row.some((c) => (typeof c === 'string' ? /walnut|nord-?wald/i.test(c) || w.walnutDates.has(c) : c === TOTAL));
}

const HIS_ACCOUNT = '7731-881';
/** Everybody on the staff, by name or by account. */
const STAFF = [/viktor halvet|7731-012/i, /pauli sorn|7731-013/i, /irma dolk|7731-208/i, /remi kask|7731-377/i, /olle tamm|7731-096/i, /casimir halvet|7731-881/i];
/** Claims made at desk C and paid to Casimir Halvet, by his name or by his account. */
function hisClaimsAtC(r: QueryResult, w: WorldIndex): boolean {
  if (orderSet(r, w).size || colIndex(r, 'ordered_on') >= 0) return false;
  const claim = colIndex(r, 'claim_no');
  const to = colIndex(r, 'paid_to');
  const says = (row: Cell[], re: RegExp) => row.some((c) => typeof c === 'string' && re.test(c));
  const atC = r.rows.filter((row) => row.includes('C'));
  const his = atC.filter((row) => row.includes(HIS_ACCOUNT) || says(row, /^casimir/i));
  // Joined by desk, staff puts Miss Dolk's name beside his account. Without ON, everybody sits at C and he is paid the café's coffee.
  const muddled = atC.some((row) => says(row, /^(viktor halvet|pauli sorn|remi kask|olle tamm)$/i) || (row.includes(HIS_ACCOUNT) && says(row, /^irma dolk$/i)))
    || his.some((row) => says(row, /^casimir/i) && ((to >= 0 && row[to] !== HIS_ACCOUNT) || says(row, /^coffee|paperless office/i)
      || (claim >= 0 && [...w.honestDirectClaims, w.slipUpClaim].includes(Number(row[claim])))));
  const isClaim = r.columns.some((c) => /claim|paid_to|\bwhat\b/i.test(c)) || atC.some((row) => row.includes(HIS_ACCOUNT));
  return isClaim && his.length > 0 && !muddled;
}

/** The two people of desks C and F, by the end of a card, by initials or by name. */
const whoIs = (row: Cell[]): 'CH' | 'ID' | undefined => {
  for (const c of row) if (typeof c === 'string') {
    if (/(^|-)CH$|^casimir halvet$/i.test(c)) return 'CH';
    if (/(^|-)ID$|^irma dolk$/i.test(c)) return 'ID';
  }
  return undefined;
};
/** Only he until 20 November and only she from the 23rd: that is desk C and no other, also when the desk is not in a column. */
function deskCByDates(r: QueryResult): boolean {
  const seen = new Set<string>();
  const fits = r.rows.every((row) => {
    const who = whoIs(row);
    const days = row.filter((c): c is string => typeof c === 'string' && /^\d{4}-\d\d-\d\d/.test(c));
    if (!who || !days.length) return false;
    seen.add(who);
    return days.every((d) => (who === 'CH' ? d < '1998-11-21' : d >= '1998-11-23'));
  });
  return fits && seen.size === 2;
}

/** A sum may be written as 231,000 or 231000 crowns. */
const hasSum = (r: QueryResult, n: number) =>
  has(r, n) || cells(r).some((c) => typeof c === 'string' && /\d/.test(c) && Number(c.replace(/[,\s\u00a0a-z]/gi, '')) === n);

const no = (say: string): Verdict => ({ ok: false, say });
const yes = (say: string): Verdict => ({ ok: true, say });

const EMPTY = 'An empty sheet. I have filed emptier ones, but not many.';
const haystack = (n: number) =>
  `That is ${n.toLocaleString('en-GB')} rows. The box on the form is four centimetres wide.`;

export function judgeResult(box: BoxId, r: QueryResult, w: WorldIndex): Verdict {
  if (!r.rows.length) return no(EMPTY);
  const last = w.walnut[w.walnut.length - 1];
  const set = orderSet(r, w);
  const five = w.walnut;
  const onlyWalnut = set.size > 0 && [...set].every((o) => five.includes(o));

  switch (box) {
    case 'b1': {
      const byDate = r.rows.length === 1 && [has(r, 100), has(r, 84000), has(r, '1998-11-14'), hasText(r, /walnut/i)].filter(Boolean).length > 1;
      if ((set.size === 1 && set.has(last)) || byDate) return yes('That is the one. It looks perfectly healthy. They often do.');
      if (set.has(last) && onlyWalnut) return no('Walnut, yes, but several lots of it. The insurer paid for one: 100 bundles, bought in November. Keep that thought, though.');
      if (set.has(last)) return no(r.rows.length > 12 ? `${haystack(r.rows.length)} The insurer paid for one of them.` : 'It is in there, with company. One order, please.');
      if (onlyWalnut) return no('That is walnut, but not the walnut that burned. The claim says 100 bundles.');
      return no('A perfectly good order, and nothing to do with the claim. The claim says 100 bundles of walnut boards.');
    }
    case 'b2': {
      const about = set.has(last) || has(r, 3131) || ((has(r, 31) || has(r, -31)) && r.rows.length === 1 && !set.size) || (has(r, '1998-11-16') && r.rows.length <= 5);
      const weighed = (has(r, 3131) && has(r, 3100)) || has(r, 31) || has(r, -31);
      if (about && weighed && r.rows.length <= 5) return yes('Four thousand kilos of walnut, and the lorry noticed thirty-one of them.');
      if (weighed && r.rows.length > 5) return no(`${haystack(r.rows.length)} Only the walnut of 16 November, please.`);
      if (about && (has(r, 3131) || has(r, 3100))) return no('That is one weight. I need two: the lorry coming in and the lorry going out.');
      if (about) return no('Yes, that order. I have that order. What I do not have is a weight.');
      if (has(r, 4000)) return no('That is what it should have weighed. Ask the gate what it did weigh.');
      return no('Those weights are fine. They belong to somebody else\u2019s delivery.');
    }
    case 'b4': {
      if (!set.size) return no('I can see numbers, but not whose they are. Keep the order_no column, please.');
      const found = five.filter((o) => set.has(o));
      const extra = [...set].filter((o) => !five.includes(o));
      if (found.length === 5 && !extra.length && !showsScale(r, w)) return no('The right five, I think. Now put what the scale said beside them, so I can see it too.');
      if (found.length === 5 && !extra.length) return yes('Five times. It started small and grew. That is how you know it was going well.');
      if (extra.length > 60) return no(`${haystack(r.rows.length)} Most of those lorries were carrying what they said.`);
      if (extra.some((o) => w.twoTrips.includes(o))) return no('One of those came in two trips. Half a load each time is not a crime. Add the slips together for each order. The manual calls them heaps.');
      if (extra.some((o) => w.pounds.includes(o))) return no('Murray & Pike are in that list. They weigh in pounds. They are Scottish, not guilty.');
      if (extra.some((o) => w.dropped.includes(o))) return no('One of those is only two crates short. Read the remark on the slip. I believe the whole street heard it.');
      if (extra.some((o) => w.noSlip.includes(o))) return no('Some of those have no slip at all, because the scale was frozen that week. No weight is not the same as nothing.');
      if (extra.length) return no('There are honest deliveries in that list. A lorry with a few hundred kilos on it has done nothing wrong.');
      if (found.length === 4 && !found.includes(five[1])) return no('Four. One day the dog stayed at home, and the lorry weighed exactly nothing. Nothing also counts.');
      if (found.length === 3) return no('Three, all from one supplier. I count more. Some suppliers have two names.');
      return no(`I see ${found.length === 1 ? 'one' : found.length}. There are more.`);
    }
    case 'b5': {
      if (hasSum(r, TOTAL) && r.rows.length <= 8) return yes('231,000 crowns. For that you could have bought a great deal of walnut.');
      if (has(r, TOTAL)) return no('It is in there somewhere. One number, please.');
      if (has(r, 88200) && has(r, 142800)) return no('Those are the right payments. Now add them up. I have only one box and no calculator.');
      if (has(r, 88200) || has(r, 142800)) return no('That is one of the two names the walnut came under. I would like both.');
      if (has(r, 84000) && set.size === 1) return no('That is the last one. There were five.');
      if (onlyWalnut || (has(r, 16800) && has(r, 58800))) return no('The right ones, all in a row. Now add them up, please.');
      return no('No. Five loads of walnut, and what left the bank for them.');
    }
    case 'b6': {
      const dolk = hasText(r, /irma dolk/i);
      const others = hasText(r, /viktor|sorn|kask|tamm|casimir/i);
      if (dolk && !others && (r.rows.length <= 12)) {
        const per = ordersPerRow(r, w);
        const beside = r.rows.map((row, i) => walnutRow(row, per[i], w));
        const aboutOrders = set.size > 0 || beside.includes(true) || ['item', 'ordered_on', 'ordered_at', 'supplier_id', 'what'].some((c) => colIndex(r, c) >= 0);
        if (!aboutOrders) return no('A name on its own is only a rumour. Put it beside the walnut.');
        if (!r.rows.every((row, i) => beside[i] && row.some((c) => typeof c === 'string' && /irma dolk/i.test(c)))) return no('Her name, but beside other orders. Put it beside the walnut.');
        return yes('Irma Dolk. So it is what everybody said. That is usually a relief.');
      }
      const wrongName = r.rows.some((row, i) => row.some((c) => typeof c === 'string' && /viktor|sorn|kask|tamm|casimir/i.test(c)) && walnutRow(row, ordersPerRow(r, w)[i], w));
      if (!dolk && wrongName) return no('That is not what the staff table says. Form 9 goes by the staff table, for now.');
      if (dolk && others) return no('That is most of the staff. Only the walnut orders, please.');
      if (has(r, 'C') && r.rows.length <= 12) return no('Desk C. A desk cannot sign for anything. Whose is it?');
      if (dolk) return no(`${haystack(r.rows.length)} She ordered a great deal of tea. Only the walnut, please.`);
      if (r.rows.every((row) => row.some((c) => typeof c === 'string' && /nord-?wald/i.test(c)))) return no('That is who sold it. I asked who ordered it.');
      return no('I do not see a name beside the walnut.');
    }
    case 'b8': {
      const desk = colIndex(r, 'desk');
      const per = ordersPerRow(r, w);
      if (r.rows.length > 330) return no(`${haystack(r.rows.length)} One desk would be enough.`);
      const his = r.rows.map((row, i) => ({ row, o: per[i] })).filter(({ row }) => row.some((c) => typeof c === 'string' && (/-CH$/.test(c) || c === 'CH')));
      // With a desk column one row at C is enough. Without it, all his cards must be from desk C, or the player has not asked about the desk.
      const hit = desk >= 0
        ? his.some(({ row }) => row[desk] === 'C')
        : his.length > 0 && his.every(({ o }) => o !== undefined && w.deskOfOrder.get(o) === 'C');
      if (hit) return yes('CH, month after month. Then, for one week, it says ID. So that is how it was done.');
      if (deskCByDates(r)) return yes('Casimir Halvet until 20 November. Then, for one week, Miss Dolk. So that is how it was done.');
      if (hisClaimsAtC(r, w)) {
        if (r.rows.length > 60) return no(`${haystack(r.rows.length)} One desk would be enough.`);
        return yes('Desk C, and paid into his account, month after month. I had not thought of the lunches.');
      }
      const bareCH = cells(r).some((c) => typeof c === 'string' && (/-CH$/.test(c) || c === 'CH'));
      if (bareCH) return no('His initials, yes. But I see no desk beside them. The cards do not know the desk. The orders do.');
      if (r.rows.every((row) => row.some((c) => typeof c === 'string' && /peppermint/i.test(c)))) return no('The tea changes desks. I noticed that too, and I believe you. But tea is not a signature. The cards are.');
      if (hasText(r, /-ID$/)) return no('Those are her cards. Look at desk C before 23 November.');
      return no('That does not tell me who was sitting there. The cards end in initials. The orders have desks. They ought to meet.');
    }
    case 'b9': {
      const claim = colIndex(r, 'claim_no');
      const text = (row: Cell[], re: RegExp) => row.some((c) => typeof c === 'string' && re.test(c));
      const careless = (row: Cell[]) => (claim >= 0 && Number(row[claim]) === w.slipUpClaim) || text(row, /paperless office/i)
        || (row.some((c) => Number(c) === 640) && (row.includes(ACCOUNT) || row.includes('1998-07-22')));
      const slip = r.rows.some(careless);
      const alone = r.rows.every((row) => careless(row) || row.includes(ACCOUNT) || text(row, /nord-?wald/i));
      const coffees = hasText(r, /harbour caf|coffee/i) || has(r, '7731-044') || (claim >= 0 && r.rows.some((row) => w.honestDirectClaims.includes(Number(row[claim]))));
      const linked = has(r, ACCOUNT) || hasText(r, /nord-?wald/i);
      if (slip && linked && alone && r.rows.length <= 25) return yes('A seminar called \u201cThe Paperless Office\u201d. He should have listened to it.');
      if (slip && !alone && r.rows.length <= 25 && coffees) return no('It is in there, among the coffees. Only the careless one, please.');
      if (slip && !alone && r.rows.length <= 12) return no('It is in there, with company. Only the careless one, please.');
      if (slip && (!alone || r.rows.length > 25)) return no(`${haystack(r.rows.length)} It is in there, enjoying the crowd.`);
      if (slip) return no('That is the claim. Now show me the account beside it, so nobody can say it is a coincidence.');
      if (linked && set.size) return no('That is the walnut money going out. Now look for the same account where it has no business being.');
      if (linked && colIndex(r, 'paid_to') >= 0) return no('That number again, on an expense claim. Now let me see which claim it was.');
      if (linked) return no('The right account. Where else does that number appear?');
      if (r.rows.every((row) => row.includes(HIS_ACCOUNT))) return no('His own account. A man may be paid back for his lunches. We are following the walnut money.');
      const cafe = hasText(r, /harbour caf/i) || has(r, '7731-044') || (claim >= 0 && r.rows.some((row) => w.honestDirectClaims.includes(Number(row[claim]))));
      const claims = ['claim_no', 'claimed_on', 'paid_to', 'what'].some((c) => colIndex(r, c) >= 0);
      const staff = STAFF.filter((re) => hasText(r, re)).length;
      if (claims && !cafe && staff > 1) return no('Those went back to the people who claimed them. Look for the one that did not.');
      if (coffees && (cafe || !staff)) return no('Coffee, paid straight to the caf\u00e9. That is honest. Look for the one that is not coffee.');
      return no('That account belongs to somebody innocent. We are following the walnut money.');
    }
    default:
      return no('This box wants something else.');
  }
}

const PAPER_NO: Partial<Record<PaperId, string>> = {
  appointment: 'That is your own letter of appointment. I am glad you still have it.',
  cover: 'Mr Halvet\u2019s covering letter. It is mostly adjectives.',
  claim: 'The claim. We are here because of it. Something else, please.',
  police: 'The police note. It is short because they were sure.',
  statements: 'Six people talking. I would rather have a stamp.',
  licence: 'A charming animal. Not here.',
  murray: 'A letter about pounds. We have forgiven them already.',
  scale: 'The scale was frozen. So was everybody.',
  fairclaim: 'Mr Sorn\u2019s day at the lamp fair. I do not believe it either, but it is not what this box asks.',
  clipping: 'Third place. Good for him. It does not belong in this box.',
  register: 'The church register. A good paper, in the wrong box.',
  notice: 'The stock-count notice. Everything will be counted, it says. Not in this box.',
  deskcard: 'Her note about filing. Keep it by you. You will need it.',
  watchman: 'He heard the lock. He did not see the hand.',
  locksmith: 'This tells me which key it was. It does not tell me who had it.',
  hospital: 'The hospital. A good paper, in the wrong box.',
  letter: 'That is hers. It stays with you.',
  parcel: 'That is yours.',
};

/** `seenBack` = the player has held the paper to the light or turned it over. */
export function judgePaper(box: BoxId, paper: PaperId, seenBack: boolean): Verdict {
  if (box === 'b3') {
    if (paper === 'licence') return yes('Director. Thirty-one kilos, brown, answers to his name when it suits him.');
    if (paper === 'statements') return no('Nobody in there admits to weighing thirty-one kilos.');
  }
  if (box === 'b7') {
    if (paper === 'register') return yes('Five hours away, in a hat. Then somebody else was at her desk. Or it was not her desk.');
    if (paper === 'fairclaim' || paper === 'clipping') return no('That is Mr Sorn on 14 November. We are looking for Miss Dolk.');
  }
  if (box === 'b8') {
    if (paper === 'notice') {
      return seenBack
        ? yes('On the back. In his own words, with an exclamation mark.')
        : no('A stock count. What has that to do with desks? You have only shown me the front.');
    }
    if (paper === 'register') return no('This tells me where she was. I would like to know who was where she was not.');
  }
  if (box === 'b10') {
    if (paper === 'hospital') return yes('One gate key, old. Given to the nephew for the plants. There is no watering can in these books. I looked.');
    if (paper === 'statements') return no('He says he had no key. I have noticed that people say things.');
  }
  return no(PAPER_NO[paper] ?? 'Not that one.');
}
