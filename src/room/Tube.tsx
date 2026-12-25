import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Mail, Sender } from '../types';
import { FALSE_CERT } from '../story/endings';
import { Sunrise } from '../papers/art';
import { capsule, flying, nextPost, night, openCapsule, putMessageAway, reading, tab } from './flow';
import { geo, px } from './geo';
import { sound } from '../audio/sound';

export const FROM: Record<Sender, string> = { moll: 'Mrs Moll', benno: 'Benno', casimir: 'Casimir', machine: 'the computer', dolk: 'Miss Dolk' };

/** Drawn lying. It travels upright, so it fits the pipe, and tips over when it has landed on its end. */
function Capsule({ from }: { from: Sender }) {
  return (
    <svg viewBox="0 0 100 42" aria-hidden="true" class={`capsule-svg ${from}`}>
      <defs>
        <linearGradient id="felt" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#a04446" /><stop offset=".4" stop-color="#7a2f33" /><stop offset="1" stop-color="#3b1518" /></linearGradient>
        <linearGradient id="tubeglass" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".8" /><stop offset=".2" stop-color="#fff" stop-opacity=".12" /><stop offset=".8" stop-color="#0a2a2a" stop-opacity=".12" /><stop offset="1" stop-color="#0a2a2a" stop-opacity=".5" /></linearGradient>
        <linearGradient id="ringb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f3d490" /><stop offset=".5" stop-color="#a9792c" /><stop offset="1" stop-color="#4e3510" /></linearGradient>
      </defs>
      <rect x="18" y="10" width="64" height="22" rx="5" class="rolled" /><path d="M21 15.500h58M21 21h58M21 26.500h58" class="rolled-lines" />
      <rect x="13" y="5" width="74" height="32" rx="4" fill="url(#tubeglass)" stroke="#e9fff8" stroke-opacity=".35" />
      <rect x="1" y="1.500" width="13" height="39" rx="5.500" fill="url(#felt)" /><rect x="86" y="1.500" width="13" height="39" rx="5.500" fill="url(#felt)" />
      <rect x="13" y="3" width="5.500" height="36" rx="1.500" fill="url(#ringb)" /><rect x="81.500" y="3" width="5.500" height="36" rx="1.500" fill="url(#ringb)" />
    </svg>
  );
}

