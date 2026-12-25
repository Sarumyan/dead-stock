// What the whole game leads to: the certificate, the Bureau's seal, and the slip that adds up the evening.
// Pictures only. The room decides what is signed, when, and what the buttons do.
import type { Ref } from 'preact';
import { useId, useState } from 'preact/hooks';
import './papers.css';
import './certificate.css';
import { TRUE_CERT } from '../story/endings';
import { LampMark } from './art';
import { RoundStamp } from './sheet';

export interface BureauSealProps {
  size: number;
  /** "A.M." written across it by hand. */
  initials?: boolean;
  /** Still wet: darker ink. */
  fresh?: boolean;
  tilt?: number;
}

/** The one seal of the Bureau: worn, violet, with the lamp. */
export function BureauSeal({ size, initials, fresh, tilt = -12 }: BureauSealProps) {
  const small = size < 44, box = { width: `${size}px`, height: `${size}px`, '--bs': `${size}px` };
  return (
    <span class={`pp-set bs ${fresh ? 'is-fresh' : ''} ${small ? 'is-small' : size < 100 ? 'is-mid' : ''} ${initials ? 'has-am' : ''}`} style={box} aria-hidden="true">
      {small ? (
        <svg class="pp-stamp" width={size} height={size} viewBox="0 0 132 132" style={{ rotate: `${tilt}deg` }}>
          <circle cx="66" cy="66" r="59" fill="none" stroke="currentColor" stroke-width="8" />
          <circle cx="66" cy="66" r="44" fill="none" stroke="currentColor" stroke-width="3.500" />
          <g transform="translate(33 32)"><LampMark size={66} /></g>
        </svg>
      ) : (
        <RoundStamp ring="BUREAU OF DEAD COMPANIES" size={size} turn={tilt}><g transform="translate(42 40)"><LampMark size={48} /></g></RoundStamp>
      )}
      {initials && <b class="bs-am">A.M.</b>}
    </span>
  );
}

/** The clerk's name, which nobody can read, or Mrs Moll's, which everybody can. */
function Signature({ by, drawn }: { by: 'clerk' | 'moll'; drawn: number }) {
  const at = Math.max(0, Math.min(1, drawn));
  if (by === 'moll') return <span class="ct-moll" role="img" aria-label={at ? 'Signed: A. Moll' : undefined} style={{ clipPath: `inset(-30% ${((1 - at) * 104 - 4).toFixed(1)}% -30% -4%)` }}>A. Moll</span>;
  // The name first, then the line under it.
  const name = Math.min(1, at / 0.84), line = Math.max(0, (at - 0.84) / 0.16);
  const pen = (part: number) => ({ strokeDasharray: '1 2', strokeDashoffset: `${1 - part}`, visibility: part ? 'visible' : 'hidden' } as const);
  return (
    <svg class="ct-clerk" viewBox="0 0 300 80" role="img" aria-label={at ? 'Signed by the clerk' : undefined}>
      <path pathLength={1} style={pen(name)} d="M14 58C30 20 44 8 50 16c7 10-20 46-12 50c9 4 22-34 32-32c7 2-8 24 2 25c10 0 14-24 22-23c6 1-5 20 4 21c12 1 18-40 30-44c8-2-14 44-4 46c9 1 14-22 22-21c7 1-3 19 6 20c14 1 20-20 30-19c8 1 0 17 10 17c22 0 50-14 92-20" />
      <path pathLength={1} style={pen(line)} d="M20 72c70-12 150-14 236-8" />
    </svg>
  );
}

/** Fine printed waves, as on anything that must not be copied. */
const wave = (phase: number, amp: number) => {
  let d = '';
  for (let x = 0; x <= 640; x += 4) d += `${x ? 'L' : 'M'}${x} ${(9 + amp * Math.sin(x / 11 + phase)).toFixed(1)}`;
  return d;
};
const WAVES = [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.9, 5.6].map((p, i) => wave(p, i % 2 ? 6.6 : 4.4));
const Waves = () => <svg class="ct-waves" viewBox="0 0 640 18" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{WAVES.map((d) => <path d={d} />)}</svg>;

export interface CertOption { id: string; text: string }
export type CertEntry =
  | { kind: 'filled'; cause: string; by: string; remaining?: string }
  | {
    kind: 'choose'; causes: CertOption[]; people: CertOption[]; cause: string; person: string;
    onCause: (id: string) => void; onPerson: (id: string) => void; disabled?: boolean;
  };
export interface CertificateProps {
  entry: CertEntry;
  signature?: 'none' | 'clerk' | 'moll';
  /** 0 to 1: how much of the signature is on the paper. */
  signed?: number;
  stamp?: 'none' | 'fresh' | 'dry';
  stampRef?: Ref<HTMLSpanElement>;
}

