import { useEffect, useRef, useState } from 'preact/hooks';
import { doubted, hints, offer, papers, queries, rewards, seconds, signTrue, signedWrong, start, verdict } from '../state';
import { EPILOGUE, FALSE_CERT, falseCredits, TITLE, TRUE_CERT } from '../story/endings';
import { REWARDS } from '../story/rewards';
import { sound } from '../audio/sound';
import { BureauSeal, CertificateSheet, TallySlip } from '../papers/certificate';
import { asked, begin, certAside, certificate, given, goodNight, lightAgain, linesDone, night, notYet, parcelHere, parting, scene, thump, unpack, unpacking } from './flow';
import { geo, still, px } from './geo';

type Kids = preact.ComponentChildren;
/** A sheet in the lamplight, what Mrs Moll says about it, and the same dark bar as under every other paper. */
function Shade({ children, label, say, slip, buttons }: { children: Kids; label: string; say?: Kids; slip?: Kids; buttons: Kids }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, []);
  const trap = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const all = [...(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)') ?? [])];
    if (!all.length) return;
    const first = all[0], last = all[all.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  return (
    <div class={`over ${parting.value ? 'parting' : ''} ${night.value ? 'night' : ''}`} onKeyDown={trap}>
      <div ref={ref} class={`cert ${slip ? 'with-slip' : ''}`} role="dialog" aria-modal="true" aria-label={label}>
        <div class="cert-papers"><div class="cert-sheet">{children}</div>{slip && <div class="cert-slip">{slip}</div>}</div>
        <div class="cert-say" role="status">{say}</div>
        <div class="cert-buttons">{buttons}</div>
      </div>
    </div>
  );
}

/** How much of the name is on the paper, while the pen is moving. */
function usePen(go: boolean) {
  const [drawn, setDrawn] = useState(0);
  useEffect(() => {
    if (!go) return;
    if (still.value) { setDrawn(1); return; }
    const from = performance.now() + 150;
    let f = requestAnimationFrame(function step(now: number) {
      const t = Math.max(0, Math.min(1, (now - from) / 1350));
      setDrawn(t);
      if (t < 1) f = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(f);
  }, [go]);
  return drawn;
}
/** The seal comes down from above and is pressed. */
const press = (el: HTMLElement | null) => {
  if (el && !still.value) el.animate([{ transform: 'scale(2.1) rotate(9deg)', opacity: 0 }, { transform: 'scale(.95)', opacity: 1, offset: 0.55 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.3,0,.2,1)' });
};

function FalseCert() {
  const [step, setStep] = useState<'open' | 'told' | 'pen' | 'stamp'>('open');
  const [by, setBy] = useState<'clerk' | 'moll'>('clerk');
  const timers = useRef<number[]>([]);
  const at = (ms: number, f: () => void) => { timers.current.push(window.setTimeout(f, ms)); };
  const sign = (who: 'clerk' | 'moll') => {
    if (step !== 'open' || offer.value !== 'false') return;
    setBy(who);
    /* She says what she thinks of feelings before she takes the pen. */
    const wait = who === 'moll' ? 5200 : 0;
    if (wait) { setStep('told'); sound.play('paper'); }
    at(wait, () => { setStep('pen'); sound.play('pen'); });
    at(wait + 1700, () => { setStep('stamp'); sound.play('stampYes'); });
    at(wait + 3500, () => goodNight(who));
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  /* The first of the two answers takes the place of the button that was pressed. */
  const answer = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (asked.value) answer.current?.focus({ preventScroll: true }); }, [asked.value]);
  const say = by === 'moll' ? FALSE_CERT.mollSigns : asked.value ? FALSE_CERT.whyWait : '';
  const inked = step === 'pen' || step === 'stamp', drawn = usePen(inked), shut = step !== 'open';
  return (
    <Shade label={TRUE_CERT.heading} say={say && <div class="slip" key={by}><p>{say}</p></div>} buttons={asked.value ? (
      <>
        <button ref={answer} type="button" class="main" disabled={shut} onClick={() => sign('clerk')}>{FALSE_CERT.giveIn}</button>
        <button type="button" disabled={shut} onClick={() => sign('moll')}>{FALSE_CERT.feeling}</button>
      </>
    ) : (
      <>
        <button type="button" data-first class="main" disabled={shut} onClick={() => sign('clerk')}>{FALSE_CERT.button}</button>
        <button type="button" class="quiet" disabled={shut} onClick={notYet}>{FALSE_CERT.wait}</button>
      </>
    )}>
      <CertificateSheet entry={{ kind: 'filled', cause: FALSE_CERT.cause, by: FALSE_CERT.by }} signature={inked ? by : 'none'} signed={drawn} stamp={step === 'stamp' ? 'fresh' : 'none'} stampRef={press} />
    </Shade>
  );
}

function TrueCert() {
  const [cause, setCause] = useState('');
  const [person, setPerson] = useState('');
  const [step, setStep] = useState<'open' | 'pen' | 'stamp'>('open');
  const [say, setSay] = useState<{ ok: boolean; text: string; n: number } | null>(null);
  const sign = () => {
    if (step !== 'open') return;
    const v = signTrue(cause, person);
    if (!v.ok) { setSay({ ok: false, text: v.say, n: Date.now() }); sound.play('stampNo'); return; }
    setSay(null);
    setStep('pen');
    sound.play('pen');
    window.setTimeout(() => { setStep('stamp'); sound.play('stampYes'); setSay({ ok: true, text: v.say, n: Date.now() }); }, 1800);
    window.setTimeout(() => { certificate.value = null; }, 6200);
  };
  const inked = step !== 'open', drawn = usePen(inked);
  /* On a phone the line for the name is below the window. The pen brings it into sight. */
  useEffect(() => { if (inked) document.querySelector('.over')?.scrollTo({ top: 1e5, behavior: still.value ? 'auto' : 'smooth' }); }, [step]);
  const pick = (set: (s: string) => void) => (id: string) => { set(id); sound.play('key'); };
  return (
    <Shade label={TRUE_CERT.heading} say={say && <div class={`slip ${say.ok ? 'good' : ''}`} key={say.n}><p>{say.text}</p></div>} buttons={<>
      <button type="button" class="main" disabled={inked} onClick={sign}>{FALSE_CERT.button}</button>
      <button type="button" class="quiet" disabled={inked} onClick={() => { certAside.value = true; certificate.value = null; }}>Back to the desk</button>
    </>}>
      <CertificateSheet entry={{ kind: 'choose', causes: TRUE_CERT.causes, people: TRUE_CERT.people, cause, person, onCause: pick(setCause), onPerson: pick(setPerson), disabled: inked }}
        signature={inked ? 'clerk' : 'none'} signed={drawn} stamp={step === 'stamp' ? 'fresh' : 'none'} stampRef={press} />
    </Shade>
  );
}
export const Certificate = () => (certificate.value === 'false' ? <FalseCert /> : certificate.value === 'true' ? <TrueCert /> : null);

/* ---------- the first ending ---------- */
export function Credits() {
  const roll = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState(0);
  const [hit, setHit] = useState(false);
  const list = falseCredits(doubted.value);
  const last = list[list.length - 1][1];
  /* Without movement the credits are still pages, and the last line has a page to itself. */
  const pages = [list.slice(0, 6), list.slice(6, -1)];
  const [page, setPage] = useState(0);
  const line = ([who, name]: [string, string], i: number) => (!who ? <h1 key={i}>{name}</h1> : <p key={i}><span>{who}</span><b>{name}</b></p>);
  const thanks = <p class="thanks" aria-live="polite">{last.slice(0, typed)}<span class="unseen" aria-hidden="true">{last.slice(typed)}</span></p>;
  useEffect(() => {
    let dead = false;
    const wait = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });
    (async () => {
      await wait(1900);
      if (dead) return;
      sound.radio(true);
      if (still.value) {
        for (let i = 1; i <= pages.length && !dead; i++) { setPage(i); await wait(6500); }
        if (dead) return;
        setPage(pages.length + 1);
      } else {
        const el = roll.current!;
        const H = el.scrollHeight, vh = window.innerHeight;
        const from = vh + 10, to = vh / 2 - H + 20;
        const a = el.animate([{ transform: `translateY(${from}px)`, opacity: 1 }, { transform: `translateY(${to}px)`, opacity: 1 }], { duration: ((from - to) / 62) * 1000, easing: 'linear', fill: 'forwards' });
        await a.finished;
      }
      if (dead) return;
      await wait(1300);
      for (let i = 1; i <= last.length && !dead; i++) { setTyped(i); await wait(i === 9 || i === 13 ? 260 : 120); }
      if (dead) return;
      thump();
      setHit(true);
      await new Promise((r) => setTimeout(r, 2300));
      if (!dead) lightAgain();
    })();
    return () => { dead = true; };
  }, []);
  return (
    <div class={`dark-room credits ${hit ? 'hit' : ''}`} role="region" aria-label="Credits">
      {still.value ? <div class="still-page">{page > pages.length ? thanks : page > 0 && pages[page - 1].map(line)}</div>
        : <div class="roll" ref={roll}>{list.slice(0, -1).map(line)}{thanks}</div>}
    </div>
  );
}

/* ---------- the second one ---------- */
export function Lines() {
  const [n, setN] = useState(0);
  const [bye, setBye] = useState(false);
  const next = () => setN((k) => Math.min(k + 1, EPILOGUE.length + 1));
  useEffect(() => { const t = setTimeout(next, n === 0 ? 1200 : 6200); return () => clearTimeout(t); }, [n]);
  useEffect(() => {
    if (n <= EPILOGUE.length) return;
    setBye(true);
    const t = setTimeout(linesDone, 1200);
    return () => clearTimeout(t);
  }, [n]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); next(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  return (
    <div class={`dark-room lines ${bye ? 'bye' : ''}`} onClick={next} role="region" aria-label="What happened afterwards">
      <div class="lines-in" aria-live="polite">{EPILOGUE.map((t, i) => <p key={i} class={i < n ? (i === n - 1 ? 'now' : 'was') : ''} aria-hidden={i >= n}>{t}</p>)}</div>
    </div>
  );
}

/** The brown paper stays on the desk after the parcel has been opened, under everything else. */
export function Wrapping() {
  const g = geo.value;
  if (!papers.value.includes('parcel') || night.value) return null;
  const w = Math.min(400, g.pile.w - 4);
  return (
    <svg class="wrapping" style={px({ left: g.pile.x + g.pile.w / 2 - w / 2, top: g.pile.y + g.pile.h * 0.42 - w * 0.4, width: w, height: w * 0.86 })} viewBox="0 0 400 344" aria-hidden="true">
      <path d="M14 26L118 8L196 20L302 4L388 30L380 128L396 214L374 330L262 318L170 338L22 322L30 214L6 120Z" fill="#a87c48" />
      <path d="M14 26L118 8L112 108L6 120Z" fill="#c1945c" /><path d="M302 4L388 30L380 128L290 112Z" fill="#8f6739" /><path d="M22 322L30 214L116 228L170 338Z" fill="#94693a" /><path d="M374 330L262 318L286 226L396 214Z" fill="#b98c54" />
      <path d="M112 108L290 112L286 226L116 228Z" fill="#b58650" /><path d="M118 8L112 108L116 228L170 338M302 4L290 112L286 226L262 318M6 120L112 108L290 112L380 128M30 214L116 228L286 226L396 214" fill="none" stroke="#6f4c24" stroke-opacity=".5" stroke-width="1.600" />
      <path d="M52 262c40-34 70 8 112-10s40-52 92-40s58 40 100 14" fill="none" stroke="#5b4526" stroke-opacity=".45" stroke-width="5" stroke-linecap="round" transform="translate(3 4)" /><path d="M52 262c40-34 70 8 112-10s40-52 92-40s58 40 100 14" fill="none" stroke="#efe3c8" stroke-width="4" stroke-linecap="round" />
    </svg>
  );
}

export function ParcelBox() {
  const g = geo.value;
  const ref = useRef<HTMLButtonElement>(null);
  const here = parcelHere.value || unpacking.value;
  /* A moment later, so that the key which turned the last line does not also open the parcel. */
  useEffect(() => { const t = here ? setTimeout(() => ref.current?.focus({ preventScroll: true }), 1100) : 0; return () => clearTimeout(t); }, [here]);
  if (!here || (unpacking.value && papers.value.includes('parcel'))) return null;
  const w = Math.min(330, g.pile.w - 10);
  return (
    <button ref={ref} type="button" class={`parcel ${unpacking.value ? 'opening' : ''}`} style={px({ left: g.pile.x + g.pile.w / 2 - w / 2, top: g.pile.y + g.pile.h * 0.42 - w * 0.36, width: w, height: w * 0.74 })} onClick={unpack}>
      <svg viewBox="0 0 330 244" aria-hidden="true">
        <defs><linearGradient id="kraft" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#c79a63" /><stop offset=".5" stop-color="#b3854e" /><stop offset="1" stop-color="#8c6336" /></linearGradient></defs>
        <path d="M6 10l318-6 2 232-322 4z" fill="url(#kraft)" />
        <path d="M6 10l70 44M324 4l-74 48M4 240l70-46M326 236l-74-42" stroke="#7a5429" stroke-opacity=".55" stroke-width="1.500" fill="none" />
        <path d="M76 54l174-2 2 142-178 0z" fill="#fff" fill-opacity=".05" />
        <path d="M112 6l2 234M5 92l320-2" stroke="#efe3c8" stroke-width="4" /><path d="M112 6l2 234M5 92l320-2" stroke="#8c7a58" stroke-width="1" stroke-dasharray="3 3" />
        <path d="M113 91c-20-30-44-22-40-8c4 12 26 12 40 8c16-28 46-24 42-9c-3 12-26 12-42 9l-20 32M113 91l24 30" fill="none" stroke="#efe3c8" stroke-width="4" stroke-linecap="round" />
        <path d="M150 122l140-4 3 84-141 3z" fill="#f7efdb" />
        <path d="M166 150h90M166 166h108M166 182h70" stroke="#27406f" stroke-width="2" stroke-linecap="round" />
        <g fill="none" stroke="#5A3A8E" stroke-width="2.500" opacity=".8"><circle cx="280" cy="44" r="23" /><path d="M246 36c14-7 26 7 40 0s26 7 34 0M246 46c14-7 26 7 40 0s26 7 34 0M246 56c14-7 26 7 40 0s26 7 34 0" stroke-width="1.700" /></g>
      </svg>
      <span>Open the parcel</span>
    </button>
  );
}

const spell = (s: number) => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? `${m} ${m === 1 ? 'minute' : 'minutes'}` : `${Math.floor(m / 60)} h ${m % 60} min`; };

export function LastPage() {
  const found = rewards.value;
  const used = Object.values(hints.value).reduce<number>((a, b) => a + (b ?? 0), 0);
  const [sure, setSure] = useState(false);
  const left = Object.keys(REWARDS).length - found.length;
  const text = (list: { id: string; text: string }[], id: string) => list.find((c) => c.id === id)!.text;
  const rows = [
    { label: 'Time at the desk', value: spell(seconds.value) },
    { label: 'Questions asked', value: String(queries.value) },
    { label: 'Notes from Benno', value: String(used || 'None') },
    ...(signedWrong.value || doubted.value ? [{ label: 'Signatures crossed out', value: doubted.value ? '1, Mrs Moll’s' : '1' }] : []),
    { label: 'Class', value: 'Second, from Monday' },
  ];
  const closing = left === 0 ? 'That is all of them.' : found.length ? `${left} more ${left === 1 ? 'was' : 'were'} not given out. They are given for curiosity.` : `None this time. There are ${left}. They are given for curiosity.`;
  return (
    <div class="last-room">
      <Shade label="The certificate" slip={<TallySlip rows={rows} commendations={found.map((r) => ({ id: r, ...REWARDS[r] }))} closing={closing} />} buttons={<>
        <button type="button" data-first class="main" onClick={() => { scene.value = 'desk'; }}>{TITLE.resume}</button>
        <button type="button" class="quiet" onClick={() => { if (sure) { start(); begin(false); } else setSure(true); }}>{sure ? 'Yes, start again' : TITLE.restart}</button>
      </>}>
        <CertificateSheet entry={{ kind: 'filled', cause: text(TRUE_CERT.causes, TRUE_CERT.rightCause), by: text(TRUE_CERT.people, TRUE_CERT.rightPerson), remaining: 'One green lamp. Not worth anything.' }} signature="clerk" stamp="dry" />
      </Shade>
    </div>
  );
}

/* ---------- commendations ---------- */
/** A small stamped slip. It falls on the empty lines of the form, or on the desk, and lies in the same light. */
export function Commendation() {
  const s = given.value, { form: f, vh, phone } = geo.value;
  if (!s) return null;
  const r = REWARDS[s.id], w = Math.min(300, f.w - 18);
  const foot = (phone ? vh - 60 : vh) - 14;
  /* The zones have no height of their own, so these count from the top of the room. */
  const at = s.at === 'form' ? { left: f.x + (f.w - w) / 2 + 4, bottom: 72 - f.y - f.h } : { left: phone ? 14 : 16, bottom: -foot };
  return <div class="commend" role="status" key={s.id} style={px({ ...at, width: w })}><BureauSeal size={58} initials /><p><b>{r.title}</b>{r.text}</p></div>;
}

/** The room comes back out of the black: first only the capsule. */
export function Dawn() {
  const { tube, vw, vh, phone } = geo.value;
  if (night.value !== 'dark' && night.value !== 'lamp') return null;
  const s = Math.min(phone ? 1 : 2, (tube.h - 4) / 158);
  const at = { '--cx': `${tube.x + tube.w / 2}px`, '--cy': `${136 * s}px`, '--cr': `${120 * s}px` } as Record<string, string>;
  return <div class={`dawn ${night.value}`} style={px({ width: vw, height: vh, ...at })} aria-hidden="true"><i /><b /></div>;
}
