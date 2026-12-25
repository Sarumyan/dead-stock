import { lampGreen, lampOn, radio } from '../state';
import { screenDead, switchLamp, switchRadio, unpacking } from './flow';
import { geo, px } from './geo';

/* Both lamps are drawn with the bulb at (110,140). Leaves are cut into the shade: the firm's mark. */
const LEAF = 'M0 -11 C5 -6 5 4 0 11 C-5 4 -5 -6 0 -11Z';

function Leaves({ at }: { at: [number, number, number, number][] }) {
  return <g class="leaves">{at.map(([x, y, r, s], i) => <path key={i} d={LEAF} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} />)}</g>;
}

export function Brass() {
  return (
    <svg class="lamp-svg" viewBox="0 0 330 360" aria-hidden="true">
      <defs>
        <linearGradient id="br" x1="0" x2="1"><stop offset="0" stop-color="#5d4216" /><stop offset=".28" stop-color="#e9c272" /><stop offset=".5" stop-color="#b8862f" /><stop offset=".82" stop-color="#6b4a17" /><stop offset="1" stop-color="#a87b31" /></linearGradient>
        <linearGradient id="shade" x1="0" x2="1"><stop offset="0" stop-color="#4c3410" /><stop offset=".22" stop-color="#c99840" /><stop offset=".36" stop-color="#f4d692" /><stop offset=".55" stop-color="#ad7d2c" /><stop offset="1" stop-color="#4a3210" /></linearGradient>
        <linearGradient id="stem" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e6c078" /><stop offset="1" stop-color="#7a5519" /></linearGradient>
      </defs>
      <ellipse cx="262" cy="330" rx="60" ry="16" fill="#3a2a10" />
      <path d="M202 324a60 16 0 0 1 120 0l0 6a60 16 0 0 1-120 0z" fill="url(#br)" />
      <ellipse cx="262" cy="323" rx="60" ry="15.5" fill="#c79a45" />
      <ellipse cx="262" cy="322" rx="46" ry="11" fill="#a87a2c" />
      <path d="M262 320C262 214 276 26 178 26C138 26 116 40 111 62" fill="none" stroke="#4a3310" stroke-width="10" stroke-linecap="round" />
      <path d="M262 320C262 214 276 26 178 26C138 26 116 40 111 62" fill="none" stroke="url(#stem)" stroke-width="7" stroke-linecap="round" />
      <path d="M260 316C260 214 273 28 178 28" fill="none" stroke="#fbe6b4" stroke-opacity=".5" stroke-width="1.5" />
      <rect x="98" y="58" width="25" height="15" rx="4" fill="url(#br)" />
      <path d="M97 72h27c22 9 50 36 58 68c-32 13-112 13-144 0c8-32 36-59 59-68z" fill="url(#shade)" />
      <path d="M38 140c32 13 112 13 144 0l1 5c-34 14-112 14-146 0z" fill="#7d5a20" />
      <Leaves at={[[72, 112, 18, 1], [98, 118, 6, 1.1], [124, 118, -6, 1.1], [150, 112, -18, 1], [86, 92, 14, .62], [111, 95, 0, .7], [136, 92, -14, .62]]} />
      <g class="switch"><rect x="226" y="312" width="22" height="12" rx="6" fill="#2b2010" /><circle class="knob" cx="232" cy="318" r="5" fill="#f3e6c6" /></g>
    </svg>
  );
}

