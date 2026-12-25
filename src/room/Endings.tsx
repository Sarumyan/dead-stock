import { useEffect, useRef, useState } from 'preact/hooks';
import { doubted, hints, offer, papers, queries, rewards, seconds, signTrue, signedWrong, start, verdict } from '../state';
import { EPILOGUE, FALSE_CERT, falseCredits, TITLE, TRUE_CERT } from '../story/endings';
import { REWARDS, type RewardId } from '../story/rewards';
import { sound } from '../audio/sound';
import { asked, begin, certAside, certificate, goodNight, lightAgain, linesDone, notYet, parcelHere, scene, thump, unpack, unpacking } from './flow';
import { geo, still, px } from './geo';
import { Seal } from './Form9';

/** A name nobody can read, as signatures are. */
function Signature({ go }: { go: boolean }) {
  return (
    <svg class={`signature ${go ? 'go' : ''}`} viewBox="0 0 300 80" aria-hidden="true">
      <path pathLength="1" d="M14 58C30 20 44 8 50 16c7 10-20 46-12 50c9 4 22-34 32-32c7 2-8 24 2 25c10 0 14-24 22-23c6 1-5 20 4 21c12 1 18-40 30-44c8-2-14 44-4 46c9 1 14-22 22-21c7 1-3 19 6 20c14 1 20-20 30-19c8 1 0 17 10 17c22 0 50-14 92-20" />
      <path pathLength="1" d="M20 72c70-12 150-14 236-8" />
    </svg>
  );
}

