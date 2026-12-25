import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { act, benno, current, exhibits, hints, offer, papers, slotKey, verdict } from '../state';
import { BOXES } from '../story/boxes';
import { TRUE_CERT } from '../story/endings';
import type { Box, Slot } from '../types';
import { PAPER_META } from '../papers';
import { BureauSeal } from '../papers/certificate';
import { bennoBusy, certAside, certificate, herNote, oldMessages, openBox, overForm, readOld, ruledRoom, scene, tab, writeToBenno } from './flow';
import { openCards, openManual } from '../computer/Computer';
import { geo, px } from './geo';

const WANTS: Record<Slot['kind'], string> = {
  result: 'an answer from the computer', paper: 'a paper from the desk', card: 'a card from the card file',
};

/** What kind of thing belongs here: a sheet, a screen or a card. */
const ICON: Record<Slot['kind'], string> = {
  paper: 'M4 1.500h7l3.500 3.500v11.500h-10.500zM11 1.500v3.500h3.500M6.500 8.500h5.500M6.500 11.500h5.500',
  result: 'M1.500 3h15v10h-15zM6 16.500h6M9 13v3.500M4 6h5M4 8.500h8',
  card: 'M1.500 4h15v10.500h-15zM1.500 7.500h15M4 10.500h7',
};

function Filled({ b, last }: { b: Box; last: boolean }) {
  const [open, setOpen] = useState(false);
  const v = verdict.value;
  const mine = last && v?.ok && v.box === b.id ? v : null;
  /* In a low window there is not always room for both. What she says now comes first. */
  const short = geo.value.form.h < 640;
  const moll = mine && <p class="moll" key={mine.at}>{mine.say}</p>;
  if (!last && !open) return (
    <li><button type="button" class="one-line" aria-expanded="false" title={b.question} onClick={() => setOpen(true)}><span class="n">{b.number}</span><span class="finding">{b.finding}</span><span class="initials" aria-hidden="true">A.M.</span></button></li>
  );
  const body = <>
    <span class="n">{b.number}</span>
    <div>{mine && <span class="stamped" key={mine.at}><BureauSeal size={short ? 66 : 76} initials fresh /></span>}<p class="q">{b.question}</p>{short && moll}<p class="finding">{b.finding}</p>{!short && moll}</div>
    {!mine && <span class="initials" aria-hidden="true">A.M.</span>}
  </>;
  return <li class={mine ? 'fresh' : ''}>{last ? <div class="whole">{body}</div> : <button type="button" class="whole" aria-expanded="true" onClick={() => setOpen(false)}>{body}</button>}</li>;
}

function SlotLine({ b, s }: { b: Box; s: Slot }) {
  const e = exhibits.value[slotKey(b.id, s.id)];
  return (
    <div class={`slot ${e ? 'has' : ''}`}>
      <svg viewBox="0 0 18 18" aria-hidden="true"><path d={ICON[s.kind]} /></svg>
      <div><span class="slot-name">{s.label}</span>
        <span class="slot-what">{e ? (e.kind === 'paper' && e.paper ? PAPER_META[e.paper].title : e.kind === 'card' ? e.code : 'Attached from the computer') : WANTS[s.kind]}</span></div>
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
    /* The list begins at a line, never in the middle of one, and the last box is whole. */
    el.style.maxHeight = '';
    const over = el.scrollHeight - el.clientHeight, rows = [...el.children] as HTMLElement[], base = rows[0]?.offsetTop ?? 0;
    const first = over > 1 ? rows.find((r) => r.offsetTop - base >= over) : undefined;
    const moll = fresh?.querySelector<HTMLElement>('.moll');
    if (first) el.style.maxHeight = `${el.scrollHeight - (first.offsetTop - base)}px`;
    /* No room for all of it: it ends after what she says, not in the middle of a line. */
    else if (over > 1 && fresh && moll && geo.peek().form.h < 640) el.style.maxHeight = `${Math.ceil(moll.getBoundingClientRect().bottom - fresh.getBoundingClientRect().top) + 12}px`;
    el.scrollTop = fresh && !first ? fresh.offsetTop - base : el.scrollHeight;
    /* What she says is often the best line of the box, so it is never left below the edge. */
    const said = fresh?.querySelector('.moll')?.getBoundingClientRect(), seen = el.getBoundingClientRect();
    if (said && said.bottom > seen.bottom - 14) el.scrollTop += said.bottom - seen.bottom + 14;
  }, [n, v?.at, b?.id, g.form.h]);
  /* The commendation falls on these empty lines, if there are enough of them. */
  const ruled = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ruled.current!, o = new ResizeObserver(() => { ruledRoom.value = el.offsetHeight; });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const mail = oldMessages.value.length;
  const slip = v && v.box === b?.id ? v : null;
  const card = !!b?.slots.some((s) => s.kind === 'card');
  const signed = act.value === 'epilogue' && papers.value.includes('parcel');
  return (
    <section class={`clipboard ${overForm.value ? 'takes' : ''}`} aria-label="Form 9" style={px({ left: g.form.x, top: g.form.y, width: g.form.w, height: g.form.h })}>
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
        <div class="ruled" ref={ruled} aria-hidden="true" />
        <footer>
          <button type="button" class="btn" onClick={writeToBenno} disabled={!b || bennoBusy.value}>
            {bennoBusy.value ? 'Benno is writing' : b && benno.value && (hints.value[benno.value.key] ?? 0) > 0 ? 'Ask Benno again' : 'Ask Benno'}
          </button>
          <button type="button" class="btn quiet" onClick={readOld} disabled={!mail}>Old messages</button>
        </footer>
      </div>
    </section>
  );
}
