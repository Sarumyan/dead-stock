import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { allFilled, breakSeal, cardReply, tryCard } from '../state';
import { CARD_FILE } from '../story/machine';
import { CARD, TOTAL } from '../story/boxes';
import { sound } from '../audio/sound';
import { calm, closePanel } from './screen';

/** BR-07-RK: the dashes come by themselves. */
function shape(raw: string, growing: boolean): string {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const parts = [s.slice(0, 2), s.slice(2, 4), s.slice(4, 6)].filter(Boolean);
  const out = parts.join('-');
  return growing && (s.length === 2 || s.length === 4) ? `${out}-` : out;
}

export function CardFile() {
  const r = cardReply.value;
  const [code, setCode] = useState(r?.code ?? '');
  const [sum, setSum] = useState('');
  const [breaking, setBreaking] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const money = useRef<HTMLInputElement>(null);
  const timer = useRef(0);
  const done = r?.code === CARD && (r.open || allFilled.value);
  const sealed = !!r?.sealed;
  const known = !!r && r.code === CARD && (sealed || done || r.say[0] === CARD_FILE.early);

  useLayoutEffect(() => { if (sealed) money.current?.focus(); else field.current?.focus(); }, [sealed]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const look = (e: Event) => {
    e.preventDefault();
    if (breaking) return;
    sound.play('card');
    setSum('');
    tryCard(code);
    if (!cardReply.value?.sealed) field.current?.select();
  };
  const answer = (e: Event) => {
    e.preventDefault();
    if (breaking || !sum.trim()) return;
    if (Number(sum.replace(/[^\d]/g, '')) !== TOTAL) {
      sound.play('error');
      breakSeal(sum);
      money.current?.select();
      return;
    }
    // First the seal gives way, then the letter comes. Not both at once.
    sound.play('sealOpen');
    setBreaking(true);
    timer.current = window.setTimeout(() => { breakSeal(sum); setBreaking(false); }, calm() ? 300 : 1900);
  };

  return (
    <div class={`dc-box dc-cards${sealed ? ' is-sealed' : ''}`} role="dialog" aria-modal="true" aria-label={CARD_FILE.title}>
      <h2 class="dc-boxtitle">{CARD_FILE.title}</h2>
      <button type="button" class="dc-x" aria-label="Close the card file" onClick={closePanel}>Esc</button>
      <div class="dc-cardsin">
      <form class="dc-ask-card" onSubmit={look}>
        <label for="dc-code">{CARD_FILE.prompt}</label>
        <input id="dc-code" ref={field} value={code} placeholder="__-__-__" autocomplete="off" autocapitalize="characters" spellcheck={false} disabled={breaking}
          onInput={(e) => {
            const el = e.currentTarget;
            const next = shape(el.value, el.value.length > code.length);
            setCode(next);
            el.value = next;
            sound.play('key');
          }} />
        <button type="submit" class="dc-btn dc-btn-main" disabled={breaking}>Look</button>
      </form>

      <div class={`dc-card${known ? ' is-known' : ''}${breaking ? ' is-breaking' : ''}${done ? ' is-open' : ''}`}>
        <div class="dc-cardline"><span>{r?.code || '\u00a0'}</span></div>
        <div class="dc-cardtext" role="status">
          {r ? r.say.map((s) => <p key={s}>{s}</p>) : <p>{CARD_FILE.empty}</p>}
          {done && <p class="dc-filed">{CARD_FILE.filed}</p>}
        </div>
        {known && !done && (
          <div class="dc-seal" aria-hidden="true">{Array.from({ length: 24 }, (_, n) => <i key={n} style={{ '--n': Math.abs(n - 11.5) }} />)}<b>Sealed</b></div>
        )}
      </div>

      {sealed && (
        <form class="dc-ask-sum" onSubmit={answer}>
          <label for="dc-sum">Crowns</label>
          <input id="dc-sum" ref={money} value={sum} inputMode="numeric" autocomplete="off" disabled={breaking} onInput={(e) => { setSum(e.currentTarget.value); sound.play('key'); }} />
          <button type="submit" class="dc-btn dc-btn-main" disabled={breaking || !sum.trim()}>Answer</button>
        </form>
      )}
      </div>
    </div>
  );
}
