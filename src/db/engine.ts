/* The office computer: asks SQLite, and answers in Miss Dolk's words. */
import type { Cell, QueryOutcome, QueryResult } from '../types';
import type { Office, TableInfo } from './contract';
import { EMPTY_QUOTE, ERRORS, FORGERY, SMALL_TALK } from '../story/machine';
import { addHelpers } from './helpers';
import { back, is, next, pieces, quote, translate, unquote, write, type Piece } from './phrases';
import { openTimed } from './sqlite';
import { buildWorld, type TableData } from './world';

const MAX_ROWS = 5000;
const MAX_MS = 1500;

/** What people call things when they have not looked at the columns yet. */
const ALSO_CALLED: Record<string, string[]> = {
  date: ['ordered_on', 'weighed_on', 'paid_on', 'claimed_on', 'filed_on', 'started_on', 'first_used'], day: ['ordered_on', 'weighed_on', 'paid_on', 'claimed_on', 'filed_on'],
  order_date: ['ordered_on'], time: ['ordered_at'], id: ['order_no', 'supplier_id', 'slip_no', 'payment_no', 'claim_no'], order_id: ['order_no'], supplier: ['supplier_id', 'name'],
  quantity: ['pieces'], qty: ['pieces'], amount: ['crowns', 'pieces'], price: ['unit_price', 'crowns'], cost: ['crowns', 'unit_price'], total: ['crowns'], money: ['crowns'], sum: ['crowns'],
  weight: ['unit_weight', 'kg_in'], kg: ['kg_in', 'unit_weight'], account: ['bank_account', 'paid_to'], salary: ['monthly_pay'], pay: ['monthly_pay'], city: ['town'],
  product: ['item', 'what'], goods: ['item'], description: ['what', 'item'], note: ['remark'], notes: ['remark'], comment: ['remark'], person: ['name'], employee: ['name'],
};
const TABLE_ALSO: Record<string, string> = { employees: 'staff', people: 'staff', persons: 'staff', order: 'orders', weights: 'weighbridge', scale: 'weighbridge', claims: 'expenses', cards: 'index_cards', items: 'orders', vendors: 'suppliers' };
const COMPARING = ['=', '==', '<>', '!=', '<', '>', '<=', '>=', 'LIKE', 'ILIKE', 'IS', 'NOT', 'BETWEEN', 'GLOB'];
const NOT_AN_ALIAS = ['WHERE', 'JOIN', 'LEFT', 'RIGHT', 'FULL', 'INNER', 'OUTER', 'CROSS', 'NATURAL', 'ON', 'USING', 'GROUP', 'ORDER', 'HAVING', 'LIMIT', 'UNION', 'EXCEPT', 'INTERSECT', 'WINDOW', 'SET', 'VALUES'];

/** Letters that must change to get from one word to the other; two swapped neighbours count once. */
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}
const bare = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
function nearest(word: string, real: string[]): string | undefined {
  const x = bare(word);
  if (x.length < 2) return undefined;
  const same = real.find((r) => bare(r) === x || bare(r) === `${x}s` || `${bare(r)}s` === x);
  if (same) return same;
  const scored = real.map((r) => ({ r, d: distance(x, bare(r)) })).sort((a, b) => a.d - b.d)[0];
  if (scored && x.length > 2 && scored.d <= Math.max(1, Math.floor(x.length / 3))) return scored.r;
  return x.length > 3 ? real.find((r) => bare(r).includes(x) || (bare(r).length > 3 && x.includes(bare(r)))) : undefined;
}
const KEYWORDS = ['SELECT', 'FROM', 'WHERE', 'GROUP', 'ORDER', 'HAVING', 'JOIN', 'LIMIT', 'DISTINCT', 'BETWEEN', 'UNION', 'LIKE'];
/** Texts that machine.ts may have. Without them the general ones are used. */
const MORE = ERRORS as Record<string, string | undefined>;
const fillIn = (text: string, one = '', other = '') => text.replaceAll('$1', () => one).replaceAll('$2', () => other);

interface Used { table: TableData; as: string }

