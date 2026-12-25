import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { TargetedKeyboardEvent } from 'preact';
import type { Cell, QueryResult } from '../types';
import { backToEditor, beyond, calm, editor, makeRoom } from './screen';

const ROW = 23;
/** When everything cannot fit, long texts give way first, but never below this. */
const NARROW = 10;
const USUAL = 24;
const PAD = 13;
/** So few rows can also be read one line for each column. */
const FEW = 3;

const sum = (w: number[]) => w.reduce((a, b) => a + b, 0);

/** Widths in letters. Texts take the room that is left; if even the shortest do not fit, they stay moderate. */
function fit(cols: { name: string; numeric: boolean; ch: number }[], letters: number): number[] {
  const all = cols.map((c) => c.ch);
  if (sum(all) <= letters) return all;
  const floor = (at: number) => cols.map((c) => (c.numeric ? c.ch : Math.min(c.ch, Math.max(at, Math.min(c.name.length, USUAL)))));
  for (let at = Math.max(NARROW, letters); at >= NARROW; at--) {
    const w = floor(at);
    if (sum(w) <= letters) return w;
  }
  return floor(USUAL);
}

/** What stands in the cell. Long fractions are shortened here and shown whole in the line below. */
export const show = (v: Cell): string => (v === null ? 'NULL' : typeof v === 'number' && !Number.isInteger(v) ? String(Number(v.toFixed(4))) : String(v));
export const literal = (v: Cell): string => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${v.replace(/'/g, "''")}'`);

function spell(v: Cell): string {
  const m = typeof v === 'string' && /^(\d{4})-(\d\d)-(\d\d)$/.exec(v);
  if (m) {
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    if (!Number.isNaN(+d)) return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(',', '');
  }
  if (typeof v === 'number' && Math.abs(v) >= 10000) return v.toLocaleString('en-GB', { maximumFractionDigits: 10 });
  return v === null ? 'NULL: nothing was written here' : String(v);
}

export function Grid({ result, dim }: { result: QueryResult; dim: boolean }) {
  const { columns, rows } = result;
  const scroller = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ top: 0, height: 400, left: false, right: false, bar: 0, letters: 1000, room: 1000 });
  const [cell, setCell] = useState<{ r: number; c: number } | null>(null);

  const cols = useMemo(() => columns.map((name, i) => {
    let len = name.length;
    let numeric = false;
    let words = false;
    for (const row of rows) {
      const v = row[i];
      if (typeof v === 'number') numeric = true; else if (v !== null) words = true;
      const n = show(v).length;
      if (n > len) len = n;
    }
    return { name, numeric: numeric && !words, ch: len };
  }), [result]);
  const widths = useMemo(() => fit(cols, view.letters), [cols, view.letters]);
  const total = sum(cols.map((c) => c.ch));
  /** All of it at once, as on a card, when a few rows are too wide for the table. */
  const cards = rows.length > 0 && rows.length <= FEW && total > view.room;
  const template = widths.map((w) => `calc(${w}ch + ${PAD}px)`).join(' ');
  const probe = useRef<HTMLSpanElement>(null);
  const measured = useRef(() => {});

  useLayoutEffect(() => {
    const el = scroller.current!;
    const measure = () => {
      const ch = probe.current!.offsetWidth / 100;
      const right = el.scrollLeft + el.clientWidth;
      const heads = [...el.querySelectorAll<HTMLElement>('.dc-th')];
      const hidden = heads.filter((h) => h.offsetLeft + h.offsetWidth > right + 12).length;
      setView({ top: el.scrollTop, height: el.clientHeight, left: el.scrollLeft > 4, right: hidden > 0, bar: el.offsetWidth - el.clientWidth,
        letters: Math.floor((el.clientWidth - columns.length * PAD) / ch), room: Math.floor((el.offsetWidth - columns.length * PAD) / ch) });
      if ((beyond.peek()?.more ?? 0) !== hidden) {
        beyond.value = hidden ? { more: hidden, go() {
          // On to the first column that cannot be read whole; a very wide one still moves on.
          const next = heads.find((h) => h.offsetLeft + h.offsetWidth > el.scrollLeft + el.clientWidth + 12);
          const to = next && next.offsetLeft > el.scrollLeft + 4 ? next.offsetLeft : el.scrollLeft + el.clientWidth * .8;
          el.focus({ preventScroll: true }); // the button may vanish now, and the keys must stay with the program
          el.scrollTo({ left: to, behavior: calm() ? 'auto' : 'smooth' });
        } } : null;
      }
    };
    measured.current = measure;
    let wait = 0;
    const onScroll = () => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; measure(); }); };
    el.addEventListener('scroll', onScroll, { passive: true });
    const size = new ResizeObserver(measure);
    size.observe(el);
    measure();
    // Once for each answer: is it worth folding the tables away? Not if a card would show it better.
    const ch = probe.current!.offsetWidth / 100;
    const spare = el.closest('.dc-work')?.querySelector<HTMLElement>('.dc-tables')?.offsetWidth ?? 0;
    const need = total * ch + columns.length * PAD;
    if (spare && need > el.clientWidth && (rows.length > FEW || need <= el.clientWidth + spare - 28)) makeRoom();
    return () => { el.removeEventListener('scroll', onScroll); size.disconnect(); cancelAnimationFrame(wait); beyond.value = null; };
  }, []);

  // New widths, new edges.
  useLayoutEffect(() => measured.current(), [template, cards]);

  const first = Math.max(0, Math.floor(view.top / ROW) - 6);
  const last = Math.min(rows.length, Math.ceil((view.top + view.height) / ROW) + 6);

  const go = (r: number, c: number) => {
    if (!rows.length) return;
    r = Math.max(0, Math.min(rows.length - 1, r));
    c = Math.max(0, Math.min(columns.length - 1, c));
    setCell({ r, c });
  };
  // After the line below has appeared, so that it never covers the chosen cell.
  useLayoutEffect(() => {
    if (!cell) return;
    const el = scroller.current!;
    if (cards) {
      const line = el.querySelector<HTMLElement>('.is-cell');
      if (!line) return;
      if (line.offsetTop < el.scrollTop) el.scrollTop = line.offsetTop;
      else if (line.offsetTop + line.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = line.offsetTop + line.offsetHeight - el.clientHeight;
      return;
    }
    const top = cell.r * ROW;
    const room = el.clientHeight - ROW - 4;
    if (top < el.scrollTop) el.scrollTop = top;
    else if (top + ROW > el.scrollTop + room) el.scrollTop = top + ROW - room;
    const head = el.querySelectorAll<HTMLElement>('.dc-th')[cell.c];
    if (head) {
      const right = head.offsetLeft + head.offsetWidth;
      if (head.offsetLeft < el.scrollLeft) el.scrollLeft = head.offsetLeft;
      else if (right > el.scrollLeft + el.clientWidth) el.scrollLeft = Math.min(head.offsetLeft, right - el.clientWidth);
    }
  }, [cell]);
  const put = (at = cell) => { if (at) editor()?.insert(literal(rows[at.r][at.c]), 'value'); };
  const name = (n: string) => editor()?.insert(n, /^\w+$/.test(n) ? 'column' : 'value');
  const keys = (e: TargetedKeyboardEvent<HTMLDivElement>) => {
    const { r, c } = cell ?? { r: -1, c: 0 };
    const page = Math.max(1, Math.floor(view.height / ROW) - 2);
    if (e.key === 'Escape') { if (!cell) return; setCell(null); backToEditor(); }
    else if (cards && !e.ctrlKey && /^Arrow(Up|Down)$/.test(e.key)) {
      // On cards the columns stand below each other, and the next card follows the last line.
      const n = Math.max(0, Math.min(rows.length * columns.length - 1, cell ? r * columns.length + c + (e.key === 'ArrowDown' ? 1 : -1) : 0));
      go(Math.floor(n / columns.length), n % columns.length);
    }
    else if (cards && e.key === 'ArrowRight') go(r + 1, c);
    else if (cards && e.key === 'ArrowLeft') go(r - 1, c);
    else if (e.key === 'ArrowDown' && !e.ctrlKey) go(r + 1, c);
    else if (e.key === 'ArrowUp' && !e.ctrlKey) go(r - 1, c);
    else if (e.key === 'ArrowRight') go(Math.max(r, 0), cell ? c + 1 : 0);
    else if (e.key === 'ArrowLeft') go(Math.max(r, 0), c - 1);
    else if (e.key === 'PageDown') go(r + page, c);
    else if (e.key === 'PageUp') go(r - page, c);
    else if (e.key === 'Home') go(e.ctrlKey ? 0 : Math.max(r, 0), e.ctrlKey ? c : 0);
    else if (e.key === 'End') go(e.ctrlKey ? rows.length - 1 : Math.max(r, 0), e.ctrlKey ? c : columns.length - 1);
    else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && cell) put();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div class={`dc-answer${dim ? ' is-dim' : ''}`}>
      <div class={`dc-edges${view.left ? ' has-left' : ''}${view.right ? ' has-right' : ''}`} style={{ '--bar': `${view.bar}px` }}>
      <span class="dc-probe" ref={probe} aria-hidden="true" />
      <div class="dc-grid" ref={scroller} role="grid" tabIndex={dim ? -1 : 0} aria-rowcount={rows.length + 1} aria-colcount={columns.length}
        aria-label={`Answer, ${rows.length} rows. Arrow keys move, Enter copies the value into the question.`}
        aria-activedescendant={cell ? `dc-cell-${cell.r}-${cell.c}` : undefined} onKeyDown={keys}>
        {cards ? rows.map((row, r) => (
          <div key={r} class="dc-record" role="rowgroup" style={{ gridTemplateColumns: `calc(${Math.min(20, Math.max(...columns.map((n) => n.length)))}ch + ${PAD}px) minmax(0, 1fr)` }}>
            {row.map((v, c) => (
              <div key={c} class="dc-line" role="row">
                <div role="rowheader" class="dc-th" title={columns[c]} onDblClick={() => name(columns[c])}>{columns[c]}</div>
                <div id={`dc-cell-${r}-${c}`} role="gridcell" class={`dc-td${v === null ? ' is-null' : ''}${cell && cell.r === r && cell.c === c ? ' is-cell' : ''}`}
                  onClick={() => setCell({ r, c })} onDblClick={() => put({ r, c })}>{show(v)}</div>
              </div>
            ))}
          </div>
        )) : <>
        <div class="dc-tr dc-head" role="row" aria-rowindex={1} style={{ gridTemplateColumns: template }}>
          {cols.map((c, i) => (
            <div key={i} role="columnheader" class={`dc-th${c.numeric ? ' is-num' : ''}`} title="Double-click puts the name in the question"
              onDblClick={() => name(c.name)}>{c.name}</div>
          ))}
        </div>
        <div class="dc-body" style={{ height: `${rows.length * ROW}px` }}>
          {rows.slice(first, last).map((row, k) => {
            const r = first + k;
            return (
              <div key={r} class={`dc-tr${cell?.r === r ? ' is-row' : ''}`} role="row" aria-rowindex={r + 2} style={{ gridTemplateColumns: template, transform: `translateY(${r * ROW}px)` }}>
                {row.map((v, c) => (
                  <div key={c} id={`dc-cell-${r}-${c}`} role="gridcell" class={`dc-td${cols[c].numeric ? ' is-num' : ''}${v === null ? ' is-null' : ''}${cell && cell.r === r && cell.c === c ? ' is-cell' : ''}`}
                    onClick={() => setCell({ r, c })} title={show(v).length > widths[c] ? String(v) : undefined} onDblClick={() => put({ r, c })}>{show(v)}</div>
                ))}
              </div>
            );
          })}
        </div>
        </>}
      </div>
      </div>
      {cell && !dim && rows[cell.r] && (
        <div class="dc-cellline">
          <span class="dc-whole"><b>{columns[cell.c]}</b> {spell(rows[cell.r][cell.c])}</span>
          <button type="button" class="dc-link" onClick={() => put()} title="Enter, or double-click the value">Put in question</button>
        </div>
      )}
    </div>
  );
}
