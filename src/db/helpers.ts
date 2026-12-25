/* Functions that people know from other databases, so that they simply work. */
import type { Database } from 'sql.js';
import { NOW } from './phrases';

type V = string | number | null;
const str = (v: V) => (v === null ? '' : String(v));
/** A function where any missing value gives a missing answer. */
const strict = (f: (...a: never[]) => V) => (...a: V[]): V => (a.some((v) => v === null || v === undefined) ? null : f(...(a as never[])));

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const two = (n: number) => String(n).padStart(2, '0');

function moment(v: V): Date | null {
  const m = /^(\d{4})-(\d\d)(?:-(\d\d))?(?:[ T](\d\d):(\d\d)(?::(\d\d))?)?/.exec(str(v));
  const t = /^(\d\d):(\d\d)(?::(\d\d))?$/.exec(str(v));
  if (t) return new Date(Date.UTC(2000, 0, 1, +t[1], +t[2], +(t[3] ?? 0)));
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +(m[3] ?? 1), +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0))) : null;
}
const date = (d: Date) => d.toISOString().slice(0, 10);

function week(d: Date): number {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
}
function part(name: string, v: V): V {
  const d = moment(v);
  if (!d) return null;
  switch (name.toLowerCase().replace(/s$/, '')) {
    case 'year': case 'yyyy': case 'yy': return d.getUTCFullYear();
    case 'quarter': return Math.floor(d.getUTCMonth() / 3) + 1;
    case 'month': case 'mm': return d.getUTCMonth() + 1;
    case 'week': return week(d);
    case 'day': case 'dd': return d.getUTCDate();
    case 'dow': return d.getUTCDay();
    case 'isodow': return d.getUTCDay() || 7;
    case 'doy': return Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000) + 1;
    case 'hour': case 'hh': return d.getUTCHours();
    case 'minute': case 'mi': return d.getUTCMinutes();
    case 'second': return d.getUTCSeconds();
    case 'epoch': return d.getTime() / 1000;
    default: return null;
  }
}
function trunc(name: string, v: V): V {
  const d = moment(v);
  if (!d) return null;
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  switch (name.toLowerCase()) {
    case 'year': return `${y}-01-01`;
    case 'quarter': return date(new Date(Date.UTC(y, m - (m % 3), 1)));
    case 'month': return `${y}-${two(m + 1)}-01`;
    case 'week': return date(new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86400000));
    default: return date(d);
  }
}
/** TO_CHAR in the Postgres and Oracle manner. */
function toChar(v: V, format: string): V {
  const d = typeof v === 'number' ? null : moment(v);
  if (!d) return typeof v === 'number' ? new Intl.NumberFormat('en-US', { useGrouping: format.includes(','), minimumFractionDigits: (format.split('.')[1] ?? '').length, maximumFractionDigits: (format.split('.')[1] ?? '').length }).format(v) : str(v);
  const day = DAYS[d.getUTCDay()];
  const month = MONTHS[d.getUTCMonth()];
  return format.replace(/FM/g, '').replace(/YYYY|YY|MONTH|Month|month|MON|Mon|mon|MM|DAY|Day|day|DY|Dy|dy|DD|D|HH24|HH12|HH|MI|SS|Q|IW|WW/g, (f) => ({
    YYYY: String(d.getUTCFullYear()), YY: String(d.getUTCFullYear()).slice(2), MONTH: month.toUpperCase(), Month: month, month: month.toLowerCase(),
    MON: month.slice(0, 3).toUpperCase(), Mon: month.slice(0, 3), mon: month.slice(0, 3).toLowerCase(), MM: two(d.getUTCMonth() + 1),
    DAY: day.toUpperCase(), Day: day, day: day.toLowerCase(), DY: day.slice(0, 3).toUpperCase(), Dy: day.slice(0, 3), dy: day.slice(0, 3).toLowerCase(),
    DD: two(d.getUTCDate()), D: String(d.getUTCDay() + 1), HH24: two(d.getUTCHours()), HH12: two(d.getUTCHours() % 12 || 12), HH: two(d.getUTCHours() % 12 || 12),
    MI: two(d.getUTCMinutes()), SS: two(d.getUTCSeconds()), Q: String(Math.floor(d.getUTCMonth() / 3) + 1), IW: two(week(d)), WW: two(week(d)),
  } as Record<string, string>)[f]);
}
/** DATE_FORMAT in the MySQL manner. */
const dateFormat = (v: V, format: string): V => {
  const d = moment(v);
  if (!d) return null;
  const as: Record<string, string> = { Y: 'YYYY', y: 'YY', m: 'MM', d: 'DD', H: 'HH24', i: 'MI', s: 'SS', S: 'SS', M: 'Month', b: 'Mon', W: 'Day', a: 'Dy' };
  return format.replace(/%(.)/g, (_, c: string) => (as[c] ? str(toChar(v, as[c])) : c));
};
const left = (s: V, n: number) => { const c = [...str(s)]; return c.slice(0, n < 0 ? Math.max(0, c.length + n) : n).join(''); };
const right = (s: V, n: number) => { const c = [...str(s)]; return n === 0 ? '' : c.slice(n < 0 ? -n : Math.max(0, c.length - n)).join(''); };
const find = (inside: V, what: V) => str(inside).indexOf(str(what)) + 1;
const pad = (v: V, n: number, by: string, front: boolean) => { const s = str(v); return s.length >= n ? s.slice(0, n) : front ? s.padStart(n, by) : s.padEnd(n, by); };
const days = (a: V, b: V): V => { const x = moment(a), y = moment(b); return x && y ? Math.floor(x.getTime() / 86400000) - Math.floor(y.getTime() / 86400000) : null; };
/** Greatest and least pass over what is missing, as Postgres does. */
const extreme = (bigger: boolean) => (...a: V[]): V => a.filter((v) => v !== null).reduce<V>((m, v) => (m === null || (v! > m) === bigger ? v : m), null);

