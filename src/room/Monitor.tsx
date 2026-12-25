import { useState } from 'preact/hooks';
import { disk, diskWaiting, muted } from '../state';
import { Computer, openDisk } from '../computer/Computer';
import { geo, still, px } from './geo';
import { openBox, quiet, scene, tab } from './flow';

/** The box in the machine: shell under the light, screen above it, because a screen makes its own. */
export function MonitorShell() {
  const { monitor: m, vh } = geo.value;
  return (
    <div class="monitor" style={px({ left: m.x, top: m.y, width: m.w, height: m.h })}>
      <div class="monitor-shadow" style={px({ height: Math.max(120, vh - m.y - m.h * 0.5) })} />
      <div class="monitor-foot" />
      <div class="monitor-shell"><div class="monitor-well" /><div class="monitor-vents" /></div>
      <div class="monitor-chin">
        <span class={`drive ${disk.value ? 'full' : ''}`}><i /></span>
      </div>
    </div>
  );
}

export function Screen() {
  const { screen: s, monitor: m } = geo.value;
  return (
    <>
      <div class={`screen ${scene.value === 'credits' ? 'dead' : ''}`} style={px({ left: s.x, top: s.y, width: s.w, height: s.h })}>
        <Computer />
        <div class="screen-glass" />
      </div>
      <div class="power" style={px({ left: m.x + m.w - 58, top: m.y + m.h - 27 })} />
    </>
  );
}

/** The current question, taped over the screen, so it is always in sight while typing. */
export function Question() {
  const { screen: s, phone, editorX } = geo.value;
  const b = openBox.value;
  return (
    <div class="tape" style={px({ left: phone ? s.x : editorX + 14, top: s.y - (phone ? 56 : 62), width: phone ? s.w : s.x + s.w - editorX - 34 })}>
      <p key={b?.id ?? 'end'}>{b ? <><b>{b.number}</b><span>{b.question}</span></> : <span>Form 9 is filled in.</span>}</p>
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

/** Miss Dolk's floppy lies on the desk until somebody puts it in. */
export function Floppy() {
  const { monitor: m, vh, phone } = geo.value;
  const [going, setGoing] = useState(false);
  if (!diskWaiting.value) return null;
  const put = () => {
    if (going) return;
    setGoing(true);
    /* The computer takes it from here: it makes the noise and shows what is on it. */
    window.setTimeout(() => { if (phone) tab.value = 'computer'; openDisk(); }, still.value ? 0 : 700);
  };
  /* In front of the monitor if there is desk to lie on, otherwise beside it. */
  const front = vh - m.y - m.h > 118;
  const x = phone ? m.w / 2 : front ? m.x + m.w - 78 : m.x - 50, y = phone ? m.h - 160 : front ? m.y + m.h + 14 : vh - 104;
  return (
    <button type="button" class={`floppy ${going ? 'going' : ''} ${quiet.value ? 'calls' : ''}`} style={px({ left: x, top: y })} onClick={put}>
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
