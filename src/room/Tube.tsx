import { useEffect, useRef } from 'preact/hooks';
import type { Mail, Sender } from '../types';
import { FALSE_CERT } from '../story/endings';
import { capsule, flying, openCapsule, putMessageAway, reading, tab } from './flow';
import { geo, px } from './geo';
import { sound } from '../audio/sound';

export const FROM: Record<Sender, string> = { moll: 'Mrs Moll', benno: 'Benno', casimir: 'Casimir', machine: 'the computer', dolk: 'Miss Dolk' };

function Capsule({ from }: { from: Sender }) {
  return (
    <svg viewBox="0 0 150 54" aria-hidden="true" class={`capsule-svg ${from}`}>
      <defs>
        <linearGradient id="felt" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8a3a3c" /><stop offset=".4" stop-color="#6e2a2e" /><stop offset="1" stop-color="#3b1518" /></linearGradient>
        <linearGradient id="tubeglass" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75" /><stop offset=".2" stop-color="#fff" stop-opacity=".12" /><stop offset=".8" stop-color="#0a2a2a" stop-opacity=".12" /><stop offset="1" stop-color="#0a2a2a" stop-opacity=".5" /></linearGradient>
        <linearGradient id="ringb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f3d490" /><stop offset=".5" stop-color="#a9792c" /><stop offset="1" stop-color="#4e3510" /></linearGradient>
      </defs>
      <rect x="26" y="13" width="98" height="28" rx="6" class="rolled" /><path d="M30 20h90M30 27h90M30 34h90" class="rolled-lines" />
      <rect x="18" y="7" width="114" height="40" rx="5" fill="url(#tubeglass)" stroke="#e9fff8" stroke-opacity=".35" />
      <rect x="2" y="3" width="17" height="48" rx="7" fill="url(#felt)" /><rect x="131" y="3" width="17" height="48" rx="7" fill="url(#felt)" />
      <rect x="18" y="5" width="7" height="44" rx="2" fill="url(#ringb)" /><rect x="125" y="5" width="7" height="44" rx="2" fill="url(#ringb)" />
    </svg>
  );
}

export function Tube() {
  const g = geo.value;
  const c = capsule.value;
  const f = flying.value;
  const s = Math.min(g.phone ? 1 : 2, (g.tube.h - 4) / 158);
  return (
    <div class={`tube ${f ? `fly-${f}` : ''} ${c ? 'landed' : ''}`} style={px({ left: g.tube.x + g.tube.w / 2, top: 0, transform: `scale(${s})` })}>
      <svg class="pipe" viewBox="0 0 260 150" aria-hidden="true">
        <defs>
          <linearGradient id="pipe" x1="0" x2="1"><stop offset="0" stop-color="#3f2b0c" /><stop offset=".2" stop-color="#b98a37" /><stop offset=".34" stop-color="#ffe7a9" /><stop offset=".5" stop-color="#b88530" /><stop offset=".85" stop-color="#55390f" /><stop offset="1" stop-color="#8b6426" /></linearGradient>
          <linearGradient id="bell" x1="0" x2="1"><stop offset="0" stop-color="#4b3310" /><stop offset=".25" stop-color="#d9ac55" /><stop offset=".38" stop-color="#fff0c0" /><stop offset=".55" stop-color="#b17e2b" /><stop offset="1" stop-color="#402a0a" /></linearGradient>
        </defs>
        <path d="M94-10h72v52H94z" fill="url(#pipe)" />
        <rect x="86" y="10" width="88" height="11" rx="3" fill="url(#bell)" /><g fill="#5b3f13"><circle cx="93" cy="15.500" r="2" /><circle cx="167" cy="15.500" r="2" /></g>
        <path d="M94 40c0 16-9 24-24 32h120c-15-8-24-16-24-32z" fill="url(#bell)" />
        <ellipse cx="130" cy="72" rx="61" ry="9.500" fill="#d6a94f" /><ellipse cx="130" cy="72.500" rx="53" ry="6.800" fill="#120c04" />
      </svg>
      <div class="cradle" aria-hidden="true" />
      <div class="chute"><div class="chute-in">{(f || c) && <div key={f ?? 'in'} class="mover"><Capsule from={c?.mail.from ?? 'moll'} /></div>}</div></div>
      {c && (
        <button type="button" class="capsule-hit" onClick={openCapsule}>
          <span>Message from {FROM[c.mail.from]}</span>
        </button>
      )}
      <span class="sr" role="status">{c ? `A message from ${FROM[c.mail.from]} has arrived.` : ''}</span>
    </div>
  );
}