function Green() {
  return (
    <svg class="lamp-svg" viewBox="0 0 330 360" aria-hidden="true">
      <defs>
        <linearGradient id="gd" x1="0" x2="1"><stop offset="0" stop-color="#0b3b2a" /><stop offset=".3" stop-color="#3f9d6d" /><stop offset=".45" stop-color="#8fd9a8" /><stop offset=".6" stop-color="#2f8a5c" /><stop offset="1" stop-color="#08301f" /></linearGradient>
        <radialGradient id="glass" cx=".5" cy=".95" r=".85"><stop offset="0" stop-color="#fff6c8" /><stop offset=".35" stop-color="#c9f0a8" stop-opacity=".9" /><stop offset=".8" stop-color="#4fbf7d" stop-opacity=".35" /><stop offset="1" stop-color="#4fbf7d" stop-opacity="0" /></radialGradient>
        <linearGradient id="br2" x1="0" x2="1"><stop offset="0" stop-color="#6b4a17" /><stop offset=".35" stop-color="#f0cd85" /><stop offset="1" stop-color="#7d5a20" /></linearGradient>
      </defs>
      {/* The foot is a little dish; the stem grows out of it with two leaves. */}
      <path d="M118 322a50 13 0 0 1 100 0l0 6a50 13 0 0 1-100 0z" fill="url(#gd)" />
      <ellipse cx="168" cy="321" rx="50" ry="12.5" fill="#2d7d55" />
      <path d="M168 318C166 268 176 232 150 196C138 180 118 172 111 152" fill="none" stroke="#6b4a17" stroke-width="8" stroke-linecap="round" />
      <path d="M168 318C166 268 176 232 150 196C138 180 118 172 111 152" fill="none" stroke="#e8c47c" stroke-width="4.5" stroke-linecap="round" />
      <path d="M169 262c18-26 40-28 54-20c-10 18-32 28-54 20z" fill="url(#gd)" /><path d="M170 261c16-12 32-18 50-18" stroke="#0b3b2a" fill="none" />
      <path d="M160 214c-22-10-42-2-50 12c18 10 38 6 50-12z" fill="url(#gd)" /><path d="M159 215c-14 2-30 6-46 12" stroke="#0b3b2a" fill="none" />
      {/* Mended: a neat turn of copper wire, and a new switch. */}
      <g stroke="#c8693a" stroke-width="2.4" stroke-linecap="round">{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M162.500 ${282 + i * 3.6}l11 -2.200`} />)}</g>
      <path d="M36 146C36 92 68 62 111 62s75 30 75 84c-34 14-116 14-150 0z" fill="url(#gd)" />
      <path class="glassglow" d="M36 146C36 92 68 62 111 62s75 30 75 84c-34 14-116 14-150 0z" fill="url(#glass)" />
      <path d="M60 104c8-18 20-27 34-31" stroke="#e6ffe9" stroke-opacity=".65" stroke-width="5" stroke-linecap="round" fill="none" />
      <path d="M35 145c34 15 118 15 152 0l0 6c-34 15-118 15-152 0z" fill="url(#br2)" />
      <circle cx="111" cy="58" r="6.500" fill="url(#br2)" />
      <g class="switch"><rect x="138" y="312" width="22" height="12" rx="6" fill="#0b2a1d" /><circle class="knob" cx="144" cy="318" r="5" fill="#fff" /></g>
    </svg>
  );
}

export function Lamp() {
  const { lamp } = geo.value;
  const w = 330 * lamp.s, h = 360 * lamp.s;
  const style = { left: lamp.x - 110 * lamp.s, top: lamp.y - 140 * lamp.s, width: w, height: h };
  return (
    <div class={`lamp ${lampGreen.value ? 'is-green' : ''} ${lampOn.value ? 'on' : 'off'}`} style={px(style)}>
      <div class="lamp-shadow" />
      <div class="lamp-one brass"><Brass /></div>
      {lampGreen.value && <div class="lamp-one green"><Green /></div>}
      <button type="button" class="lamp-hit head" aria-pressed={lampOn.value} aria-label="Lamp" title={lampOn.value ? 'Turn the lamp off' : 'Turn the lamp on'} onClick={switchLamp} />
      <button type="button" class="lamp-hit foot" tabIndex={-1} aria-hidden="true" onClick={switchLamp} />
    </div>
  );
}

/** The office's transistor radio. It plays, and that is all it does. */
export function Radio() {
  const { radio: r } = geo.value;
  const h = r.w * 0.72;
  return (
    <button type="button" class={`radio ${radio.value ? 'on' : ''}`} aria-label="Radio" title={radio.value ? 'Turn the radio off' : 'Turn the radio on'} aria-pressed={radio.value} onClick={switchRadio} style={px({ left: r.x, top: r.foot - h, width: r.w, height: h })}>
      <svg viewBox="0 0 100 72" aria-hidden="true">
        <path d="M84 20L97-22" stroke="#c9cfcd" stroke-width="1.8" stroke-linecap="round" /><circle cx="97" cy="-22" r="2" fill="#e6ebe9" />
        <path d="M20 18v-6q0-4 4-4h48q4 0 4 4v6" fill="none" stroke="#4a5553" stroke-width="3.5" />
        <rect x="2" y="16" width="96" height="55" rx="7" fill="#7c938d" /><rect x="2" y="16" width="96" height="53" rx="7" fill="#a9bdb4" />
        <rect x="8" y="22" width="50" height="41" rx="3" fill="#8a9f97" />
        <g fill="#4b5c58">{[0, 1, 2, 3, 4].map((y) => [0, 1, 2, 3, 4, 5, 6].map((x) => <circle key={`${x}-${y}`} cx={13.5 + x * 6.5} cy={27.5 + y * 7.5} r="1.8" />))}</g>
        <rect class="radio-dial" x="64" y="23" width="28" height="11" rx="2" /><path d="M68 30v2M73 29v3M78 30v2M83 29v3M88 30v2" stroke="#3c3a2c" stroke-width="1" /><path d="M80 24v9" stroke="#b3362f" stroke-width="1.4" />
        <circle cx="78" cy="51" r="11" fill="#5d706b" /><circle cx="78" cy="50" r="10" fill="#dfe5dc" /><path class="radio-knob" d="M78 50v-8" stroke="#4b5c58" stroke-width="2.4" stroke-linecap="round" />
      </svg>
    </button>
  );
}

/** Everything the bulb does to the room. Lies over the desk and lets clicks through. */
export function Light() {
  const { lamp, vw: W, vh, screen } = geo.value;
  const on = lampOn.value, green = lampGreen.value;
  const at = { '--lx': `${lamp.x}px`, '--ly': `${lamp.y + 14}px`, '--far': `${Math.round(W * 1.02)}px` } as Record<string, string>;
  const box = { ...at, width: W, height: vh };
  return (
    <>
      <div class="light" style={px(box)}>
        <div class="lit-night" />
        <div class="lit-warm" style={px({ opacity: on && !green ? 1 : 0 })} />
        {green && on && unpacking.value && <div class="lit-open" style={px({ left: lamp.x - 400, top: lamp.y + 14 - 400, '--k': (W * 1.02 * 1.3 / 400).toFixed(3) })} />}
        <div class={`lit-green ${unpacking.value ? 'late' : ''}`} style={px({ opacity: on && green ? 1 : 0 })} />
      </div>
      <div class="shine" style={px(box)}>
        <div class="shine-bulb" style={px({ opacity: on ? 1 : 0, left: lamp.x, top: lamp.y + 8 * lamp.s, width: 150 * lamp.s, height: 34 * lamp.s })} />
        <div class={`shine-pool ${green ? 'green' : ''}`} style={px({ opacity: on ? 1 : 0 })} />
        <div class="shine-screen" style={px({ opacity: screenDead.value ? 0 : on ? 0.35 : 1, left: screen.x - 160, top: screen.y - 60, width: screen.w + 320, height: screen.h + 330 })} />
      </div>
    </>
  );
}
