import { useEffect, useRef, useState } from 'preact/hooks';
import { disk, getOffice, insertDisk } from '../state';
import { sound } from '../audio/sound';
import { calm, closePanel, hand } from './screen';

const BLOCKS = 20;

export const Floppy = () => (
  <svg class="dc-floppy" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M2 2h33l3 3v33H2z" fill="#20232e" /><path d="M10 2h20v12H10z" fill="#aeb6c4" /><path d="M22 4h5v8h-5z" fill="#20232e" />
    <path d="M7 20h26v18H7z" fill="#f4ecd2" /><path d="M10 25h20M10 29h20M10 33h13" stroke="#5a6bb0" stroke-width="1" />
  </svg>
);

/** The disk goes in, the drive reads, the new table arrives. */
export function Disk() {
  const [n, setN] = useState(calm() ? BLOCKS : 0);
  const ok = useRef<HTMLButtonElement>(null);
  const done = n >= BLOCKS;

  useEffect(() => { sound.play('floppy'); }, []);
  useEffect(() => {
    if (done) { insertDisk(); ok.current?.focus(); return; }
    // Uneven, as drives are.
    const t = setTimeout(() => setN(n + 1), n === 0 ? 900 : [70, 130, 60, 210, 90][n % 5]);
    return () => clearTimeout(t);
  }, [n]);

  const cards = done && disk.value ? getOffice()?.tables().find((t) => t.name === 'index_cards') : undefined;
  return (
    <div class="dc-box dc-disk" role="dialog" aria-modal="true" aria-label="Drive A">
      <h2 class="dc-boxtitle">Drive A:</h2>
      <div class={`dc-drive${n > 0 ? ' is-in' : ''}`} aria-hidden="true"><Floppy /><span class="dc-slot" /><span class={`dc-led${done ? '' : ' is-on'}`} /></div>
      <div class="dc-bar" role="progressbar" aria-valuemin={0} aria-valuemax={BLOCKS} aria-valuenow={n} aria-label="Reading the disk">
        {Array.from({ length: BLOCKS }, (_, i) => <i key={i} class={i < n ? 'on' : ''} />)}
      </div>
      <div class="dc-diskline" role="status">
        {cards ? <><p><b>index_cards</b> {cards.rows} rows</p><p>{cards.note}</p></> : <p>Reading</p>}
      </div>
      <div class="dc-row">
        <button type="button" ref={ok} class="dc-btn dc-btn-main" disabled={!done} onClick={closePanel}>OK</button>
        <button type="button" class="dc-btn" disabled={!done} onClick={() => hand('SELECT * FROM index_cards')}>Put the table in the question</button>
      </div>
    </div>
  );
}