export function Tube() {
  const g = geo.value;
  const c = capsule.value;
  const f = flying.value;
  const s = Math.min(g.phone ? 1 : 2, (g.tube.h - 4) / 158);
  const last = useRef<Sender>('moll');
  if (c) last.current = c.mail.from;
  else if (f === 'in') last.current = nextPost.value?.mail.from ?? last.current;
  return (
    <div class={`tube ${f ? `fly-${f}` : ''} ${c ? 'landed' : ''} ${night.value ? 'waiting' : ''}`} style={px({ left: g.tube.x + g.tube.w / 2, top: 0, transform: `scale(${s})` })}>
      <svg class="pipe" viewBox="0 0 260 150" aria-hidden="true">
        <defs>
          <linearGradient id="pipe" x1="0" x2="1"><stop offset="0" stop-color="#3f2b0c" /><stop offset=".2" stop-color="#b98a37" /><stop offset=".34" stop-color="#ffe7a9" /><stop offset=".5" stop-color="#b88530" /><stop offset=".85" stop-color="#55390f" /><stop offset="1" stop-color="#8b6426" /></linearGradient>
          <linearGradient id="bell" x1="0" x2="1"><stop offset="0" stop-color="#4b3310" /><stop offset=".25" stop-color="#d9ac55" /><stop offset=".38" stop-color="#fff0c0" /><stop offset=".55" stop-color="#b17e2b" /><stop offset="1" stop-color="#402a0a" /></linearGradient>
        </defs>
        <path d="M94-10h72v28H94z" fill="url(#pipe)" />
        <rect x="87" y="-1" width="86" height="10" rx="3" fill="url(#bell)" /><g fill="#5b3f13"><circle cx="94" cy="4" r="1.900" /><circle cx="166" cy="4" r="1.900" /></g>
        <path d="M94 16c0 14-9 21-24 28h120c-15-7-24-14-24-28z" fill="url(#bell)" />
        <ellipse cx="130" cy="44" rx="61" ry="9.500" fill="#d6a94f" /><ellipse cx="130" cy="44.500" rx="53" ry="6.800" fill="#120c04" />
      </svg>
      <div class="cradle" aria-hidden="true" />
      <div class="chute"><div class="chute-in">{(f || c) && <div key={f ?? 'in'} class="mover"><Capsule from={last.current} /></div>}</div></div>
      {c && (
        <button type="button" class="capsule-hit" onClick={openCapsule}>
          <span>{c.hint ? 'Benno has answered' : `Message from ${FROM[c.mail.from]}`}</span>
        </button>
      )}
      <span class="sr" role="status">{c ? (c.hint ? 'Benno has answered.' : `A message from ${FROM[c.mail.from]} has arrived.`) : ''}</span>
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

function Letter({ m, fresh, children }: { m: Mail; fresh: boolean; children: preact.ComponentChildren }) {
  const g = geo.value;
  /* In a low window a long note goes on below its edge, and it has to say so. */
  const text = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const look = () => { const e = text.current; if (e) setMore(e.scrollHeight - e.clientHeight - e.scrollTop > 6); };
  useLayoutEffect(look, [m.id, g.vh, g.vw]);
  const light = { '--px': `${g.lamp.x - (g.vw - MSG_W - 10)}px`, '--py': `${g.lamp.y - g.deskY + 68}px` } as Record<string, string>;
  return (
    <div class={`msg ${m.from}`} key={m.id} style={light}>
      <div class={`msg-text ${more ? 'goes-on' : ''}`} ref={text} onScroll={look} tabIndex={more ? 0 : undefined}>
        {m.from === 'casimir' && <div class="rise" aria-hidden="true"><Sunrise size={72} /><span>Fresh Halvet Consulting</span></div>}
        {m.from === 'moll' && <div class="memo" aria-hidden="true">Bureau of Dead Companies</div>}
        {m.text.map((t, i) => <p key={i}>{t}</p>)}
        {(m.id === 'reopened' || m.id === 'mollSigned') && <CrossedOut hers={m.id === 'mollSigned'} key={fresh ? 'f' : 'o'} />}
      </div>
      <div class="msg-foot">
        <p class="sig">{m.from === 'moll' ? 'A. Moll' : m.from === 'benno' ? 'Benno' : m.from === 'casimir' ? 'Casimir' : ''}</p>
        {m.from === 'benno' && <svg class="radish" viewBox="0 0 60 70" aria-hidden="true"><path d="M30 26c14 0 19 9 16 19c-3 9-11 12-14 22c-2-10-12-13-16-22c-4-10 1-19 14-19z" /><path d="M30 26C28 14 20 8 12 8c0 10 8 16 18 18M30 26c0-12 6-20 16-22c2 12-6 19-16 22" /><path d="M20 36l4 1M22 44l5 1" /></svg>}
        {children}
      </div>
      <div class="msg-light" aria-hidden="true" />
    </div>
  );
}

const MSG_W = 400;
export function Message() {
  const r = reading.value;
  const g = geo.value;
  const close = useRef<HTMLButtonElement>(null);
  const m = r?.list[r.at];
  useEffect(() => { if (r) close.current?.focus({ preventScroll: true }); }, [!!r]);
  if (!r || !m) return null;
  const w = g.phone ? Math.min(g.vw - 16, 460) : MSG_W;
  const left = g.phone ? (g.vw - w) / 2 : g.vw - w - 10;
  const go = (d: number) => { sound.play('paper'); reading.value = { ...r, at: r.at + d }; };
  return (
    <div class="message" role="dialog" aria-label={`Message from ${FROM[m.from]}`} style={px({ left, top: g.deskY - 68, width: w, '--max': `${g.vh - g.deskY + (g.phone ? -12 : 48)}px` })}>
      <div class="message-clip">
        <div class={`message-slide ${r.fresh ? '' : 'plain'}`}>
          <Letter m={m} fresh={r.fresh}>
            <div class="message-bar">
              {r.list.length > 1 && <><button type="button" disabled={r.at === 0} onClick={() => go(-1)}>Earlier</button><button type="button" disabled={r.at === r.list.length - 1} onClick={() => go(1)}>Later</button></>}
              <button ref={close} type="button" class="main" onClick={() => { const got = r.fresh && m.papers?.length; putMessageAway(); if (got && g.phone) tab.value = 'papers'; }}>Put away</button>
            </div>
          </Letter>
        </div>
      </div>
    </div>
  );
}
