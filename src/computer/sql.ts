/* SQL for the editor and the manual: colours, and completion that knows only what exists now. */
import { SQLDialect, SQLite, sql } from '@codemirror/lang-sql';
import { highlightTree, tagHighlighter, tags as t } from '@lezer/highlight';
import type { Completion, CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { disk, getOffice } from '../state';

/** Only the words that make a question. The full list also colours role, name and the like, which are columns here. */
const books = SQLDialect.define({
  ...SQLite.spec,
  keywords: 'select distinct all from where and or not in like glob escape between is isnull notnull join left right full inner outer cross natural on using as group by having order asc desc limit offset union except intersect case when then else end with recursive exists collate nocase cast over partition values insert into update set delete drop create alter table',
  types: 'integer real text',
  builtin: '',
});
export const language = () => sql({ dialect: books });

export const colours = tagHighlighter([
  { tag: [t.keyword, t.operatorKeyword, t.modifier], class: 'dc-s-key' },
  { tag: [t.string, t.special(t.string)], class: 'dc-s-text' },
  { tag: [t.number, t.bool, t.null], class: 'dc-s-num' },
  { tag: [t.lineComment, t.blockComment], class: 'dc-s-rem' },
  { tag: [t.standard(t.name), t.function(t.name), t.typeName], class: 'dc-s-fn' },
]);

export function pieces(code: string): { text: string; cls: string }[] {
  const out: { text: string; cls: string }[] = [];
  let at = 0;
  highlightTree(books.language.parser.parse(code), colours, (from, to, cls) => {
    if (from > at) out.push({ text: code.slice(at, from), cls: '' });
    out.push({ text: code.slice(from, to), cls });
    at = to;
  });
  if (at < code.length) out.push({ text: code.slice(at), cls: '' });
  return out;
}

const WORDS = ['SELECT', 'DISTINCT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'LIKE', 'BETWEEN', 'IS NULL', 'IS NOT NULL', 'NULL', 'JOIN', 'LEFT JOIN', 'ON', 'AS',
  'GROUP BY', 'HAVING', 'ORDER BY', 'ASC', 'DESC', 'LIMIT', 'UNION', 'EXCEPT', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'WITH', 'EXISTS', 'COLLATE NOCASE'];
const FUNCTIONS = ['SUM', 'COUNT', 'MIN', 'MAX', 'AVG', 'ROUND', 'ABS', 'SUBSTR', 'LENGTH', 'LOWER', 'UPPER', 'GROUP_CONCAT', 'COALESCE'];
const NOT_ALIAS = /^(where|join|left|inner|cross|on|group|order|having|limit|union|except|intersect|natural|using|as)$/i;

/** Table names and aliases used anywhere in the question, both pointing at the table. */
function used(text: string, names: Set<string>) {
  const map = new Map<string, string>();
  for (const m of text.matchAll(/(?:\b(?:from|join)|,)\s+(\w+)(?:\s+(?:as\s+)?(\w+))?/gi)) {
    const name = m[1].toLowerCase();
    if (!names.has(name)) continue;
    map.set(name, name);
    if (m[2] && !NOT_ALIAS.test(m[2])) map.set(m[2].toLowerCase(), name);
  }
  return map;
}

export function complete(ctx: CompletionContext): CompletionResult | null {
  void disk.peek();
  const tables = getOffice()?.tables() ?? [];
  const text = ctx.state.doc.toString();
  const before = text.slice(0, ctx.pos);
  // Not inside a text in quotes.
  if ((before.match(/'/g)?.length ?? 0) % 2) return null;
  const names = new Set(tables.map((x) => x.name));
  const here = used(text, names);

  const dotted = /(\w+)\.(\w*)$/.exec(before);
  if (dotted) {
    const table = tables.find((x) => x.name === (here.get(dotted[1].toLowerCase()) ?? dotted[1].toLowerCase()));
    if (!table || table.columns.includes(dotted[2])) return null;
    return { from: ctx.pos - dotted[2].length, options: table.columns.map((c) => ({ label: c, detail: table.name, type: 'column' })) };
  }

  const word = /[A-Za-z_]\w*$/.exec(before)?.[0] ?? '';
  const wantsTable = /\b(?:from|join)\s+\w*$/i.test(before);
  if (!word && !ctx.explicit && !wantsTable) return null;
  if (/\d\w*$/.test(before) && !word) return null;
  // After AS the player is inventing a name.
  if (!ctx.explicit && /\bas\s+\w*$/i.test(before)) return null;

  const options: Completion[] = tables.map((x) => ({ label: x.name, detail: `${x.rows} rows`, type: 'table', boost: wantsTable ? 50 : 0 }));
  if (!wantsTable) {
    const open = new Set(here.values());
    const scope = open.size ? tables.filter((x) => open.has(x.name)) : tables;
    const owners = new Map<string, string[]>();
    for (const x of scope) for (const c of x.columns) owners.set(c, [...(owners.get(c) ?? []), x.name]);
    for (const [c, own] of owners) {
      if (open.size && own.length > 1) {
        // Both tables have it, so write down whose it is.
        for (const o of own) {
          const alias = [...here].find(([a, n]) => n === o && a !== o)?.[0] ?? o;
          options.push({ label: c, detail: o, apply: `${alias}.${c}`, type: 'column', boost: 20 });
        }
      } else options.push({ label: c, detail: own.length > 2 ? `${own.length} tables` : own.join(', '), type: 'column', boost: open.size ? 20 : 5 });
    }
    const afterIs = /\bis\s+\w*$/i.test(before);
    for (const w of WORDS) if (!afterIs || !w.startsWith('IS ')) options.push({ label: w, type: 'word' });
    for (const f of FUNCTIONS) options.push({ label: f, detail: '( )', apply: `${f}(`, type: 'word', boost: -10 });
  }
  // The same for the last word of two: "order by", "is null".
  const said = before.toLowerCase().replace(/\s+/g, ' ');
  if (word && !ctx.explicit && WORDS.some((w) => w.includes(' ') && said.endsWith(` ${w.toLowerCase()}`))) return null;
  // A finished word needs no help, and Enter should then simply begin a new line.
  if (word && !ctx.explicit && options.some((o) => o.label.toLowerCase() === word.toLowerCase() && typeof o.apply !== 'string')) return null;
  return { from: ctx.pos - word.length, options };
}
