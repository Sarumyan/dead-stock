import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { attachPaper, lampOn, openPaper, openPapers, papers, sawBack, seenPapers } from '../state';
import type { PaperId } from '../types';
import { PAPER_META, PaperView } from '../papers';
import { sound } from '../audio/sound';
import { falling, lean, leaving, openBox, putBack, switchLamp } from './flow';
import { geo, still, type Geo, px } from './geo';

/* Where each paper lies, in the pile's own measure (0..1), and how it is turned.
   The first six are spread out; later ones land between them. */
const PLACE: Record<PaperId, [number, number, number]> = {
  cover: [0.03, 0.03, -5], claim: [0.92, 0.0, 4],
  police: [0.52, 0.24, -3], appointment: [0.0, 0.5, 3],
  statements: [0.95, 0.46, -4], licence: [0.42, 0.63, 6],
  murray: [0.46, 0.0, 3], scale: [0.98, 0.72, -9], fairclaim: [0.0, 0.27, -7], clipping: [0.72, 0.86, 8],
  register: [0.72, 0.13, -2], notice: [0.22, 0.4, 5], deskcard: [0.02, 0.76, -6],
  watchman: [0.68, 0.6, -5], locksmith: [0.2, 0.16, 7], hospital: [0.24, 0.92, -3],
  letter: [0.55, 0.42, 2], parcel: [0.4, 0.3, -2],
};