export function addHelpers(db: Database) {
  const one = (names: string, f: (...a: never[]) => V, arity = f.length) => {
    for (const name of names.split(' ')) {
      const g = strict(f);
      Object.defineProperty(g, 'length', { value: arity });
      db.create_function(name, g);
    }
  };
  one('left', (s: V, n: number) => left(s, n));
  one('right', (s: V, n: number) => right(s, n));
  for (const p of ['year', 'quarter', 'month', 'week', 'day', 'hour', 'minute']) one(p, (v: V) => part(p, v));
  one('dayofmonth', (v: V) => part('day', v));
  one('dayofyear', (v: V) => part('doy', v));
  one('dayofweek', (v: V) => { const d = part('dow', v); return d === null ? null : +d + 1; });
  one('weekday', (v: V) => { const d = part('isodow', v); return d === null ? null : +d - 1; });
  one('dayname', (v: V) => { const d = moment(v); return d && DAYS[d.getUTCDay()]; });
  one('monthname', (v: V) => { const d = moment(v); return d && MONTHS[d.getUTCMonth()]; });
  one('date_part datepart', (p: string, v: V) => part(p, v));
  one('date_trunc', (p: string, v: V) => trunc(p, v));
  one('to_char', (v: V, f: string) => toChar(v, f));
  one('date_format', (v: V, f: string) => dateFormat(v, f));
  one('to_date', (v: V) => str(v).slice(0, 10));
  one('to_date', (v: V, _f: string) => str(v).slice(0, 10), 2);
  one('datediff', (a: V, b: V) => days(a, b));
  one('strpos', (s: V, what: V) => find(s, what));
  one('position locate charindex', (what: V, s: V) => find(s, what));
  one('len char_length character_length', (s: V) => [...str(s)].length);
  one('ucase', (s: V) => str(s).toUpperCase());
  one('lcase', (s: V) => str(s).toLowerCase());
  one('initcap', (s: V) => str(s).toLowerCase().replace(/(^|[^\p{L}\d'])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()));
  one('reverse', (s: V) => [...str(s)].reverse().join(''));
  one('repeat', (s: V, n: number) => str(s).repeat(Math.max(0, Math.min(1000, n))));
  one('split_part', (s: V, by: string, n: number) => str(s).split(by)[n < 0 ? str(s).split(by).length + n : n - 1] ?? '');
  one('lpad', (s: V, n: number) => pad(s, n, ' ', true));
  one('rpad', (s: V, n: number) => pad(s, n, ' ', false));
  one('lpad', (s: V, n: number, by: string) => pad(s, n, by, true));
  one('rpad', (s: V, n: number, by: string) => pad(s, n, by, false));
  one('to_number', (s: V) => Number(str(s).replace(/,/g, '')) || 0);
  one('regexp', (pattern: string, s: V) => { try { return new RegExp(pattern, 'i').test(str(s)) ? 1 : 0; } catch { return 0; } });
  db.create_function('now', () => NOW);
  db.create_function('getdate', () => NOW);
  db.create_function('curdate', () => NOW.slice(0, 10));
  db.create_function('nvl', (a: V, b: V) => a ?? b);
  const many = (name: string, f: (...a: V[]) => V) => { Object.defineProperty(f, 'length', { value: -1 }); db.create_function(name, f); };
  many('greatest', extreme(true));
  many('least', extreme(false));
}