// Three rings by the same impatient pen.
const RINGS = [
  'M30 7C62 1 96 4 98 19C99 35 60 39 34 37C10 36 1 29 2 19C4 8 34 2 66 4',
  'M70 4C40 0 3 5 2 20C2 34 34 39 62 37C90 35 99 28 98 18C96 7 66 3 38 5',
  'M22 9C48 0 97 3 98 20C98 35 64 38 38 37C12 37 1 30 2 20C3 10 28 5 52 3',
];

function Choice({ legend, name, options, value, onPick, disabled, first }: {
  legend: string; name: string; options: CertOption[]; value: string; onPick: (id: string) => void; disabled?: boolean; first?: boolean;
}) {
  return (
    <fieldset class="ct-choice" disabled={disabled}>
      <legend>{legend}</legend>
      {options.map((o, i) => (
        <label key={o.id} class={value === o.id ? 'on' : ''}>
          <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onPick(o.id)} {...(first && i === 0 ? { 'data-first': true } : {})} />
          <span>{o.text}{value === o.id && <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path pathLength={1} d={RINGS[i % RINGS.length]} /></svg>}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function CertificateSheet({ entry, signature = 'none', signed = 1, stamp = 'none', stampRef }: CertificateProps) {
  const [title, small] = TRUE_CERT.heading.split(/ (?=\()/);
  return (
    <div class={`pp pp-certificate is-${entry.kind}`}>
      <div class="ct-sheet">
        <div class="ct-ground" aria-hidden="true"><span class="ct-pale"><BureauSeal size={390} tilt={-14} /></span><i class="pp-fold is-h" /></div>
        <div class="ct-in">
          <header>
            <p class="ct-form"><span>Bureau of Dead Companies</span> <b>Form 9</b></p>
            <h2>{title} <small>{small}</small></h2>
            <Waves />
            <p class="ct-company">{TRUE_CERT.company}</p>
          </header>
          {entry.kind === 'filled' ? (
            <dl class={entry.remaining ? 'has-more' : ''}>
              <div><dt>Cause of death</dt><dd>{entry.cause}</dd></div>
              <div class="ct-who"><dt>By whom</dt><dd>{entry.by}</dd></div>
              {entry.remaining && <div><dt>Property remaining</dt><dd>{entry.remaining}</dd></div>}
            </dl>
          ) : (
            <div class="ct-choices">
              <Choice legend="Cause of death" name="cause" options={entry.causes} value={entry.cause} onPick={entry.onCause} disabled={entry.disabled} first />
              <Choice legend="By whom" name="person" options={entry.people} value={entry.person} onPick={entry.onPerson} disabled={entry.disabled} />
            </div>
          )}
          <footer>
            <div class="ct-line">{signature !== 'none' && <Signature by={signature} drawn={signed} />}</div>
            <p>Clerk, third class</p>
            {stamp !== 'none' && <span class="ct-stamp" ref={stampRef}><BureauSeal size={148} fresh={stamp === 'fresh'} tilt={-17} /></span>}
          </footer>
        </div>
      </div>
    </div>
  );
}

export interface TallyProps {
  rows: { label: string; value: string }[];
  commendations: { id: string; title: string; text: string }[];
  closing: string;
}

/** The smaller slip. Up to six commendations are written out; more become a page of stamps. */
export function TallySlip({ rows, commendations: list, closing }: TallyProps) {
  const [open, setOpen] = useState(0), id = useId(), many = list.length > 6;
  const mark = (title: string, i: number) => <b class="ts-mark" style={{ rotate: `${[-1.6, 1.1, -0.6, 1.7, -1.2, 0.5, 1.3][i % 7]}deg`, maskPosition: `${(i * 67) % 180}px ${(i * 41) % 180}px` }}>{title}</b>;
  return (
    <div class="pp pp-tally">
      <div class="ts-sheet">
        <div class="ct-ground" aria-hidden="true" />
        <div class="ct-in">
          <dl>{rows.map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}</dl>
          <section aria-labelledby={id}>
            <h3 id={id}>Commendations</h3>
            {many ? (
              <>
                <ul class="ts-many">{list.map((c, i) => (
                  <li key={c.id}><button type="button" aria-pressed={i === open} onClick={() => setOpen(i)} onFocus={() => setOpen(i)} onPointerEnter={() => setOpen(i)}>{mark(c.title, i)}<span class="pp-sr">. {c.text}</span></button></li>
                ))}</ul>
                <p class="ts-text" aria-hidden="true">{list[Math.min(open, list.length - 1)]!.text}</p>
              </>
            ) : list.length > 0 && <ul class="ts-few">{list.map((c, i) => <li key={c.id}>{mark(c.title, i)}<p>{c.text}</p></li>)}</ul>}
            <p class="ts-closing">{closing}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