function CrossedOut({ hers }: { hers?: boolean }) {
  useEffect(() => { const t = setTimeout(() => sound.play('ruler'), 1100); return () => clearTimeout(t); }, []);
  if (hers) return <div class="crossed hers" aria-label="Crossed out: A. Moll"><p>A. Moll</p><i /><i /></div>;
  return (
    <div class="crossed" aria-label={`Crossed out: ${FALSE_CERT.cause}, ${FALSE_CERT.by}`}>
      <p>{FALSE_CERT.cause}</p><p>{FALSE_CERT.by}</p><i /><i />
    </div>
  );
}

function Letter({ m, fresh }: { m: Mail; fresh: boolean }) {
  return (
    <div class={`msg ${m.from}`} key={m.id}>
      {m.from === 'casimir' && <div class="rise" aria-hidden="true"><svg viewBox="0 0 120 40"><path d="M10 36L30 14l20 22zM42 36L62 5l20 31zM76 36l18-19 18 19z" /></svg><span>Fresh Halvet Consulting</span></div>}
      {m.from === 'moll' && <div class="memo" aria-hidden="true">Bureau of Dead Companies</div>}
      {m.text.map((t, i) => <p key={i}>{t}</p>)}
      {(m.id === 'reopened' || m.id === 'mollSigned') && <CrossedOut hers={m.id === 'mollSigned'} key={fresh ? 'f' : 'o'} />}
      <p class="sig">{m.from === 'moll' ? 'A. Moll' : m.from === 'benno' ? 'Benno' : m.from === 'casimir' ? 'Casimir' : ''}</p>
      {m.from === 'benno' && <svg class="radish" viewBox="0 0 60 70" aria-hidden="true"><path d="M30 26c14 0 19 9 16 19c-3 9-11 12-14 22c-2-10-12-13-16-22c-4-10 1-19 14-19z" /><path d="M30 26C28 14 20 8 12 8c0 10 8 16 18 18M30 26c0-12 6-20 16-22c2 12-6 19-16 22" /><path d="M20 36l4 1M22 44l5 1" /></svg>}
    </div>
  );
}

export function Message() {
  const r = reading.value;
  const g = geo.value;
  const close = useRef<HTMLButtonElement>(null);
  const m = r?.list[r.at];
  useEffect(() => { if (r) close.current?.focus({ preventScroll: true }); }, [!!r]);
  if (!r || !m) return null;
  const w = g.phone ? Math.min(g.vw - 16, 460) : Math.max(430, Math.min(g.form.w + 60, 480));
  const left = g.phone ? (g.vw - w) / 2 : g.vw - w - 10;
  const go = (d: number) => { sound.play('paper'); reading.value = { ...r, at: r.at + d }; };
  return (
    <div class="message" role="dialog" aria-label={`Message from ${FROM[m.from]}`} style={px({ left, top: g.deskY - 68, width: w, '--max': `${g.vh - g.deskY + (g.phone ? -40 : 48)}px` })}>
      <div class="message-clip">
        <div class={`message-slide ${r.fresh ? '' : 'plain'}`}>
          <Letter m={m} fresh={r.fresh} />
          <div class="message-bar">
            {r.list.length > 1 && <><button type="button" disabled={r.at === 0} onClick={() => go(-1)}>Earlier</button><button type="button" disabled={r.at === r.list.length - 1} onClick={() => go(1)}>Later</button></>}
            <button ref={close} type="button" class="main" onClick={() => { const got = r.fresh && m.papers?.length; putMessageAway(); if (got && g.phone) tab.value = 'papers'; }}>Put away</button>
          </div>
        </div>
      </div>
    </div>
  );
}
