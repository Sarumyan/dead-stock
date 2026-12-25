import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import type { TargetedKeyboardEvent } from 'preact';
import { disk, manualPage } from '../state';
import { closePanel, hand, pages } from './screen';
import { sound } from '../audio/sound';
import { pieces } from './sql';

export function Manual() {
  const list = pages(disk.value || manualPage.value === 'cards');
  const i = Math.max(0, list.findIndex((p) => p.id === manualPage.value));
  const page = list[i];
  const index = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => { index.current?.querySelector<HTMLElement>('[aria-selected=true]')?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    sheet.current?.scrollTo(0, 0);
    index.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [page.id]);

  const turn = (n: number, focus = true) => {
    const to = list[(n + list.length) % list.length];
    if (to.id === page.id) return;
    manualPage.value = to.id;
    sound.play('paperFlip');
    if (focus) requestAnimationFrame(() => index.current?.querySelector<HTMLElement>('[aria-selected=true]')?.focus());
  };
  const keys = (e: TargetedKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') turn(i + 1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') turn(i - 1);
    else if (e.key === 'Home') turn(0);
    else if (e.key === 'End') turn(list.length - 1);
    else return;
    e.preventDefault();
  };
  const use = () => hand(page.example!);

  return (
    <div class="dc-box dc-manual" role="dialog" aria-modal="true" aria-label="Manual">
      <h2 class="dc-boxtitle">Manual</h2>
      <button type="button" class="dc-x" aria-label="Close the manual" onClick={closePanel}>Esc</button>
      <div class="dc-index" role="tablist" aria-orientation="vertical" aria-label="Pages" ref={index} onKeyDown={keys}>
        {list.map((p, n) => (
          <button key={p.id} type="button" role="tab" id={`dc-tab-${p.id}`} aria-selected={n === i} aria-controls="dc-sheet" tabIndex={n === i ? 0 : -1} onClick={() => turn(n, false)}>{p.title}</button>
        ))}
      </div>
      <div class="dc-sheet" id="dc-sheet" role="tabpanel" aria-labelledby={`dc-tab-${page.id}`} tabIndex={0} ref={sheet}>
        <h3>{page.title}</h3>
        {page.text.map((t) => <p key={t}>{t}</p>)}
        {page.example && (
          <div class="dc-example">
            <pre>{pieces(page.example).map((x, n) => <span key={n} class={x.cls}>{x.text}</span>)}</pre>
            <button type="button" class="dc-btn dc-btn-main" onClick={use}>Put it in the editor</button>
          </div>
        )}
        {page.margin && <p class="dc-margin">{page.margin}</p>}
      </div>
    </div>
  );
}
