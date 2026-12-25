/* Everything the computer says. Irma Dolk wrote the program, so this is her voice. */

export const BOOT = [
  'HALVET & SORN   Office records',
  'Program by I. Dolk, 1991. Changed 1993. Correct since 1994.',
  '',
  'Ask one question at a time and end it with a semicolon,',
  'or do not. I have taught it not to mind.',
  '',
  'Nothing you type here can damage anything. I made sure of that',
  'after Mr Sorn.',
];

export const PLACEHOLDER = 'Ask the books something, for example  SELECT * FROM staff';

/** Replies to things that are not questions. First match wins. */
export const SMALL_TALK: { test: RegExp; say: string }[] = [
  { test: /^\s*(hello|hi|hey|good (evening|morning|day))\b/i, say: 'Good day. Please ask me something I can look up.' },
  { test: /^\s*(please|pls)\b/i, say: 'Thank you. Nobody types that. Try SELECT, and I will do my best.' },
  { test: /^\s*(thanks|thank you)\b/i, say: 'You are welcome.' },
  { test: /^\s*(sorry)\b/i, say: 'No harm done. That is why I keep copies.' },
  { test: /^\s*(help|\?)\s*;?\s*$/i, say: 'The manual is under F1. I wrote it for Mr Sorn, so it is very clear.' },
  { test: /^\s*(exit|quit|bye)\b/i, say: 'You may leave whenever you like. The lamp has a switch.' },
  { test: /who (are|r) (you|u)/i, say: 'A program. The person who wrote me sits by the stove.' },
  { test: /\bwalnut\s*\?/i, say: 'I have also wondered.' },
  { test: /^\s*(xyzzy|plugh)\b/i, say: 'Nothing happens. This is an office.' },
  { test: /^\s*select\s*;?\s*$/i, say: 'Select what? I am listening.' },
  { test: /^\s*(sudo|ls|dir|cd)\b/i, say: 'That is another kind of computer.' },
];

/** Attempts to change the books. */
export const FORGERY: { test: RegExp; say: string }[] = [
  { test: /^\s*drop\b/i, say: 'No. Mr Sorn once dropped a table, and then a drawer.' },
  { test: /^\s*(delete|truncate)\b/i, say: 'I do not delete. I have been asked to, and I did not do it then either.' },
  { test: /^\s*(update|replace|alter)\b/i, say: 'The books are closed. If something is wrong in them, that is exactly what you should be looking at.' },
  { test: /^\s*(insert|create)\b/i, say: 'You may not add things that did not happen.' },
  { test: /^\s*(pragma|attach|detach|vacuum|begin|commit|rollback)\b/i, say: 'That is for the person who looks after me.' },
];

/** Friendly versions of what SQLite says. `$1` is the word it complained about, `$2` the nearest real one. */
export const ERRORS = {
  noColumn: 'There is no column called $1.',
  noColumnNear: 'There is no column called $1. There is one called $2.',
  /** Text in double quotes or no quotes where a value was meant. */
  noColumnQuote: 'I took $1 for a column. If it is a word to look for, put it in single quotes: \'$1\'.',
  noTable: 'There is no table called $1. They are listed on the left.',
  noTableNear: 'There is no table called $1. There is one called $2.',
  ambiguous: 'Both tables have a column called $1. Say which one you mean, for example orders.$1.',
  aggregateWhere: 'WHERE looks at one row at a time, so it cannot add up. Use HAVING after GROUP BY.',
  syntaxNear: 'I understood you as far as \u201c$1\u201d. Look just before it. It is usually a comma.',
  typo: 'I do not know the word $1. Did you mean $2?',
  start: 'A question begins with SELECT. I do not know what to do with $1.',
  afterMyTime: 'I do not know $1. It must be from after my time. There is a simpler way to ask.',
  incomplete: 'That stops in the middle. Is there a bracket or a quote you have not closed?',
  many: 'One question at a time, please.',
  noFunction: 'I do not know how to $1. I know SUM, COUNT, MIN, MAX, AVG, ROUND, ABS, SUBSTR and a few more.',
  other: 'I cannot answer that. The machine says: $1.',
  tooLong: 'That question has too many answers. Did you forget to say how the tables meet?',
};

export const EMPTY_RESULT = 'Nothing. That is also an answer.';
/** Shown when an empty result probably comes from capital letters or a near miss in the text. */
export const EMPTY_CASE = 'Nothing. I am particular about capital letters. Try LIKE if you are not sure.';
export const EMPTY_LIKE = 'Nothing with exactly that name. For part of a word, write LIKE instead of =, as in LIKE \'%dropped%\'.';
export const EMPTY_QUOTE = 'Nothing. Without quotes, $1 is a subtraction to me. Put it in single quotes.';
export const EMPTY_DATE = 'Nothing. I write dates like \'1998-03-02\', year first, in single quotes.';

