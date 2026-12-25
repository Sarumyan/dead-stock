import { signal } from '@preact/signals';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { attachPaper, exhibits, lampOn, slotKey, openPaper, openPapers, papers, sawBack, seenPapers } from '../state';
import type { PaperId } from '../types';
import { PAPER_META, PaperView } from '../papers';
import { sound } from '../audio/sound';
import { aboveForm, falling, ghost, leaving, openBox, overForm, putBack, switchLamp } from './flow';
import { TABS_H, geo, still, type Geo, px } from './geo';

/* The order in which the case gives the papers out: each has its own place on the desk and keeps it. */
const ORDER: PaperId[] = [
  'cover', 'claim', 'police', 'appointment', 'statements', 'licence', 'murray', 'scale', 'fairclaim', 'clipping',
  'register', 'locksmith', 'deskcard', 'watchman', 'notice', 'letter', 'hospital', 'parcel',
];
const TURN = [-4, 3, -2, 4, -3, 5, 2, -5, 3, -3, 4, -2, -5, 3, -4, 2, -3, 3];

interface Pose { x: number; y: number; s: number; r: number }
function lying(p: PaperId, g: Geo): Pose {
  const m = PAPER_META[p];
  const i = ORDER.indexOf(p), at = g.places[i];
  const s = Math.min((at.w * 1.02) / m.width, (at.h * at.over) / (at.over > 1 ? Math.min(m.height, m.width * 1.55) : m.height), 176 / m.width);
  /* Nothing hangs over the front edge of the desk. */
  const bottom = (g.phone ? g.vh - TABS_H : g.vh) - 9;
  const y = Math.min(Math.max(at.y + at.h / 2 + ((i * 3) % 5) * 2 - 4, at.top + (m.height * s) / 2), bottom - (m.height * s) / 2 - (m.width * s) * 0.04);
  return { x: at.x + at.w / 2 + ((i * 5) % 7) - 3, y, s, r: TURN[i] };
}
const css = (p: Pose) => `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.r}deg) scale(${p.s.toFixed(4)})`;
/** Shadows fall away from the bulb. */
function shadow(x: number, y: number, g: Geo, height: number) {
  const dx = x - g.lamp.x, dy = y - g.lamp.y;
  const d = Math.hypot(dx, dy) || 1;
  const k = height * (0.5 + Math.min(d / 700, 1.4));
  return { x: (dx / d) * k, y: (dy / d) * k };
}

/** The thing the box is still missing is a paper. */
const wantsPaper = () => !!openBox.value?.slots.some((s) => s.kind === 'paper' && !exhibits.value[slotKey(openBox.value!.id, s.id)]);

/* ---------- small papers on the desk ---------- */
function Small({ id, order }: { id: PaperId; order: number }) {
  const g = geo.value;
  const at = lying(id, g);
  const m = PAPER_META[id];
  const isNew = !seenPapers.value.includes(id);
  const up = openPapers.value.includes(id);
  const inAir = falling.value.includes(id);
  const sh = shadow(at.x, at.y, g, 7);
  const w = m.width * at.s, h = m.height * at.s;
  const floor = (g.phone ? g.vh - TABS_H : g.vh) - (at.y + h / 2);
  /* Dragged to the form it is attached. A click opens it, as before. */
  const grip = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const down = (e: PointerEvent) => { if (e.button === 0 && !g.phone && !up) { grip.current = { x: e.clientX, y: e.clientY, moved: false }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } };
  const move = (e: PointerEvent) => {
    const a = grip.current;
    if (!a || (!a.moved && Math.hypot(e.clientX - a.x, e.clientY - a.y) < 8)) return;
    if (!a.moved) { a.moved = true; sound.play('paper'); }
    ghost.value = { id, x: at.x + e.clientX - a.x, y: at.y + e.clientY - a.y };
    overForm.value = aboveForm(e.clientX, e.clientY);
  };
  const drop = (e: PointerEvent) => {
    if (!grip.current?.moved) return;
    const there = e.type === 'pointerup' && overForm.value;
    ghost.value = null; overForm.value = false;
    if (!there) { sound.play('paperDown'); return; }
    if (attachPaper(id)?.ok) sound.play('attach');
  };
  const from = `translate(${g.tube.x + g.tube.w / 2 - at.x}px, ${40 - at.y}px) rotate(50deg) scale(.5)`;
  return (
    <button
      type="button" data-paper={id}
      class={`small ${isNew ? 'new' : ''} ${up ? 'up' : ''} ${inAir ? 'air' : ''} ${ghost.value?.id === id ? 'gone' : ''} ${floor < 40 ? 'name-up' : ''}`}
      style={px({ left: at.x - w / 2, top: at.y - h / 2, width: w, height: h, zIndex: Math.max(1, Math.round(g.places[ORDER.indexOf(id)].y / 12)), '--from': from, '--r': `${at.r}deg`, '--sx': `${sh.x}px`, '--sy': `${sh.y}px`, '--wait': `${order * 0.09}s` })}
      aria-label={`${m.title}${isNew ? ', not read yet' : ''}`} aria-expanded={up}
      onPointerDown={down} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}
      onClick={() => { const dragged = grip.current?.moved; grip.current = null; if (!up && !dragged) { sound.play('paper'); openPaper(id); } }}
    >
      <span class="small-turn">
        <span class="small-shadow" />
        <span class="small-paper" style={px({ width: m.width, height: m.height, transform: `scale(${at.s})` })} aria-hidden="true" inert><PaperView id={id} side="front" /></span>
        {isNew && <span class="flag" />}
      </span>
      <span class="small-name">{m.title}</span>
    </button>
  );
}

