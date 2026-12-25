import { useEffect, useRef, useState } from 'preact/hooks';
import { disk, diskWaiting, muted, openPapers } from '../state';
import { Computer, diskHand, diskLeaves, openDisk } from '../computer/Computer';
import { geo, still, px } from './geo';
import { carrying, openBox, quiet, screenDead, tab } from './flow';

/** The box in the machine: shell under the light, screen above it, because a screen makes its own. */
export function MonitorShell() {
  const { monitor: m, vh } = geo.value;
  return (
    <div class="monitor" style={px({ left: m.x, top: m.y, width: m.w, height: m.h })}>
      <div class="monitor-shadow" style={px({ height: Math.max(120, vh - m.y - m.h * 0.5) })} />
      <div class="monitor-foot" />
      <div class="monitor-shell"><div class="monitor-well" /><div class="monitor-vents" /></div>
      <div class="monitor-chin">
        <span class={`drive ${disk.value ? 'full' : ''} ${carrying.value ? 'wanted' : ''}`}><i /></span>
      </div>
    </div>
  );
}

export function Screen() {
  const { screen: s, monitor: m } = geo.value;
  return (
    <>
      <div class={`screen ${screenDead.value ? 'dead' : ''}`} style={px({ left: s.x, top: s.y, width: s.w, height: s.h })}>
        <Computer />
        <div class="screen-glass" />
      </div>
      <div class={`power ${screenDead.value ? 'out' : ''}`} style={px({ left: m.x + m.w - 58, top: m.y + m.h - 27 })} />
    </>
  );
}

/** The current question, taped over the screen, so it is always in sight while typing. */
export function Question() {
  const { screen: s, phone, editorX } = geo.value;
  /* With a paper open it makes room and takes two lines. It grows upwards, away from the screen. */
  const left = phone ? s.x : openPapers.value.length ? editorX + 14 : editorX - 106;
  const b = openBox.value;
  return (
    <div class="tape" style={px({ left, top: s.y - (phone ? 6 : 14), width: s.x + s.w - left - (phone ? 0 : 20) })}>
      <p key={b?.id ?? 'end'} class={b && b.question.length > 38 ? 'long' : ''}>{b ? <><b>{b.number}</b><span>{b.question}</span></> : <span>Form 9 is filled in.</span>}</p>
    </div>
  );
}

export function SoundKnob() {
  const { monitor: m, phone, vw } = geo.value;
  return (
    <button type="button" class={`knob-sound ${muted.value ? 'off' : ''}`} style={px(phone ? { left: vw - 122, top: 6 } : { left: m.x + 26, top: m.y + m.h - 42 })}
      aria-pressed={!muted.value} onClick={() => { muted.value = !muted.value; }}>
      <i aria-hidden="true" /><span>{muted.value ? 'Sound off' : 'Sound on'}</span>
    </button>
  );
}

/** In the dark the words glow a little, above the shadow that lies on the machine. */
export function SoundLabel() {
  const { monitor: m, phone } = geo.value;
  if (phone) return null;
  return <span class="sound-dark" aria-hidden="true" style={px({ left: m.x + 26 + 33, top: m.y + m.h - 42 })}>{muted.value ? 'Sound off' : 'Sound on'}</span>;
}

/** Miss Dolk's floppy lies on the desk until somebody puts it in. */
export function Floppy() {
  const { monitor: m, vh, phone } = geo.value;
  const [going, setGoing] = useState(false);
  const [at, setAt] = useState<[number, number] | null>(null);
  const grip = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const waiting = diskWaiting.value;
  /* In the next game it lies there again. */
  useEffect(() => { if (!waiting) { setGoing(false); setAt(null); carrying.value = false; } }, [waiting]);
  /* The computer's own button moves this floppy too. */
  const hand = useRef<(() => void) | null>(null);
  useEffect(() => { diskHand(waiting ? () => hand.current?.() : null); return () => diskHand(null); }, [waiting]);
  if (!waiting) return null;
  /* In front of the monitor if there is desk to lie on, otherwise beside it. */
  const front = vh - m.y - m.h > 118;
  const x = phone ? m.w / 2 : front ? m.x + m.w - 78 : m.x - 50, y = phone ? m.h - 160 : front ? m.y + m.h + 14 : vh - 104;
  const put = () => {
    if (going) return;
    diskLeaves();
    setGoing(true);
    if (!phone) setAt([m.x + m.w / 2 - x, m.y + m.h - 24 - y - 46]);
    /* The computer takes it from here: it makes the noise and shows what is on it. */
    window.setTimeout(() => { if (phone) tab.value = 'computer'; openDisk(); }, still.value || (phone && tab.value !== 'papers') ? 0 : 700);
  };
  hand.current = put;
  /* On a phone the computer has a button of its own, and the form has no room for it. */
  if (phone && tab.value !== 'papers') return null;
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || going || phone) return;
    grip.current = { x: e.clientX, y: e.clientY, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const a = grip.current;
    if (!a) return;
    const dx = e.clientX - a.x, dy = e.clientY - a.y;
    if (!a.moved && Math.hypot(dx, dy) < 6) return;
    a.moved = true;
    carrying.value = true;
    setAt([dx, dy]);
  };
  /* Anywhere on the machine will do. Dropped elsewhere it goes back to its place. */
  const up = (e: PointerEvent) => {
    carrying.value = false;
    if (!grip.current?.moved) return;
    if (e.type === 'pointerup' && e.clientX > m.x && e.clientX < m.x + m.w && e.clientY > m.y && e.clientY < m.y + m.h + 12) put();
    else setAt(null);
  };
  const click = () => { const dragged = grip.current?.moved; grip.current = null; if (!dragged) put(); };
  return (
    <button type="button" class={`floppy ${carrying.value ? 'held-up' : ''} ${going ? 'going' : ''} ${quiet.value ? 'calls' : ''}`} style={px({ left: x, top: y, translate: at ? `${at[0]}px ${at[1]}px` : '0px 0px' })} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={click}>
      <svg viewBox="0 0 90 92" aria-hidden="true">
        <path d="M4 3h74l8 8v78H4z" fill="#23262e" /><path d="M4 3h74l8 8" fill="none" stroke="#4b505c" stroke-width="1.500" />
        <rect x="22" y="3" width="44" height="26" fill="#aeb4bb" /><rect x="50" y="6" width="9" height="19" fill="#23262e" />
        <rect x="13" y="40" width="64" height="49" fill="#f3ecd4" /><rect x="13" y="40" width="64" height="7" fill="#b33a3a" />
        <path d="M20 60h48M20 70h48M20 80h30" stroke="#9fb0c8" stroke-width="1" />
      </svg>
      <span>Put the disk in the computer</span>
    </button>
  );
}