export const CARD_FILE = {
  title: 'Card file',
  prompt: 'Card',
  empty: 'Goods, weight, person. For example BR-07-RK.',
  shape: 'My cards look like BR-07-RK. Two letters, two figures, two letters.',
  none: 'No such card.',
  /** An ordinary card that exists. $1 = date, $2 = goods, $3 = order number. */
  ordinary: '$2, order $3, filed $1. Everything in order.',
  /** Tried with the weight in the books. */
  forty: 'Forty kilos? Did you lift it?',
  /** WA-00-ID */
  dolk: 'I can see why you would think so. I was at my sister\u2019s wedding.',
  /** WA-00- and anybody else */
  other: 'The goods are right. The weight is right. The person is not.',
  olle: 'Olle orders grit, pencils and dog biscuits. They all arrive.',
  viktor: 'He makes lamps out of brass and glass. Try again.',
  sorn: 'Pauli was playing the accordion. Do not tell him I know.',
  kask: 'Remi believed in that walnut more than anybody.',
  goods: 'Walnut is WA. I do not hide things twice.',
  thirtyone: 'No. That is Director\u2019s weight, not the walnut\u2019s.',
  /** Right card: one more question before it opens. */
  sealed: [
    'There is a card. It is sealed.',
    'People guess. So one question first: how much did he take, in crowns?',
  ],
  sealedWrong: 'No. If you guessed, go back. If you counted, count again.',
  /** 231,000 and the seminar on top. */
  sealedSeminar: 'You have counted the seminar as well. That was only a bad habit. The walnut, please.',
  open: 'Yes.',
  /** Under the opened seal. */
  filed: 'Filed 30 November 1998, 15:50.',
  /** Right card, but Form 9 is not there yet. */
  early: 'The walnut is a long story. Fill in the boxes before this one. One thing at a time.',
};

/** The manual, F1. Written for Mr Sorn. */
export interface ManualPage { id: string; title: string; text: string[]; example?: string; margin?: string }
export const MANUAL: ManualPage[] = [
  {
    id: 'asking', title: 'Asking for something',
    text: [
      'Say what you want to see, where it is kept, and which ones.',
      'The star means every column. After WHERE you say which rows. Words go in single quotes. Numbers do not.',
      'You can have two conditions with AND between them. Besides = there is > for more and < for less.',
    ],
    example: "SELECT * FROM orders\nWHERE item = 'Dog biscuits' AND pieces > 5",
    margin: 'Pauli: this is really all there is to it. The rest is only more of it.',
  },
  {
    id: 'sorting', title: 'Putting things in order, and small sums',
    text: [
      'ORDER BY sorts the answer. DESC turns it upside down, so the largest or the latest comes first.',
      'LIMIT 10 gives you the first ten and lets you go to lunch.',
    ],
    example: 'SELECT ordered_on, item, pieces * unit_price AS crowns\nFROM orders\nWHERE pieces * unit_price > 2000\nORDER BY crowns DESC\nLIMIT 10',
    margin: 'You may do sums in the first line, and name them with AS. You may do them after WHERE, too.',
  },
  {
    id: 'joining', title: 'Two tables at once',
    text: [
      'One table knows the desk, another knows the person. JOIN puts them side by side, and ON says what they have in common.',
      'If both tables have a column with the same name, say which one you mean.',
    ],
    example: 'SELECT order_no, item, suppliers.name\nFROM orders\nJOIN suppliers ON suppliers.supplier_id = orders.supplier_id\nWHERE desk = \'E\'',
    margin: 'If you forget ON, every row meets every other row. It is like the Christmas party.',
  },
  {
    id: 'likeness', title: 'When you only remember part of it',
    text: [
      'LIKE finds a piece of a word. The percent sign stands for anything at all, including nothing.',
    ],
    example: "SELECT * FROM weighbridge\nWHERE remark LIKE '%dropped%'",
    margin: 'Useful when somebody else has done the typing.',
  },
  {
    id: 'sums', title: 'Adding up',
    text: [
      'SUM adds, COUNT counts, MIN and MAX find the ends.',
      'IN takes a list in brackets, so you need not write OR nine times.',
    ],
    example: 'SELECT COUNT(*), SUM(crowns)\nFROM payments\nWHERE order_no IN (7801, 7802, 7803)',
    margin: 'The answer is one row. Do not look for the others, they are inside it.',
  },
  {
    id: 'heaps', title: 'One heap for each',
    text: [
      'GROUP BY sorts the rows into heaps, and SUM then works on each heap by itself.',
      'WHERE throws out rows before they are heaped. HAVING throws out whole heaps afterwards.',
    ],
    example: 'SELECT desk, COUNT(*) AS orders, SUM(pieces * unit_price) AS crowns\nFROM orders\nGROUP BY desk\nHAVING orders > 20',
    margin: 'WHERE is for potatoes. HAVING is for sacks.',
  },
  {
    id: 'odd', title: 'Tables that do not know each other',
    text: [
      'Two tables may be joined on anything they share, not only on a number made for the purpose. A date. A town. An account.',
      'It is how you find things that were never meant to meet.',
    ],
    example: 'SELECT staff.name, suppliers.name, town\nFROM staff\nJOIN suppliers ON suppliers.bank_account = staff.bank_account',
    margin: 'This one should give nothing. I look every month.',
  },
  {
    id: 'cards', title: 'My own cards',
    text: [
      'One card for each order: goods, weight, person. If an order has no card, I had a reason.',
      'SUBSTR(card, -2) takes the last two letters. A card does not say the desk. The order does. See \u201cTwo tables at once\u201d.',
    ],
    example: 'SELECT card, SUBSTR(card, -2) AS person\nFROM index_cards\nWHERE card LIKE \'BR%\'',
    margin: 'Desks move. People don\u2019t.',
  },
  {
    id: 'paper', title: 'When it is not in the computer',
    text: [
      'Then it is on paper. The computer knows only what somebody told it.',
      'Paper has two sides, and we are not made of money, so look at both. Hold it to the lamp.',
    ],
    margin: 'The computer has never been wrong. The people who type into it, however.',
  },
];