function Shade({ children, label, wide }: { children: preact.ComponentChildren; label: string; wide?: boolean }) {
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
  return <div class="over" onKeyDown={trap}><div ref={ref} class={`cert ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={label}>{children}</div></div>;
}

const Head = () => <header><p>Form 9</p><h2>{TRUE_CERT.heading}</h2><p>{TRUE_CERT.company}</p></header>;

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
  const inked = step === 'pen' || step === 'stamp';
  return (
    <Shade label={TRUE_CERT.heading}>
      <Head />
      <dl><dt>Cause of death</dt><dd>{FALSE_CERT.cause}</dd><dt>By whom</dt><dd>{FALSE_CERT.by}</dd></dl>
      <div class="signline">
        {by === 'moll' ? <b class={`moll-hand ${inked ? 'go' : ''}`}>A. Moll</b> : <Signature go={inked} />}
        <span>Clerk, third class</span>{step === 'stamp' && <span class="stamped big"><Seal /></span>}
      </div>
      <div class="cert-say" role="status">{say && <div class="slip" key={by}><p>{say}</p></div>}</div>
      <div class="cert-buttons">
        {asked.value ? (
          <>
            <button ref={answer} type="button" class="btn main" disabled={step !== 'open'} onClick={() => sign('moll')}>{FALSE_CERT.feeling}</button>
            <button type="button" class="btn" disabled={step !== 'open'} onClick={() => sign('clerk')}>{FALSE_CERT.giveIn}</button>
          </>
        ) : (
          <>
            <button type="button" data-first class="btn main" disabled={step !== 'open'} onClick={() => sign('clerk')}>{FALSE_CERT.button}</button>
            <button type="button" class="btn quiet" disabled={step !== 'open'} onClick={notYet}>{FALSE_CERT.wait}</button>
          </>
        )}
      </div>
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
  const pick = (name: string, value: string, set: (s: string) => void, list: { id: string; text: string }[], legend: string) => (
    <fieldset disabled={step !== 'open'}>
      <legend>{legend}</legend>
      {list.map((o, i) => (
        <label key={o.id} class={value === o.id ? 'on' : ''}>
          <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => { set(o.id); sound.play('key'); }} {...(name === 'cause' && i === 0 ? { 'data-first': true } : {})} />
          <span>{o.text}</span>
        </label>
      ))}
    </fieldset>
  );
  return (
    <Shade label={TRUE_CERT.heading} wide>
      <Head />
      <div class="choices">{pick('cause', cause, setCause, TRUE_CERT.causes, 'Cause of death')}{pick('person', person, setPerson, TRUE_CERT.people, 'By whom')}</div>
      <div class="signline"><Signature go={step !== 'open'} /><span>Clerk, third class</span>{step === 'stamp' && <span class="stamped big"><Seal /></span>}</div>
      <div class="cert-say" role="status">{say && <div class={`slip ${say.ok ? 'good' : ''}`} key={say.n}><p>{say.text}</p></div>}</div>
      <div class="cert-buttons">
        <button type="button" class="btn main" disabled={step !== 'open'} onClick={sign}>{FALSE_CERT.button}</button>
        <button type="button" class="btn quiet" disabled={step !== 'open'} onClick={() => { certAside.value = true; certificate.value = null; }}>Back to the desk</button>
      </div>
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
  useEffect(() => {
    let dead = false;
    let skip = () => {};
    const wait = (ms: number) => new Promise<void>((r) => { const t = setTimeout(r, ms); skip = () => { clearTimeout(t); r(); }; });
    (async () => {
      await wait(1900);
      if (dead) return;
      sound.radio(true);
      const el = roll.current!;
      const H = el.scrollHeight, vh = window.innerHeight;
      if (still.value) { el.style.transform = `translateY(${Math.max(20, (vh - H) / 2)}px)`; el.style.opacity = '1'; await wait(14000); }
      else {
        const from = vh + 10, to = vh / 2 - H + 20;
        const a = el.animate([{ transform: `translateY(${from}px)`, opacity: 1 }, { transform: `translateY(${to}px)`, opacity: 1 }], { duration: ((from - to) / 62) * 1000, easing: 'linear', fill: 'forwards' });
        skip = () => a.finish();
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
    /* Somebody who has to leave the credits quickly gets the end of them, not less. */
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') skip(); };
    window.addEventListener('keydown', key);
    return () => { dead = true; window.removeEventListener('keydown', key); };
  }, []);
  return (
    <div class={`dark-room credits ${hit ? 'hit' : ''}`} role="region" aria-label="Credits">
      <div class="roll" ref={roll}>
        {list.slice(0, -1).map(([who, name], i) => (i === 0 && !who ? <h1 key={i}>{name}</h1> : <p key={i}><span>{who}</span><b>{name}</b></p>))}
        <p class="thanks" aria-live="polite">{last.slice(0, typed)}<span class="unseen" aria-hidden="true">{last.slice(typed)}</span></p>
      </div>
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
  const all = Object.keys(REWARDS).length;
  const used = Object.values(hints.value).reduce<number>((a, b) => a + (b ?? 0), 0);
  const [sure, setSure] = useState(false);
  const left = all - found.length;
  return (
    <div class="last-room">
      <Shade label="The certificate" wide>
        <Head />
        <dl>
          <dt>Cause of death</dt><dd>{TRUE_CERT.causes.find((c) => c.id === TRUE_CERT.rightCause)!.text}</dd>
          <dt>By whom</dt><dd>{TRUE_CERT.people.find((c) => c.id === TRUE_CERT.rightPerson)!.text}</dd>
          <dt class="left-over">Property remaining</dt><dd class="left-over">One green lamp. Not worth anything.</dd>
        </dl>
        <div class="signline dried"><Signature go /><span>Clerk, third class</span><span class="stamped big dry"><Seal /></span></div>
        <table class="tally"><tbody>
          <tr><th scope="row">Time at the desk</th><td>{spell(seconds.value)}</td></tr>
          <tr><th scope="row">Questions asked</th><td>{queries.value}</td></tr>
          <tr><th scope="row">Notes from Benno</th><td>{used || 'None'}</td></tr>
          {(signedWrong.value || doubted.value) && <tr><th scope="row">Signatures crossed out</th><td>1</td></tr>}
          <tr><th scope="row">Class</th><td>Second, from Monday</td></tr>
        </tbody></table>
        <section class="medals" aria-label="Commendations">
          <h3>Commendations</h3>
          {found.length > 0 && <ul>{found.map((r) => <li key={r}><b>{REWARDS[r].title}</b> <span>{REWARDS[r].text}</span></li>)}</ul>}
          <p>{left === 0 ? 'That is all of them.' : found.length ? `${left} more ${left === 1 ? 'was' : 'were'} not given out.` : `None this time. There are ${left}.`}</p>
        </section>
        <div class="cert-buttons">
          <button type="button" data-first class="btn main" onClick={() => { scene.value = 'desk'; }}>{TITLE.resume}</button>
          <button type="button" class="btn quiet" onClick={() => { if (sure) { start(); begin(false); } else setSure(true); }}>{sure ? 'Yes, start again' : TITLE.restart}</button>
        </div>
      </Shade>
    </div>
  );
}

/* ---------- commendations ---------- */
export function Commendation({ id }: { id: RewardId }) {
  const r = REWARDS[id];
  return <div class="commend" role="status" key={id}><Seal small /><p><b>{r.title}</b>{r.text}</p></div>;
}
