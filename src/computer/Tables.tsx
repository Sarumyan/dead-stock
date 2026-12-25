import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { TargetedKeyboardEvent } from 'preact';
import type { TableInfo } from '../db/contract';
import { disk, draft } from '../state';
import { bringTables, drawer, editor, panel } from './screen';

export function Tables({ tables }: { tables: TableInfo[] }) {
  const [open, setOpen] = useState<string[]>(['orders']);
  const [shown, setShown] = useState('orders');
  const [fresh, setFresh] = useState(false);
  const [at, setAt] = useState(0);
  const tree = useRef<HTMLUListElement>(null);
  const hadDisk = useRef(disk.value);

  // The new table announces itself once.
  useEffect(() => {
    if (!disk.value || hadDisk.current || panel.value !== 'none') return;
    hadDisk.current = true;
    bringTables();
    setFresh(true);
    setOpen((o) => [...o.filter((x) => x !== 'orders'), 'index_cards']);
    setShown('index_cards');
    setTimeout(() => setFresh(false), 4000);
  }, [disk.value, panel.value]);

  const rows = tables.flatMap((t) => [{ t, c: '' }, ...(open.includes(t.name) ? t.columns.map((c) => ({ t, c })) : [])]);
  const place = Math.min(at, rows.length - 1);
  const toggle = (n: string, on?: boolean) => setOpen((o) => (on ?? !o.includes(n) ? [...o.filter((x) => x !== n), n] : o.filter((x) => x !== n)));
  const last = useRef({ name: '', at: 0 });
  /** The second half of a double-click must not undo or repeat the first. */
  const justPut = (t: TableInfo) => last.current.name === t.name && Date.now() - last.current.at < 700;
  const put = (t: TableInfo, c: string) => {
    if (!c) last.current = { name: t.name, at: Date.now() };
    editor()?.insert(c || t.name, c ? 'column' : 'table');
    if (!c) toggle(t.name, true);
    drawer.value = false;
  };
  /** With a question half written, a table's name only shows its columns. On an empty page it begins the question. */
  const press = (t: TableInfo, c: string) => { if (c || !draft.value.trim()) put(t, c); else if (!justPut(t)) toggle(t.name); };

  // What has just been opened should be seen, header first.
  const newest = open[open.length - 1];
  const before = useRef(open.length);
  useLayoutEffect(() => {
    const el = tree.current!;
    const grew = open.length > before.current;
    before.current = open.length;
    if (!grew) return;
    const items = [...el.querySelectorAll<HTMLElement>('[role=treeitem]')];
    const head = rows.findIndex((r) => r.t.name === newest);
    const first = items[head];
    const end = items[head + (rows[head]?.t.columns.length ?? 0)];
    if (!first || !end) return;
    el.scrollTop = Math.min(first.offsetTop, Math.max(el.scrollTop, end.offsetTop + end.offsetHeight - el.clientHeight));
  }, [open]);

  const go = (i: number) => {
    const n = Math.max(0, Math.min(rows.length - 1, i));
    setAt(n);
    tree.current?.querySelectorAll<HTMLElement>('[role=treeitem]')[n]?.focus();
  };
  const keys = (e: TargetedKeyboardEvent<HTMLUListElement>) => {
    const r = rows[place];
    if (!r) return;
    if (e.key === 'ArrowDown') go(place + 1);
    else if (e.key === 'ArrowUp') go(place - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(rows.length - 1);
    else if (e.key === 'ArrowRight') { if (r.c) return; if (open.includes(r.t.name)) go(place + 1); else toggle(r.t.name, true); }
    else if (e.key === 'ArrowLeft') { if (r.c) go(rows.findIndex((x) => x.t === r.t)); else toggle(r.t.name, false); }
    else if (e.key === 'Enter' && e.shiftKey) put(r.t, r.c);
    else if (e.key === 'Enter' || e.key === ' ') press(r.t, r.c);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  const noted = tables.find((t) => t.name === shown) ?? tables[0];
  return (
    <section class="dc-win dc-tables" aria-label="Tables">
      <h2 class="dc-title">Tables</h2>
      <ul class="dc-tree" role="tree" aria-label="Tables and their columns. Enter opens a table or puts a column in the question. Shift and Enter puts a table in the question." ref={tree} onKeyDown={keys}>
        {rows.map(({ t, c }, i) => (
          <li key={`${t.name}.${c}`} role="treeitem" aria-level={c ? 2 : 1} aria-expanded={c ? undefined : open.includes(t.name)}
            aria-label={c ? `${c}, column of ${t.name}` : `${t.name}, ${t.rows} rows`} tabIndex={i === place ? 0 : -1}
            class={`${c ? 'dc-col' : 'dc-tab'}${fresh && t.name === 'index_cards' ? ' dc-fresh' : ''}`}
            onFocus={() => { setAt(i); setShown(t.name); }} onPointerEnter={() => setShown(t.name)} title={c ? undefined : 'Double-click puts the name in the question'}
            onClick={(e) => { if (e.detail < 2 || !c) press(t, c); }}
            onDblClick={() => { if (!c && !justPut(t)) put(t, c); }}>
            {!c && (
              <span class={`dc-twist${open.includes(t.name) ? ' is-open' : ''}`} aria-hidden="true" title={open.includes(t.name) ? 'Hide the columns' : 'Show the columns'}
                onClick={(e) => { e.stopPropagation(); toggle(t.name); }} onDblClick={(e) => e.stopPropagation()} />
            )}
            <span class="dc-name">{c || t.name}</span>
            {!c && <span class="dc-count">{t.rows}</span>}
          </li>
        ))}
      </ul>
      {noted && <p class="dc-note" aria-live="polite"><b>{noted.name}</b>{noted.note}</p>}
    </section>
  );
}
