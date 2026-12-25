import { useEffect, useRef, useState } from 'preact/hooks';
import { hasSave, muted } from '../state';
import { TITLE } from '../story/endings';
import { sound } from '../audio/sound';
import { begin, books } from './flow';
import { still } from './geo';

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
        <div class="sheet-paper" aria-hidden="true" />
        <div class="sheet-back" aria-hidden="true"><p>{BACK}</p></div>
        <button type="button" class="sheet-lamp" aria-label="Lamp" aria-pressed={lit} onClick={() => { sound.unlock(); sound.play(lit ? 'lampOff' : 'lampOn'); setLit(!lit); }}><i /></button>
        <div class="sheet-in">
          <h1>{TITLE.name}</h1>
          <p class="recorded">{db}</p>
          <p class="true">{truth}</p>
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
const BACK = Array.from({ length: 13 }, (_, i) => ['7702 1998-01-14 brass sheet 40', '7731 1998-02-19 lamp cord 200', '7788 1998-03-02 glass globes 60', '7902 1998-05-06 peppermint tea 1', '8020 1998-07-20 dog biscuits 6'][(i * 3) % 5]).join('\n');
