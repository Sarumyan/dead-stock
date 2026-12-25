/* Reads a question as a list of small pieces, and quietly translates the habits of other databases. */

export type Kind = 'space' | 'text' | 'quoted' | 'word' | 'number' | 'sign' | 'open';
export interface Piece { kind: Kind; s: string }

const SPACE = /[\s\u00a0\u200b\ufeff]/;
const SIGNS = ['->>', '::', '||', '<=', '>=', '<>', '!=', '==', '&&', '->', '!~', '~*'];

/** 'open' is a quote that was never closed. Comments become a space. */
export function pieces(sql: string): Piece[] {
  const out: Piece[] = [];
  const put = (kind: Kind, s: string) => out.push({ kind, s });
  let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    if (SPACE.test(c)) {
      while (i < sql.length && SPACE.test(sql[i])) i++;
      put('space', ' ');
    } else if (sql.startsWith('--', i)) {
      while (i < sql.length && sql[i] !== '\n') i++;
      put('space', ' ');
    } else if (sql.startsWith('/*', i)) {
      const end = sql.indexOf('*/', i + 2);
      i = end < 0 ? sql.length : end + 2;
      put('space', ' ');
    } else if (/['\u2018\u2019\u201a\u00b4]/.test(c)) {
      // Straight quotes may contain an apostrophe pasted from a letter; curly ones end at the next quote of any shape.
      const straight = c === "'" && closes(sql, i);
      let s = '';
      let closed = false;
      i++;
      while (i < sql.length) {
        if (straight ? sql[i] === "'" : /['\u2018\u2019\u00b4]/.test(sql[i])) {
          if (sql[i] === "'" && sql[i + 1] === "'") { s += "'"; i += 2; continue; }
          closed = true; i++; break;
        }
        s += /[\u2018\u2019]/.test(sql[i]) ? "'" : sql[i] === '\u00a0' ? ' ' : sql[i];
        i++;
      }
      put(closed ? 'text' : 'open', quote(s));
    } else if (/["\u201c\u201d\u201e]/.test(c)) {
      const end = [...sql.slice(i + 1)].findIndex((x) => /["\u201c\u201d]/.test(x));
      if (end < 0) { put('open', sql.slice(i)); i = sql.length; } else {
        put('quoted', `"${sql.slice(i + 1, i + 1 + end)}"`);
        i += end + 2;
      }
    } else if (c === '`' || c === '[') {
      const end = sql.indexOf(c === '[' ? ']' : '`', i + 1);
      if (end < 0) { put('open', sql.slice(i)); i = sql.length; } else { put('quoted', sql.slice(i, end + 1)); i = end + 1; }
    } else if (/[A-Za-z_\u00c0-\uffff]/.test(c) && !/[\u2010-\u2015\u2212]/.test(c)) {
      const m = /^[A-Za-z0-9_$\u00c0-\u024f]+/.exec(sql.slice(i)) ?? [c];
      put('word', m[0]); i += m[0].length;
    } else if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(sql[i + 1] ?? ''))) {
      const m = /^[0-9]*\.?[0-9]*(?:[eE][+-]?[0-9]+)?/.exec(sql.slice(i))!;
      put('number', m[0]); i += m[0].length;
    } else if (/[\u2010-\u2015\u2212]/.test(c)) { put('sign', '-'); i++; } else {
      const two = SIGNS.find((s) => sql.startsWith(s, i)) ?? c;
      put('sign', two); i += two.length;
    }
  }
  return out;
}
/** Is there another straight quote before the end? If not, a curly one will have to do. */
const closes = (sql: string, i: number) => sql.indexOf("'", i + 1) > 0;

export const quote = (s: string) => `'${s.replace(/'/g, "''")}'`;
export const unquote = (p: Piece) => (p.kind === 'text' ? p.s.slice(1, -1).replace(/''/g, "'") : p.s.slice(1, -1));
export const write = (list: Piece[]) => list.map((p) => p.s).join('').trim();
export const is = (p: Piece | undefined, ...words: string[]) => !!p && (p.kind === 'word' || p.kind === 'sign') && words.includes(p.s.toUpperCase());

/** Next and previous piece that is not a space. */
export const next = (list: Piece[], i: number) => { do i++; while (list[i]?.kind === 'space'); return i; };
export const back = (list: Piece[], i: number) => { do i--; while (list[i]?.kind === 'space'); return i; };

/** Position of the bracket that closes the one at `i`. */
function closing(list: Piece[], i: number): number {
  let depth = 0;
  for (let k = i; k < list.length; k++) {
    if (is(list[k], '(')) depth++;
    if (is(list[k], ')') && --depth === 0) return k;
  }
  return -1;
}
/** Where the value that ends at `i` begins: a name, a.b, a number, a text, f(...) or (...). */
function beginning(list: Piece[], i: number): number {
  let start = i;
  if (is(list[i], ')')) {
    let depth = 0;
    for (let k = i; k >= 0; k--) {
      if (is(list[k], ')')) depth++;
      if (is(list[k], '(') && --depth === 0) { start = k; break; }
    }
    const f = back(list, start);
    if (list[f]?.kind === 'word' && !is(list[f], 'IN', 'AND', 'OR', 'NOT', 'SELECT', 'WHERE', 'ON', 'BY', 'WHEN', 'THEN', 'ELSE', 'HAVING', 'AS', 'LIKE')) start = f;
    else return start;
  }
  while (is(list[start - 1], '.') && list[start - 2]) start -= 2;
  return start;
}

/** 30 November 1998, five past four. The office computer was switched off then, and it still believes it. */
export const NOW = '1998-11-30 16:05:00';
const TODAY = NOW.slice(0, 10);
const w = (s: string): Piece => ({ kind: 'word', s });
const sign = (s: string): Piece => ({ kind: 'sign', s });
const text = (s: string): Piece => ({ kind: 'text', s: quote(s) });
const gap: Piece = { kind: 'space', s: ' ' };

const CAST: Record<string, string> = {
  INT: 'INTEGER', INTEGER: 'INTEGER', BIGINT: 'INTEGER', SMALLINT: 'INTEGER', INT4: 'INTEGER', INT8: 'INTEGER', SIGNED: 'INTEGER',
  NUMERIC: 'REAL', DECIMAL: 'REAL', FLOAT: 'REAL', FLOAT8: 'REAL', REAL: 'REAL', DOUBLE: 'REAL',
  TEXT: 'TEXT', VARCHAR: 'TEXT', CHAR: 'TEXT', BPCHAR: 'TEXT', DATE: 'DATE', TIMESTAMP: 'TEXT', TIMESTAMPTZ: 'TEXT', DATETIME: 'TEXT', TIME: 'TEXT',
};

/** Rewrites what SQLite would not understand, or would misunderstand in silence. */
export function translate(source: Piece[]): Piece[] {
  const l = source.map((p) => ({ ...p }));
  for (let i = 0; i < l.length; i++) {
    const n = next(l, i);
    const b = back(l, i);
    if (is(l[i], 'ILIKE')) l[i] = w('LIKE');
    else if (is(l[i], 'RLIKE') || (is(l[i], '~', '~*') && l[n]?.kind === 'text')) l.splice(i, 1, gap, w('REGEXP'), gap);
    else if (is(l[i], '&&')) l.splice(i, 1, gap, w('AND'), gap);
    else if (is(l[i], 'ISNULL') && is(l[n], '(')) l[i] = w('IFNULL');
    else if (is(l[i], 'DATE', 'TIMESTAMP') && l[n]?.kind === 'text') l[i] = gap;
    else if (is(l[i], 'CURRENT_DATE', 'CURRENT_TIMESTAMP') && !is(l[b], '.', 'AS')) {
      l[i] = text(is(l[i], 'CURRENT_DATE') ? TODAY : NOW);
      if (is(l[n], '(') && is(l[next(l, n)], ')')) l.splice(n, next(l, n) - n + 1);
    } else if (l[i].kind === 'text' && /^'now'$/i.test(l[i].s) && is(l[b], '(', ',')) l[i] = text(NOW);
    else if (is(l[i], 'EXTRACT') && is(l[n], '(')) {
      // EXTRACT(YEAR FROM x)
      const part = next(l, n);
      const from = next(l, part);
      if (l[part]?.kind === 'word' && is(l[from], 'FROM')) { l[i] = w('DATE_PART'); l[part] = text(l[part].s.toLowerCase()); l[from] = sign(','); }
    } else if (is(l[i], 'POSITION', 'SUBSTRING', 'SUBSTR') && is(l[n], '(')) {
      // POSITION(a IN b), SUBSTRING(x FROM 1 FOR 2)
      const end = closing(l, n);
      let depth = 0;
      for (let k = n; k < end; k++) {
        if (is(l[k], '(')) depth++;
        if (is(l[k], ')')) depth--;
        if (depth === 1 && is(l[k], ...(is(l[i], 'POSITION') ? ['IN'] : ['FROM', 'FOR']))) l[k] = sign(',');
      }
    } else if (is(l[i], 'CAST') && is(l[n], '(')) {
      // CAST('1998-11-14' AS DATE) is 1998 in SQLite, which helps nobody
      const end = closing(l, n);
      const type = end > 0 ? back(l, end) : -1;
      if (type > 0 && is(l[type], 'DATE', 'TIMESTAMP', 'DATETIME') && is(l[back(l, type)], 'AS')) l[type] = w('TEXT');
    } else if (is(l[i], '::')) {
      let end = n;
      const type = CAST[l[n]?.s.toUpperCase()];
      if (!type || b < 0) continue;
      if (is(l[next(l, end)], 'PRECISION')) end = next(l, end);
      if (is(l[next(l, end)], '(')) end = closing(l, next(l, end));
      const start = beginning(l, b);
      const value = l.slice(start, b + 1);
      const made = type === 'DATE' ? [w('DATE'), sign('('), ...value, sign(')')] : [w('CAST'), sign('('), ...value, gap, w('AS'), gap, w(type), sign(')')];
      l.splice(start, end - start + 1, ...made);
      i = start + made.length - 1;
    }
  }
  return limit(l);
}

/** SELECT TOP 10 ..., and FETCH FIRST 10 ROWS ONLY. */
function limit(l: Piece[]): Piece[] {
  const first = next(l, -1);
  const top = next(l, first);
  const many = next(l, top);
  if (is(l[first], 'SELECT') && is(l[top], 'TOP') && l[many]?.kind === 'number' && !l.some((p) => is(p, 'LIMIT'))) {
    const n = l[many];
    return [...l.slice(0, top), ...l.slice(many + 1), gap, w('LIMIT'), gap, n];
  }
  const fetch = l.findIndex((p, i) => is(p, 'FETCH') && is(l[next(l, i)], 'FIRST', 'NEXT'));
  if (fetch > 0) {
    const n = l.slice(fetch).find((p) => p.kind === 'number') ?? { kind: 'number' as const, s: '1' };
    return [...l.slice(0, fetch), w('LIMIT'), gap, n];
  }
  return l;
}