export async function openOffice(): Promise<Office> {
  const world = buildWorld();
  const { db, within } = await openTimed();
  const visible: TableData[] = [];

  const fileTable = (t: TableData) => {
    const cols = t.columns.map((c, i) => `${c.name} ${c.type}${i === 0 && c.type === 'INTEGER' ? ' PRIMARY KEY' : ''}`).join(', ');
    db.run(`CREATE TABLE ${t.name} (${cols})`);
    const put = db.prepare(`INSERT INTO ${t.name} VALUES (${t.columns.map(() => '?').join(', ')})`);
    for (const row of t.rows) put.run(row);
    put.free();
    visible.push(t);
  };
  db.run('BEGIN');
  world.tables.forEach(fileTable);
  db.run('COMMIT');
  addHelpers(db);
  db.run('PRAGMA query_only = ON');

  /* ---------- asking ---------- */
  class TooMany extends Error {}

  function ask(sql: string, ms = MAX_MS): { columns: string[]; rows: Cell[][] } {
    return within(ms, () => {
      const until = performance.now() + ms;
      const st = db.prepare(sql);
      try {
        const columns = st.getColumnNames();
        const rows: Cell[][] = [];
        while (st.step()) {
          if (rows.length >= MAX_ROWS || performance.now() > until) throw new TooMany();
          rows.push(st.get().map((v): Cell => (v instanceof Uint8Array ? new TextDecoder().decode(v) : typeof v === 'bigint' ? Number(v) : v)));
        }
        return { columns, rows };
      } finally { st.free(); }
    });
  }

  const no = (message: string, raw = ''): QueryOutcome => ({ ok: false, message, raw });

  function run(sql: string): QueryOutcome {
    const began = performance.now();
    let list: Piece[] = [];
    try {
      list = pieces(sql);
      if (list.some((p) => p.kind === 'open')) return no(ERRORS.incomplete, 'unclosed quote');
      const end = list.findIndex((p) => is(p, ';'));
      if (end >= 0) {
        if (list.slice(end).some((p) => p.kind !== 'space' && !is(p, ';'))) return no(ERRORS.many, 'more than one statement');
        list = list.slice(0, end);
      }
      while (list.length && list[list.length - 1].kind === 'space') list.pop();
      const start = next(list, -1);
      if (!list[start]) return no(SMALL_TALK.find((t) => t.test.test('select'))!.say, 'nothing asked');

      const done = (columns: string[], rows: Cell[][]): QueryResult => ({ sql, columns, rows, ms: Math.round((performance.now() - began) * 10) / 10 });
      const shown = catalogue(list, start);
      if (shown) return { ok: true, result: done(shown.columns, shown.rows) };
      const forged = FORGERY.find((f) => f.test.test(list[start].s));
      if (forged) return { ok: false, message: forged.say, raw: 'read only', quip: 'forgery' };

      const asked = translate(list);
      const r = ask(write(asked));
      const result = done(r.columns, r.rows);
      if (r.rows.length) return { ok: true, result };
      const sum = subtraction(asked);
      if (sum) return { ok: true, result, nearMiss: 'quote', hint: fillIn(EMPTY_QUOTE, sum) };
      const nearMiss = lookAgain(asked);
      return nearMiss ? { ok: true, result, nearMiss } : { ok: true, result };
    } catch (e) {
      const raw = e instanceof TooMany ? 'interrupted' : e instanceof Error ? e.message : String(e);
      return explain(raw, list);
    }
  }

  /* ---------- SHOW TABLES, DESCRIBE orders ---------- */
  function catalogue(l: Piece[], start: number): { columns: string[]; rows: Cell[][] } | undefined {
    const second = l[next(l, start)];
    if (is(l[start], 'SHOW') && is(second, 'TABLES')) return { columns: ['table', 'rows', 'note'], rows: visible.map((t) => [t.name, t.rows.length, t.note]) };
    if (is(l[start], 'DESCRIBE', 'DESC') && second) {
      const name = is(second, 'TABLE') ? l[next(l, next(l, start))] : second;
      const t = visible.find((v) => v.name === name?.s.toLowerCase());
      if (t) return { columns: ['column', 'type'], rows: t.columns.map((c) => [c.name, c.type === 'TEXT' ? 'text' : 'number']) };
    }
    return undefined;
  }

  /** paid_to = 7731-905, or ordered_on = 1998-11-14: a subtraction, though it was meant as a text. Returns it as written. */
  function subtraction(l: Piece[]): string | undefined {
    for (let i = 0; i < l.length; i++) {
      const [a, m1, b, m2, c] = l.slice(i, i + 5);
      if (a.kind !== 'number' || !is(m1, '-') || b?.kind !== 'number') continue;
      if (is(m2, '-') && c?.kind === 'number') {
        const date = `${a.s}-${b.s}-${c.s}`;
        if (/^199\d-\d\d-\d\d$/.test(date)) return date;
      } else if (spellings.exact.has(`${a.s}-${b.s}`)) return `${a.s}-${b.s}`;
    }
    return undefined;
  }

  /* ---------- nothing found: would a slightly different question have found something? ---------- */
  function lookAgain(l: Piece[]): 'case' | 'like' | 'date' | undefined {
    const finds = (changed: Piece[] | undefined) => {
      if (!changed) return false;
      try { return ask(write(changed), 400).rows.length > 0; } catch { return false; }
    };
    const isText = (p: Piece | undefined): p is Piece => p?.kind === 'text' || p?.kind === 'quoted';
    const change = (f: (p: Piece, i: number) => string | undefined) => {
      let any = false;
      const out = l.map((p, i) => { const s = f(p, i); if (s === undefined || s === p.s) return p; any = true; return { ...p, s }; });
      return any ? out : undefined;
    };
    if (finds(change((p) => {
      if (!isText(p)) return undefined;
      const v = unquote(p);
      if (spellings.exact.has(v)) return undefined;
      const real = spellings.lower.get(v.toLowerCase());
      return real !== undefined ? quote(real) : /^[a-z0-9-]{1,9}$/.test(v) ? quote(v.toUpperCase()) : undefined;
    }))) return 'case';
    if (finds(change((p, i) => {
      if (is(p, '=', '==') && isText(l[next(l, i)])) return ' LIKE ';
      const b = back(l, i);
      if (isText(p) && is(l[b], '=', '==', 'LIKE')) { const v = unquote(p); return /[%_]/.test(v) ? undefined : quote(`%${v.trim()}%`); }
      return undefined;
    }))) return 'like';
    const dated = change((p) => (isText(p) ? otherDate(unquote(p)) : undefined)) ?? bareDate(l);
    return finds(dated) ? 'date' : undefined;
  }
  const spellings = { exact: new Set<string>(), lower: new Map<string, string>() };
  const learn = (t: TableData) => { for (const row of t.rows) for (const v of row) if (typeof v === 'string') { spellings.exact.add(v); spellings.lower.set(v.toLowerCase(), v); } };
  world.tables.forEach(learn);

  /* ---------- something is wrong: say what, kindly ---------- */
  function usedTables(l: Piece[]): Used[] {
    const out: Used[] = [];
    l.forEach((p, i) => {
      if (p.kind !== 'word' && p.kind !== 'quoted') return;
      const table = visible.find((t) => t.name === (p.kind === 'quoted' ? unquote(p) : p.s).toLowerCase());
      if (!table || !is(l[back(l, i)], 'FROM', 'JOIN', ',')) return;
      let a = l[next(l, i)];
      if (is(a, 'AS')) a = l[next(l, next(l, i))];
      out.push({ table, as: a?.kind === 'word' && !is(a, ...NOT_AN_ALIAS) ? a.s : table.name });
    });
    return out;
  }
  const hasColumn = (t: TableData, c: string) => t.columns.some((x) => x.name === c.toLowerCase());

  /** The nearest real column for a wrong one, written the way this question would need it. */
  function nearColumn(name: string, used: Used[]): string | undefined {
    const [prefix, col] = name.includes('.') ? [name.split('.')[0].toLowerCase(), name.split('.').pop()!] : ['', name];
    const mine = prefix ? used.filter((u) => u.as.toLowerCase() === prefix) : used;
    const scope = mine.length ? mine : used;
    const dress = (u: Used, c: string) => (prefix ? `${u.as}.${c}` : c);
    for (const u of scope) if (prefix && hasColumn(u.table, col)) return `${u.as}.${col.toLowerCase()}`;
    const names = scope.flatMap((u) => u.table.columns.map((c) => ({ u, c: c.name })));
    const other = ALSO_CALLED[col.toLowerCase()]?.map((c) => names.find((n) => n.c === c)).find(Boolean);
    const near = nearest(col, names.map((n) => n.c));
    const hit = other ?? names.find((n) => n.c === near);
    if (hit) return dress(hit.u, hit.c);
    const elsewhere = visible.find((t) => hasColumn(t, col));
    return elsewhere && `${elsewhere.name}.${col.toLowerCase()}`;
  }

  /** WHERE item = Walnut boards: the words that were meant as one text, if the piece at `i` is one of them. */
  function forgottenQuotes(l: Piece[], i: number): string | undefined {
    // Nord-Wald, BR-07-RK: a hyphen without spaces belongs to the word, unless a real column stands beside it
    const real = (p?: Piece) => p?.kind === 'word' && visible.some((t) => hasColumn(t, p.s));
    const solid = (p?: Piece) => (p?.kind === 'word' && !real(p)) || p?.kind === 'number';
    const hyphen = (k: number) => is(l[k], '-') && solid(l[k - 1]) && solid(l[k + 1]);
    let first = i;
    while (hyphen(first - 1)) first -= 2;
    while (l[back(l, first)]?.kind === 'word' && !is(l[back(l, first)], ...COMPARING, 'AND', 'OR', 'WHERE', 'SELECT', 'IN')) { first = back(l, first); while (hyphen(first - 1)) first -= 2; }
    const before = back(l, first);
    const inList = is(l[before], ',', '(') && l.slice(0, before + 1).some((p, k) => is(p, 'IN') && is(l[next(l, k)], '(') && !l.slice(k, before).some((q) => is(q, ')', 'SELECT')));
    if (l[first]?.kind !== 'word' || !(is(l[before], ...COMPARING) || inList)) return undefined;
    let words = '';
    for (let k = first; l[k] && (l[k].kind === 'word' || l[k].kind === 'space' || hyphen(k) || (l[k].kind === 'number' && hyphen(k - 1))); k++) {
      if (is(l[k], 'AND', 'OR', 'GROUP', 'ORDER', 'LIMIT', 'HAVING', 'UNION')) break;
      words += l[k].s;
    }
    return words.trim();
  }

  /** LIKE %walnut% without quotes: the pattern, or nothing. */
  function unquotedPattern(l: Piece[], i: number): string | undefined {
    let words = '';
    for (; l[i] && (l[i].kind === 'word' || is(l[i], '%')); i++) words += l[i].s;
    return words.includes('%') && /[a-z]/i.test(words) ? words : undefined;
  }

  function explain(raw: string, l: Piece[]): QueryOutcome {
    const m = (re: RegExp) => re.exec(raw);
    let hit: RegExpExecArray | null;
    if (/interrupted|out of memory|string or blob too big/i.test(raw)) return no(ERRORS.tooLong, raw);
    if (/readonly|not authorized/i.test(raw)) {
      const verb = l.find((p) => is(p, 'DELETE', 'UPDATE', 'INSERT', 'REPLACE'));
      return { ok: false, message: FORGERY.find((f) => f.test.test(verb?.s ?? 'update'))!.say, raw, quip: 'forgery' };
    }
    // Words from other, later databases
    if (/syntax error|^no such (column|table): (interval|lateral|generate_series)/i.test(raw)) {
      const i = l.findIndex((p, k) => p.kind === 'word' && (/^(lateral|interval|generate_series)$/i.test(p.s) || (is(p, 'DISTINCT') && is(l[next(l, k)], 'ON'))));
      if (i >= 0) return no(fillIn(ERRORS.afterMyTime, is(l[i], 'DISTINCT') ? 'DISTINCT ON' : l[i].s.toUpperCase()), raw);
    }
    const used = usedTables(l);
    const pattern = l.findIndex((p, i) => is(p, 'LIKE', '=') && /^(word|sign)$/.test(l[next(l, i)]?.kind ?? '') && unquotedPattern(l, next(l, i)));
    if (pattern >= 0 && /^no such column|syntax error|^incomplete/.test(raw)) return no(fillIn(ERRORS.noColumnQuote, unquotedPattern(l, next(l, pattern))), raw);
    if ((hit = m(/^no such column: "?([^"]+)"?/))) {
      const name = hit[1].split(' - ')[0];
      const at = l.findIndex((p) => p.kind === 'word' && p.s.toLowerCase() === name.toLowerCase());
      const near = nearColumn(name, used);
      const value = at >= 0 ? forgottenQuotes(l, at) : undefined;
      if (value && !(near && !near.includes('.') && distance(bare(name), bare(near)) <= 1)) return no(fillIn(ERRORS.noColumnQuote, value), raw);
      return no(near ? fillIn(ERRORS.noColumnNear, name, near) : fillIn(ERRORS.noColumn, name), raw);
    }
    if ((hit = m(/^no such table: (.+)/))) {
      const name = hit[1].replace(/^main\./, '');
      const names = visible.map((t) => t.name);
      const also = TABLE_ALSO[name.toLowerCase()];
      const near = (also && names.includes(also) ? also : undefined) ?? nearest(name, names);
      return no(near ? fillIn(ERRORS.noTableNear, name, near) : fillIn(ERRORS.noTable, name), raw);
    }
    if ((hit = m(/^ambiguous column name: (.+)/))) {
      const col = hit[1];
      const owner = used.find((u) => hasColumn(u.table, col));
      return no(fillIn(ERRORS.ambiguous.replace('orders.$1', `${owner?.as ?? 'orders'}.$1`), col), raw);
    }
    if (/^misuse of (aliased )?aggregate/.test(raw)) return no(ERRORS.aggregateWhere, raw);
    if ((hit = m(/^no such function: (.+)/))) return no(fillIn(ERRORS.noFunction, hit[1].toUpperCase()), raw);
    if (/^incomplete input|^unrecognized token: "['"]/.test(raw)) return no(ERRORS.incomplete, raw);
    if ((hit = m(/^near "(.*)": syntax error/s)) || (hit = m(/^unrecognized token: "(.*)"/s))) {
      const word = hit[1];
      for (let i = 0; i < l.length; i++) {
        if (l[i].kind !== 'word' || l[i].s !== word) continue;
        const value = forgottenQuotes(l, i);
        if (value && value.includes(' ')) return no(fillIn(ERRORS.noColumnQuote, value), raw);
        // FROM order: a word of the language where a table was meant
        const table = TABLE_ALSO[word.toLowerCase()];
        if (table && visible.some((t) => t.name === table) && is(l[back(l, i)], 'FROM', 'JOIN', ',')) return no(fillIn(ERRORS.noTableNear, word, table), raw);
        const meant = KEYWORDS.find((k) => { const d = distance(word.toUpperCase(), k); return d > 0 && d <= (k.length > 4 ? 2 : 1) || (k.length === 4 && [...k].sort().join() === [...word.toUpperCase()].sort().join() && k !== word.toUpperCase()); });
        if (meant && MORE.typo) return no(fillIn(MORE.typo, word, meant), raw);
        if (back(l, i) < 0 && MORE.start && !/^(select|with)$/i.test(word)) return no(fillIn(MORE.start, word), raw);
      }
      return no(fillIn(ERRORS.syntaxNear, word), raw);
    }
    return no(fillIn(ERRORS.other, raw), raw);
  }

  /* ---------- the office ---------- */
  let diskIn = false;
  const info = (t: TableData): TableInfo => ({ name: t.name, columns: t.columns.map((c) => c.name), rows: t.rows.length, note: t.note });
  return {
    run,
    tables: () => visible.map(info),
    insertDisk() {
      if (diskIn) return;
      diskIn = true;
      db.run('PRAGMA query_only = OFF');
      fileTable(world.cards);
      db.run('PRAGMA query_only = ON');
      learn(world.cards);
    },
    ejectDisk() {
      if (!diskIn) return;
      diskIn = false;
      db.run('PRAGMA query_only = OFF');
      db.run(`DROP TABLE ${world.cards.name}`);
      db.run('PRAGMA query_only = ON');
      visible.splice(visible.indexOf(world.cards), 1);
    },
    index: world.index,
    card(code) {
      const row = world.cards.rows.find((r) => r[0] === code);
      if (!row) return undefined;
      return { order_no: Number(row[1]), item: world.items.get(Number(row[1]))!, filed_on: String(row[2]) };
    },
  };
}

