import { useEffect, useRef, useState } from 'preact/hooks';
import { hasSave, muted } from '../state';
import { TITLE } from '../story/endings';
import { sound } from '../audio/sound';
import { begin, books } from './flow';
import { still } from './geo';
import { Brass } from './Lamp';

/* The other side of the sheet: a page of the firm's order book, as it is in the database. */
const BACK = `8039 1998-01-02 glass chimneys 20
8049 1998-01-14 index cards 2
8064 1998-01-30 lamp feet 40
8087 1998-02-19 packing crates 24
8106 1998-03-09 solder 8
8116 1998-03-18 broom 1
8131 1998-03-31 glass globes 42
8139 1998-04-08 printer ribbon 3
8155 1998-04-27 packing straw 12
8174 1998-05-14 metal polish 12
8181 1998-05-20 ink 3
8189 1998-05-29 peppermint tea 1
8228 1998-07-06 dog biscuits 7`;

/** The whole game in one sheet of paper: hold it to the lamp and the other half shows. */
export function Title() {
  const [lit, setLit] = useState(false);
  const [sure, setSure] = useState(false);
  const [wants, setWants] = useState<null | 'new' | 'save'>(null);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    const t = setTimeout(() => setLit(true), still.value ? 0 : 1100);
    return () => clearTimeout(t);
  }, []);
  const go = (k: 'new' | 'save') => { sound.unlock(); setWants(k); };
  useEffect(() => { if (wants && books.value === 'open') begin(wants === 'save'); }, [wants, books.value]);
  const [db, truth] = TITLE.line.split(/(?<=\.)\s+/);
  const waiting = wants && books.value === 'opening';
  return (
    <main class={`title ${lit ? 'lit' : ''}`}>
      <div class="title-rain" aria-hidden="true" />
      <div class="title-sheet">
        <div class={`title-lamp lamp ${lit ? 'on' : 'off'}`} aria-hidden="true"><div class="title-glow" /><Brass /></div>
        <div class="sheet-paper" aria-hidden="true"><div class="title-lamp seen"><Brass /></div></div>
        <div class="sheet-back" aria-hidden="true"><p>{BACK}</p></div>
        <button type="button" class="sheet-lamp" aria-label="Lamp" aria-pressed={lit} onClick={() => { sound.unlock(); sound.play(lit ? 'lampOff' : 'lampOn'); setLit(!lit); }} />
        <div class="sheet-in">
          <h1>{TITLE.name}</h1>
          <p class="motto">{db}</p>
          <p class="motto true">{truth}</p>
          <div class="title-buttons">
            {hasSave.value ? (
              <>
                <button ref={first} type="button" class="btn main" onClick={() => go('save')}>{TITLE.resume}</button>
                <button type="button" class="btn quiet" onClick={() => (sure ? go('new') : setSure(true))}>{sure ? 'Yes, start again' : TITLE.restart}</button>
              </>
            ) : <button ref={first} type="button" class="btn main" onClick={() => go('new')}>{TITLE.start}</button>}
            <button type="button" class="btn quiet" aria-pressed={!muted.value} onClick={() => { muted.value = !muted.value; }}>{muted.value ? 'Sound off' : 'Sound on'}</button>
          </div>
          <p class="about" role="status">
            {books.value === 'stuck' ? 'The office computer did not start. Reload the page, or open it in a newer browser. Your case is safe.' : waiting ? 'The computer is warming up.' : TITLE.about}
          </p>
        </div>
      </div>
    </main>
  );
}
