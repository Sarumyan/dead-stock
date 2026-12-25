import { useEffect, useRef, useState } from 'preact/hooks';
import type { TargetedKeyboardEvent } from 'preact';
import type { TableInfo } from '../db/contract';
import { disk } from '../state';
import { drawer, editor, panel } from './screen';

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
    setFresh(true);
    setOpen((o) => [...o.filter((x) => x !== 'orders'), 'index_cards']);
    setShown('index_cards');
    setTimeout(() => setFresh(false), 4000);
  }, [disk.value, panel.value]);

  const rows = tables.flatMap((t) => [{ t, c: '' }, ...(open.includes(t.name) ? t.columns.map((c) => ({ t, c })) : [])]);
  const place = Math.min(at, rows.length - 1);
  const toggle = (n: string, on?: boolean) => setOpen((o) => (on ?? !o.includes(n) ? [...o.filter((x) => x !== n), n] : o.filter((x) => x !== n)));
  const put = (t: TableInfo, c: string) => {
    editor()?.insert(c || t.name, c ? 'column' : 'table');
    if (!c) toggle(t.name, true);
    drawer.value = false;
  };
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
    else if (e.key === 'Enter' || e.key === ' ') put(r.t, r.c);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  const noted = tables.find((t) => t.name === shown) ?? tables[0];
  return (
    <section class="dc-win dc-tables" aria-label="Tables">
      <h2 class="dc-title">Tables</h2>
      <ul class="dc-tree" role="tree" aria-label="Tables and their columns. Enter puts a name in the question." ref={tree} onKeyDown={keys}>
        {rows.map(({ t, c }, i) => (
          <li key={`${t.name}.${c}`} role="treeitem" aria-level={c ? 2 : 1} aria-expanded={c ? undefined : open.includes(t.name)}
            aria-label={c ? `${c}, column of ${t.name}` : `${t.name}, ${t.rows} rows`} tabIndex={i === place ? 0 : -1}
            class={`${c ? 'dc-col' : 'dc-tab'}${fresh && t.name === 'index_cards' ? ' dc-fresh' : ''}`}
            onFocus={() => { setAt(i); setShown(t.name); }} onPointerEnter={() => setShown(t.name)} onClick={() => put(t, c)}>
            {!c && (
              <span class={`dc-twist${open.includes(t.name) ? ' is-open' : ''}`} aria-hidden="true" title={open.includes(t.name) ? 'Hide the columns' : 'Show the columns'}
                onClick={(e) => { e.stopPropagation(); toggle(t.name); }} />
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