/* ---------- dates written in other ways ---------- */
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const day = (y: string, mo: string | number, d: string) => `${y.length === 2 ? `19${y}` : y}-${String(mo).padStart(2, '0')}-${d.padStart(2, '0')}`;
function otherDate(v: string): string | undefined {
  let m = /^(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})$/.exec(v);
  if (m) { const iso = day(m[1], m[2], m[3]); return iso === v ? undefined : quote(iso); }
  if ((m = /^(\d{1,2})[-/. ]+(\d{1,2})[-/. ]+(\d{4}|\d{2})$/.exec(v))) return quote(+m[2] > 12 ? day(m[3], m[1], m[2]) : day(m[3], m[2], m[1]));
  const month = (s: string) => MONTHS.indexOf(s.slice(0, 3).toLowerCase()) + 1;
  if ((m = /^(\d{1,2})\.? ([a-z]{3,9})\.?,? (\d{4})$/i.exec(v)) && month(m[2])) return quote(day(m[3], month(m[2]), m[1]));
  if ((m = /^([a-z]{3,9})\.? (\d{1,2}),? (\d{4})$/i.exec(v)) && month(m[1])) return quote(day(m[3], month(m[1]), m[2]));
  return undefined;
}
/** ordered_on = 1998-11-14 without quotes is a sum, and the answer is 1973. */
function bareDate(l: Piece[]): Piece[] | undefined {
  const out: Piece[] = [];
  let any = false;
  for (let i = 0; i < l.length; i++) {
    const [y, a, mo, b, d] = l.slice(i, i + 5);
    if (y.kind === 'number' && /^199\d$/.test(y.s) && is(a, '-') && mo?.kind === 'number' && is(b, '-') && d?.kind === 'number') {
      out.push({ kind: 'text', s: quote(day(y.s, mo.s, d.s)) });
      any = true; i += 4;
    } else out.push(l[i]);
  }
  return any ? out : undefined;
}