export function Pile() {
  return <div class="pile" role="group" aria-label="Papers on the desk">{papers.value.map((p, i) => <Small key={p} id={p} order={i} />)}</div>;
}

/** A small paper on its way to the form. */
export function Carried() {
  const c = ghost.value;
  if (!c) return null;
  const m = PAPER_META[c.id], at = lying(c.id, geo.value);
  return (
    <div class="carried" aria-hidden="true" style={px({ width: m.width, height: m.height, marginLeft: -m.width / 2, marginTop: -m.height / 2, transform: css({ ...at, x: c.x, y: c.y }) })}>
      <div class="held-shadow"><i /></div><PaperView id={c.id} side="front" />
    </div>
  );
}

/* ---------- a paper in the hand ---------- */
type Side = 'front' | 'back';
/** On a phone: whether the player has found out that a tap brings the paper closer. */
const cameCloser = signal(false);
const spots = new Map<PaperId, { x: number; y: number }>();

function Held({ id }: { id: PaperId }) {
  const g = geo.value;
  const m = PAPER_META[id];
  const stack = openPapers.value;
  const depth = stack.indexOf(id);
  const top = depth === stack.length - 1;
  const goodbye = leaving.value[id];
  const [side, setSide] = useState<Side>('front');
  const [lit, setLit] = useState(false);
  const [ready, setReady] = useState(still.value);
  const [drag, setDrag] = useState(false);
  const [near, setNear] = useState(false);
  const [turns, setTurns] = useState(0);
  const [barW, setBarW] = useState(460);
  const tools = useRef<HTMLDivElement>(null);
  const [, bump] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLButtonElement>(null);
  const grip = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);

  /* A paper is never made so small that it cannot be read. If it does not fit then, it hangs over the edge of the
     desk and is pushed up while reading. On a phone it is shown whole first, and a tap brings it closer. */
  const wide = g.read.w / m.width, high = g.read.h / m.height;
  const s = g.phone ? (near ? Math.max(wide, Math.min(1, g.vw / (m.width * 0.92))) : Math.min(wide, high < 0.6 ? wide : high, 1.12))
    : Math.min(wide, high < 0.92 ? 1 : high, g.vw > 1700 ? 1.3 : 1.12);
  const long = m.height * s > g.read.h + 12;
  const w = m.width * s, h = m.height * s;
  const middle = g.phone ? g.vw / 2 : Math.max(g.read.x + w / 2, Math.min(g.pile.x + g.pile.w / 2, g.read.x + g.read.w - w / 2));
  if (!spots.has(id)) {
    const n = Math.max(0, depth) % 4, room = Math.max(0, g.read.h - h);
    spots.set(id, { x: near ? g.vw / 2 : middle + n * 16, y: g.read.y + h / 2 + (long ? 0 : Math.min(room * 0.5 + n * 14, room + 8)) });
  }
  const spot = spots.get(id)!;
  const start = lying(id, g);
  /* Held up it hangs just under the bulb, and the shade looks out over it. It is seen whole, if that is possible at all. */
  const room = g.vh - g.hold - (g.phone ? 60 + 58 : 58);
  const whole = room / m.height, up1 = whole > 0.5 ? Math.min(s, whole) : s;
  const uw = m.width * up1, uh = m.height * up1;
  let pose: Pose = { x: spot.x, y: spot.y, s, r: 0 };
  if (lit) pose = { x: near && up1 === s ? spot.x : Math.max(g.read.x + uw / 2, Math.min(g.lamp.x, g.read.x + g.read.w - uw / 2)), y: g.hold + uh / 2 + (whole > 0.5 ? 0 : spot.y - g.read.y - h / 2), s: up1, r: 0 };
  /* Over the form it becomes a small paper again, so that the form can be seen. */
  if (drag && overForm.value && pointer.current) pose = { x: pointer.current.x, y: pointer.current.y + 30, s: start.s, r: 4 };
  if (!ready || goodbye === 'desk') pose = start;
  if (goodbye === 'form') pose = { x: g.form.x + g.form.w / 2, y: g.form.y + g.form.h * 0.7, s: start.s, r: 6 };
  const lifted = ready && !goodbye;

  useLayoutEffect(() => {
    if (ready) return;
    const f = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => cancelAnimationFrame(f);
  }, []);
  useEffect(() => {
    /* What the player wants with Miss Dolk's letter is to read on. */
    const on = id === 'letter' && root.current?.querySelector<HTMLElement>('.hand .down');
    (on || bar.current)?.focus({ preventScroll: true });
    return () => {
      spots.delete(id);
      const next = openPapers.peek()[openPapers.peek().length - 1];
      const el = next ? document.querySelector<HTMLElement>(`[data-held="${next}"] .hand button`) : document.querySelector<HTMLElement>(`[data-paper="${id}"]`);
      if (!document.activeElement || document.activeElement === document.body) el?.focus({ preventScroll: true });
    };
  }, []);

  /* The light may only fall on the sheet itself, not on its missing corners. */
  const [cut, setCut] = useState({ front: '', back: '' });
  useLayoutEffect(() => {
    const of = (f: string) => root.current?.querySelector<HTMLElement>(`.face.${f} .pp-sheet`)?.style.clipPath ?? '';
    setCut({ front: of('front'), back: of('back') });
  }, []);

  const hold = () => {
    if (!lit) {
      if (!lampOn.value) switchLamp();
      sound.play('paper');
      setSide('front');
      sawBack(id);
    } else sound.play('paper');
    setLit(!lit);
  };
  const turn = () => {
    sound.play('paperFlip');
    setLit(false);
    if (side === 'front') sawBack(id);
    if (long) spots.set(id, { x: spot.x, y: g.read.y + h / 2 });
    setSide(side === 'front' ? 'back' : 'front');
    setTurns(turns + 1);
  };
  const attach = () => {
    const v = attachPaper(id);
    if (v?.ok) putBack(id, 'form');
  };

  /** How far the sheet can be pushed: a long one until its last line is in sight. */
  const lowest = long ? g.read.y + g.read.h - h / 2 - 8 : h / 2 - 40;
  const move = (x: number, y: number) => {
    const free = near ? [g.read.x + g.read.w - w / 2, g.read.x + w / 2] : [100 - w / 2, g.vw + w / 2 - 120];
    spots.set(id, { x: Math.max(free[0], Math.min(x, free[1])), y: Math.max(lowest, Math.min(y, near ? g.read.y + h / 2 : g.vh + h / 2 - 150)) });
    bump((n) => n + 1);
  };
  const closer = () => { cameCloser.value = true; spots.delete(id); setLit(false); setNear(!near); };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    if (!top) openPaper(id);
    if (lit && !near) return;
    grip.current = { x: e.clientX, y: e.clientY, px: spot.x, py: spot.y, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const dragTo = (e: PointerEvent) => {
    const a = grip.current;
    if (!a) return;
    const dx = e.clientX - a.x, dy = e.clientY - a.y;
    if (!a.moved && Math.hypot(dx, dy) < 6) return;
    if (!a.moved) { a.moved = true; setDrag(true); }
    pointer.current = { x: e.clientX, y: e.clientY };
    if (!g.phone) overForm.value = aboveForm(e.clientX, e.clientY);
    if (g.phone && !long && !near) return;
    move(g.phone && !near ? a.px : a.px + dx, a.py + dy);
  };
  const up = () => {
    const a = grip.current;
    if (g.phone && a && !a.moved) closer();
    if (a?.moved && overForm.value) { move(a.px, a.py); attach(); }
    overForm.value = false; grip.current = null; setDrag(false);
  };
  const cancel = () => { overForm.value = false; grip.current = null; setDrag(false); };
  const keys = (e: KeyboardEvent) => {
    const step: Record<string, [number, number]> = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] };
    if (long && /^(Arrow|Page)(Up|Down)$/.test(e.key)) {
      e.preventDefault();
      move(spot.x, spot.y + (e.key.endsWith('Down') ? -1 : 1) * (e.key[0] === 'P' ? g.read.h * 0.7 : 70));
    } else if (step[e.key] && !lit) { e.preventDefault(); move(spot.x + step[e.key][0], spot.y + step[e.key][1]); }
  };

  const push = (by: number) => move(spot.x, Math.min(spot.y + by, Math.max(spot.y, g.read.y + h / 2)));
  const wheel = (e: WheelEvent) => { if (long) push(-e.deltaY); };

  useLayoutEffect(() => { const n = tools.current?.offsetWidth ?? 0; if (n && n !== barW) setBarW(n); });

  const more = lifted && long && !(lit && whole > 0.5) && spot.y - h / 2 + h > g.read.y + g.read.h + 14;
  const invite = lifted && !lit && g.phone && !cameCloser.value && !near && s < 0.8;

  const sh = shadow(pose.x, pose.y, g, lifted ? 20 : 6);
  const bx = g.phone ? g.vw / 2 : Math.max(barW / 2 + 6, Math.min(pose.x, g.vw - barW / 2 - 6));
  const by = Math.min(pose.y + (m.height * pose.s) / 2 + 8, g.vh - (g.phone ? 60 + 54 : 50));
  const light = { '--px': `${(g.lamp.x - (pose.x - (m.width * pose.s) / 2)) / pose.s}px`, '--py': `${(g.lamp.y - (pose.y - (m.height * pose.s) / 2)) / pose.s}px` } as Record<string, string>;

  return (
    <div
      ref={root} role="dialog" aria-label={m.title} data-held={id}
      class={`held ${drag ? 'drag' : ''} ${g.phone && !long && !near ? 'zoomable' : ''} ${lit ? 'lit' : ''} ${goodbye ? 'bye' : ''} ${lampOn.value ? '' : 'dark'}`}
      style={px({ zIndex: 10 + depth, ...light })}
      onKeyDown={keys}
    >
      <div class="held-dim" style={px({ width: g.vw, height: g.vh, '--lx': `${g.lamp.x}px`, '--ly': `${g.lamp.y}px` })} />
      <div class="held-glow" style={px({ width: m.width, height: m.height, marginLeft: -m.width / 2, marginTop: -m.height / 2, transform: css(pose) })} />
      <div class={`held-sheet ${drag && overForm.value ? 'tiny' : ''}`} style={px({ width: m.width, height: m.height, marginLeft: -m.width / 2, marginTop: -m.height / 2, transform: css(pose) })}
        onWheel={wheel} onPointerDown={down} onPointerMove={dragTo} onPointerUp={up} onPointerCancel={cancel}>
        <div class="held-shadow" style={px({ transform: `translate(${sh.x / pose.s}px,${sh.y / pose.s}px)` })}><i class={turns ? (turns % 2 ? 'spin-a' : 'spin-b') : ''} /></div>
        <div class={`turner ${side}`}>
          <div class="face front" aria-hidden={side !== 'front'}>
            <PaperView id={id} side="front" />
            {lit && <div class="through"><PaperView id={id} side="lit" /></div>}
            <div class="on-paper" style={{ clipPath: cut.front }} />
          </div>
          <div class="face back" aria-hidden={side !== 'back'}><PaperView id={id} side="back" /><div class="on-paper" style={{ clipPath: cut.back }} /></div>
        </div>
      </div>
      {long && <div class="more-shade" style={px({ width: w, transform: `translate(${pose.x - w / 2}px,${g.vh - (g.phone ? 166 : 98)}px)`, opacity: more ? 1 : 0 })} />}
      <div ref={tools} class="hand" style={px({ transform: `translate(${bx}px,${by}px) translateX(-50%)`, opacity: lifted && !(drag && overForm.value) ? 1 : 0 })} role="toolbar" aria-label={`With this paper: ${m.title}`}>
        {!g.phone && long && !(lit && whole > 0.5) && <button type="button" class="down" aria-disabled={!more} onClick={() => { if (more) push(-g.read.h * 0.75); }}>More below<svg viewBox="0 0 16 10" aria-hidden="true"><path d="M2 2l6 6 6-6" /></svg></button>}
        <button ref={bar} type="button" onClick={hold} aria-pressed={lit}>{lit ? 'Take it down' : 'Hold to the light'}</button>
        <button type="button" onClick={turn}>Turn over</button>
        {openBox.value && <button type="button" class={wantsPaper() ? 'main' : ''} onClick={attach}>Attach this paper</button>}
        <button type="button" onClick={() => putBack(id)}>Put back</button>
      </div>
      {g.phone && (long || !cameCloser.value) && (
        <button type="button" class="more" tabIndex={more ? 0 : -1} aria-hidden={!more && !invite} style={px({ transform: `translate(${bx}px,${g.vh - 164}px) translateX(-50%)`, opacity: more || invite ? 1 : 0, pointerEvents: more || invite ? 'auto' : 'none' })}
          onClick={() => (more ? push(-g.read.h * 0.75) : closer())}>
          {more ? <>More below<svg viewBox="0 0 16 10" aria-hidden="true"><path d="M2 2l6 6 6-6" /></svg></> : 'Tap the paper to come closer'}
        </button>
      )}
    </div>
  );
}

export function Hands() {
  /* Order in the page stays the same, so nothing blinks when a paper comes to the top. */
  return <div class="hands">{papers.value.filter((p) => openPapers.value.includes(p)).map((p) => <Held key={p} id={p} />)}</div>;
}
