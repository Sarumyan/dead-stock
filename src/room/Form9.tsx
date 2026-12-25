import { useEffect, useRef } from 'preact/hooks';
import { act, current, exhibits, hints, offer, papers, slotKey, verdict } from '../state';
import { BOXES } from '../story/boxes';
import { TRUE_CERT } from '../story/endings';
import type { Box, Slot } from '../types';
import { PAPER_META } from '../papers';
import { bennoBusy, certAside, certificate, herNote, oldMessages, openBox, readOld, scene, tab, writeToBenno } from './flow';
import { openCards, openManual } from '../computer/Computer';
import { geo, px } from './geo';

const WANTS: Record<Slot['kind'], string> = {
  result: 'an answer from the computer', paper: 'a paper from the desk', card: 'a card from the card file',
};

export function Seal({ small }: { small?: boolean }) {
  return (
    <svg class={`bureau-seal ${small ? 'mini' : ''}`} viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" stroke-width="4" />
      <circle cx="60" cy="60" r="38" fill="none" stroke="currentColor" stroke-width="1.800" />
      <defs><path id="ring" d="M60 60m-43.500 0a43.500 43.500 0 1 1 87 0a43.500 43.500 0 1 1-87 0" /></defs>
      <text font-size="13" fill="currentColor"><textPath href="#ring" textLength="268">Bureau of Dead Companies ✻ Form 9 ✻ </textPath></text>
      <text x="60" y="70" text-anchor="middle" font-size="27" font-weight="700" fill="currentColor">A.M.</text>
    </svg>
  );
}

function Filled({ b, last }: { b: Box; last: boolean }) {
  const v = verdict.value;
  const mine = last && v?.ok && v.box === b.id ? v : null;
  /* In a low window there is not always room for both. What she says now comes first. */
  const short = geo.value.form.h < 640;
  const moll = mine && <p class="moll" key={mine.at}>{mine.say}</p>;
  return (
    <li class={mine ? 'fresh' : ''}>
      <span class="n">{b.number}</span>
      <div>{mine && <span class="stamped" key={mine.at}><Seal /></span>}<p class="q">{b.question}</p>{short && moll}<p class="finding">{b.finding}</p>{!short && moll}</div>
      {!mine && <span class="initials" aria-hidden="true">A.M.</span>}
    </li>
  );
}

function SlotLine({ b, s }: { b: Box; s: Slot }) {
  const e = exhibits.value[slotKey(b.id, s.id)];
  return (
    <div class={`slot ${e ? 'has' : ''}`}>
      <span class="slot-name">{s.label}</span>
      <span class="slot-what">{e ? (e.kind === 'paper' && e.paper ? PAPER_META[e.paper].title : e.kind === 'card' ? e.code : 'Attached from the computer') : WANTS[s.kind]}</span>
    </div>
  );
}

export function Form9() {
  const g = geo.value;
  const b = openBox.value;
  const v = verdict.value;
  const list = useRef<HTMLOListElement>(null);
  const n = current.value;
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const fresh = el.querySelector<HTMLElement>('.fresh');
    el.scrollTop = fresh ? fresh.offsetTop - el.offsetTop : el.scrollHeight;
    /* What she says is often the best line of the box, so it is never left below the edge. */
    const said = fresh?.querySelector('.moll')?.getBoundingClientRect(), seen = el.getBoundingClientRect();
    if (said && said.bottom > seen.bottom - 14) el.scrollTop += said.bottom - seen.bottom + 14;
  }, [n, v?.at, g.form.h]);
  const mail = oldMessages.value.length;
  const slip = v && v.box === b?.id ? v : null;
  const card = !!b?.slots.some((s) => s.kind === 'card');
  const signed = act.value === 'epilogue' && papers.value.includes('parcel');
  return (
    <section class="clipboard" aria-label="Form 9" style={px({ left: g.form.x, top: g.form.y, width: g.form.w, height: g.form.h })}>
      <div class="board-shadow" /><div class="board" /><div class="clip" aria-hidden="true"><i /></div>
      <div class="f9">
        <header><h2>Form 9</h2><p>{TRUE_CERT.company}</p></header>
        <ol class="done" ref={list} tabIndex={n > 2 ? 0 : -1} aria-label="Filled boxes">
          {BOXES.slice(0, n).map((x, i) => <Filled key={x.id} b={x} last={i === n - 1} />)}
        </ol>
        {b ? (
          <div class="now" key={b.id}>
            <h3><span class="n">{b.number}</span>{b.question}</h3>
            <p class="note">{b.note}{' '}
              <button type="button" class="look-up" onClick={() => { tab.value = 'computer'; if (card) openCards(); else openManual(b.manual); }}>{card ? 'Open the card file' : 'Open the manual at this page'}</button>
            </p>
            {b.slots.map((s) => <SlotLine key={s.id} b={b} s={s} />)}
          </div>
        ) : (
          <div class="now end">
            {signed ? <button type="button" class="btn" onClick={() => { scene.value = 'last'; }}>See the certificate</button>
              : offer.value === 'true' && (certAside.value || certificate.value) ? <button type="button" class="btn" onClick={() => { certAside.value = false; }}>Pick up the certificate</button>
                : <p class="note">{herNote.value ? 'Mrs Moll has written.' : 'Every box is filled.'}</p>}
          </div>
        )}
        <div class="reply" role="status" aria-live="polite">
          {slip && <div class={`slip ${slip.ok ? 'good' : ''}`} key={slip.at}><p>{slip.say}</p></div>}
          {v?.ok && !slip && <span class="sr">{v.say}</span>}
        </div>
        <div class="ruled" aria-hidden="true" />
        <footer>
          <button type="button" class="btn" onClick={writeToBenno} disabled={!b || bennoBusy.value}>
            {bennoBusy.value ? 'Benno is writing' : b && (hints.value[b.id] ?? 0) > 0 ? 'Ask Benno again' : 'Ask Benno'}
          </button>
          <button type="button" class="btn quiet" onClick={readOld} disabled={!mail}>Old messages</button>
        </footer>
      </div>
    </section>
  );
}