interface Pose { x: number; y: number; s: number; r: number }
function lying(p: PaperId, g: Geo): Pose {
  const m = PAPER_META[p];
  const [u, v, r] = PLACE[p];
  const s = g.thumb / Math.max(m.width, m.height * 0.74);
  const w = m.width * s, h = m.height * s;
  return { x: g.pile.x + w / 2 + u * (g.pile.w - w), y: g.pile.y + h / 2 + v * (g.pile.h - h), s, r };
}
const css = (p: Pose) => `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.r}deg) scale(${p.s.toFixed(4)})`;
/** Shadows fall away from the bulb. */
function shadow(x: number, y: number, g: Geo, height: number) {
  const dx = x - g.lamp.x, dy = y - g.lamp.y;
  const d = Math.hypot(dx, dy) || 1;
  const k = height * (0.5 + Math.min(d / 700, 1.4));
  return { x: (dx / d) * k, y: (dy / d) * k };
}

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
  const from = `translate(${g.tube.x + g.tube.w / 2 - at.x}px, ${40 - at.y}px) rotate(50deg) scale(.5)`;
  return (
    <button
      type="button" data-paper={id}
      class={`small ${isNew ? 'new' : ''} ${up ? 'up' : ''} ${inAir ? 'air' : ''}`}
      style={px({ left: at.x - w / 2, top: at.y - h / 2, width: w, height: h, zIndex: order + (isNew ? 40 : 0), '--from': from, '--r': `${at.r}deg`, '--sx': `${sh.x}px`, '--sy': `${sh.y}px`, '--wait': `${order * 0.09}s` })}
      aria-label={`${m.title}${isNew ? ', not read yet' : ''}`} aria-expanded={up}
      onClick={() => { if (!up) { sound.play('paper'); openPaper(id); lean.value = 'left'; } }}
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

/* ---------- a paper in the hand ---------- */
type Side = 'front' | 'back';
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
  const [, bump] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLButtonElement>(null);
  const grip = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null);

  /* A long letter is not made small to fit. It hangs over the edge and is pushed up while reading. */
  const wide = (g.read.w - 6) / m.width, high = g.read.h / m.height;
  const s = Math.min(wide, high < 0.86 ? Math.min(0.98, wide) : high, g.vw > 1700 ? 1.3 : 1.12);
  const long = m.height * s > g.read.h + 4;
  const w = m.width * s, h = m.height * s;
  const slot = useRef(0);
  if (!spots.has(id)) {
    slot.current = Math.max(0, depth);
    const roomX = Math.max(0, g.read.w - w), roomY = Math.max(0, g.read.h - h);
    const n = slot.current % 4;
    spots.set(id, { x: g.read.x + w / 2 + roomX * 0.5 + (n * 22) * (n % 2 ? 1 : -1), y: g.read.y + h / 2 + (long ? 0 : Math.min(roomY * 0.5 + n * 14, roomY + 8)) });
  }
  const spot = spots.get(id)!;
  const start = lying(id, g);
  let pose: Pose = { x: spot.x, y: spot.y, s, r: 0 };
  if (lit) pose = { x: Math.max(w / 2 + 6, Math.min(g.lamp.x, g.phone ? g.vw : g.read.x + g.read.w - w / 2 + 4)), y: Math.max(h / 2 + g.read.y, g.lamp.y + h * 0.24), s, r: 0 };
  if (!ready || goodbye === 'desk') pose = start;
  if (goodbye === 'form') pose = { x: g.form.x + g.form.w / 2, y: g.form.y + g.form.h * 0.7, s: start.s, r: 6 };
  const lifted = ready && !goodbye;

  useLayoutEffect(() => {
    if (ready) return;
    const f = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => cancelAnimationFrame(f);
  }, []);
  useEffect(() => {
    bar.current?.focus({ preventScroll: true });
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
    setSide(side === 'front' ? 'back' : 'front');
  };
  const attach = () => {
    const v = attachPaper(id);
    if (v?.ok) putBack(id, 'form');
  };

  const move = (x: number, y: number) => {
    const g2 = geo.value;
    spots.set(id, { x: Math.max(60 - w / 2 + 40, Math.min(x, g2.W + w / 2 - 120)), y: long ? Math.max(g2.read.y + g2.read.h - h / 2 - 8, Math.min(y, g2.vh + h / 2 - 150)) : Math.max(h / 2 - 40, Math.min(y, g2.vh + h / 2 - 150)) });
    bump((n) => n + 1);
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    if (!top) openPaper(id);
    lean.value = 'left';
    if (lit || (g.phone && !long)) return;
    grip.current = { x: e.clientX, y: e.clientY, px: spot.x, py: spot.y, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const dragTo = (e: PointerEvent) => {
    const a = grip.current;
    if (!a) return;
    const dx = e.clientX - a.x, dy = e.clientY - a.y;
    if (!a.moved && Math.hypot(dx, dy) < 5) return;
    if (!a.moved) { a.moved = true; setDrag(true); }
    move(a.px + dx, a.py + dy);
  };
  const up = () => { grip.current = null; setDrag(false); };
  const keys = (e: KeyboardEvent) => {
    const step: Record<string, [number, number]> = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] };
    if (long && !lit && /^(Arrow|Page)(Up|Down)$/.test(e.key)) {
      e.preventDefault();
      move(spot.x, spot.y + (e.key.endsWith('Down') ? -1 : 1) * (e.key[0] === 'P' ? g.read.h * 0.7 : 70));
    } else if (step[e.key] && !lit) { e.preventDefault(); move(spot.x + step[e.key][0], spot.y + step[e.key][1]); }
  };

  const wheel = (e: WheelEvent) => { if (long && !lit) move(spot.x, Math.min(spot.y - e.deltaY, Math.max(spot.y, g.read.y + h / 2))); };

  const sh = shadow(pose.x, pose.y, g, lifted ? 20 : 6);
  const bx = g.phone ? g.vw / 2 : Math.max(230, Math.min(pose.x, g.W - 230));
  const by = Math.min(pose.y + h / 2 + 8, g.vh - (g.phone ? 60 + 54 : 54));
  const light = { '--px': `${(g.lamp.x - (pose.x - w / 2)) / s}px`, '--py': `${(g.lamp.y - (pose.y - h / 2)) / s}px` } as Record<string, string>;

  return (
    <div
      ref={root} role="dialog" aria-label={m.title} data-held={id}
      class={`held ${drag ? 'drag' : ''} ${g.phone && !long ? 'zoomable' : ''} ${lit ? 'lit' : ''} ${goodbye ? 'bye' : ''} ${lampOn.value ? '' : 'dark'}`}
      style={px({ zIndex: 10 + depth, ...light })}
      onKeyDown={keys}
      onFocusIn={() => { if (!goodbye) lean.value = 'left'; }}
    >
      <div class="held-sheet" style={px({ width: m.width, height: m.height, marginLeft: -m.width / 2, marginTop: -m.height / 2, transform: css(pose) })}
        onWheel={wheel} onPointerDown={down} onPointerMove={dragTo} onPointerUp={up} onPointerCancel={up}>
        <div class="held-shadow" style={px({ transform: `translate(${sh.x / pose.s}px,${sh.y / pose.s}px)` })} />
        <div class={`turner ${side}`}>
          <div class="face front" aria-hidden={side !== 'front'}>
            <PaperView id={id} side="front" />
            {lit && <div class="through"><PaperView id={id} side="lit" /></div>}
            <div class="on-paper" style={{ clipPath: cut.front }} /><div class="hot" style={{ clipPath: cut.front }} />
          </div>
          <div class="face back" aria-hidden={side !== 'back'}><PaperView id={id} side="back" /><div class="on-paper" style={{ clipPath: cut.back }} /></div>
        </div>
      </div>
      <div class="hand" style={px({ transform: `translate(${bx}px,${by}px) translateX(-50%)`, opacity: lifted ? 1 : 0 })} role="toolbar" aria-label={`With this paper: ${m.title}`}>
        <button ref={bar} type="button" onClick={hold} aria-pressed={lit}>{lit ? 'Take it down' : 'Hold to the light'}</button>
        <button type="button" onClick={turn}>Turn over</button>
        {openBox.value && <button type="button" class="main" onClick={attach}>Attach to Form 9</button>}
        <button type="button" onClick={() => putBack(id)}>Put back</button>
      </div>
    </div>
  );
}

export function Hands() {
  /* Order in the page stays the same, so nothing blinks when a paper comes to the top. */
  return <div class="hands">{papers.value.filter((p) => openPapers.value.includes(p)).map((p) => <Held key={p} id={p} />)}</div>;
}
