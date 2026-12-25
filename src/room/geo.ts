import { signal } from '@preact/signals';

export interface Rect { x: number; y: number; w: number; h: number }
/** `top`: nothing may lie higher than this. `h` may be used up to `over` times, where one paper lies over the next. */
export interface Place extends Rect { top: number; over: number }
export interface Geo {
  vw: number; vh: number; phone: boolean;
  deskY: number;
  monitor: Rect; screen: Rect; form: Rect; tube: Rect;
  /** Where the editor begins. An open paper may cover the monitor up to here, and the question is taped from here on. */
  editorX: number;
  /** The desk to the left of the monitor. */
  pile: Rect;
  /** One place on the desk for every paper of the case, in the order in which they are given out. */
  places: Place[];
  /** Where an opened paper is read. */
  read: Rect;
  /** A paper held to the light begins here, so that the upper part of the shade looks out over it. */
  hold: number;
  /** On the window sill. */
  radio: { x: number; w: number; foot: number };
  /** The bulb. */
  lamp: { x: number; y: number; s: number };
}

const clamp = (a: number, v: number, b: number) => Math.max(a, Math.min(v, b));
export const TABS_H = 60;
export const PLACES = 18;

/** Divides the free parts of the desk into places, as large as they can be, and hands them out far from each other,
    so that the first six papers are spread out and the later ones fall between them. */
function divide(areas: Rect[]): Place[] {
  const over = (n: number) => (n > 1 ? 1.3 : 1);
  const size = (r: Rect, c: number, n: number) => Math.min((r.w / c) * 1.04 / 560, (r.h / n) * over(n) / 700);
  let best: Place[] = [], top = 0;
  const grid = (r: Rect, c: number, n: number) => Array.from({ length: c * n }, (_, i) => ({ x: r.x + (i % c) * (r.w / c), y: r.y + Math.floor(i / c) * (r.h / n), w: r.w / c, h: r.h / n, top: r.y, over: over(n) }));
  const [a, b] = areas;
  for (let c = 2; c < 8; c++) for (let n = 1; n < 9; n++) for (let k = b ? 1 : 0; k <= (b ? 8 : 0); k++) {
    if (c * n + k < PLACES) continue;
    const s = Math.min(size(a, c, n), k ? size(b, k, 1) : 9);
    if (s > top) { top = s; best = [...grid(a, c, n), ...(k ? grid(b, k, 1) : [])]; }
  }
  const out = [best[0]];
  const left = best.slice(1);
  const far = (p: Rect, q: Rect) => Math.hypot(p.x + p.w / 2 - q.x - q.w / 2, p.y + p.h / 2 - q.y - q.h / 2);
  while (left.length) {
    let at = 0, d = -1;
    left.forEach((p, i) => { const m = Math.min(...out.map((q) => far(p, q))); if (m > d + 1) { d = m; at = i; } });
    out.push(...left.splice(at, 1));
  }
  return out;
}

export function measure(vw: number, vh: number): Geo {
  if (vw < 900 || vh < 520) {
    const h = vh - TABS_H;
    const deskY = clamp(96, h * 0.2, 150);
    const wide = Math.min(vw, 760);
    const x0 = Math.round((vw - wide) / 2);
    const pile = { x: 12, y: 232, w: vw - 24, h: Math.max(200, h - 232 - 12) };
    return {
      vw, vh, phone: true, deskY, editorX: 0,
      monitor: { x: 0, y: 0, w: vw, h },
      screen: { x: 8, y: 62, w: vw - 16, h: h - 62 - 8 },
      tube: { x: x0, y: 0, w: wide, h: deskY },
      form: { x: x0 + 8, y: deskY + 6, w: wide - 16, h: h - deskY - 12 },
      pile, places: divide([pile]),
      read: { x: 6, y: 8, w: vw - 12, h: h - 70 },
      radio: { x: 10, w: 80, foot: deskY - 5 },
      lamp: { x: Math.round(vw * 0.4), y: 90, s: 0.72 }, hold: 81,
    };
  }
  const F = Math.round(clamp(312, vw * 0.2, 430));
  const M = Math.round(clamp(vw < 1000 ? 560 : 670, vw * 0.485, 1040));
  const L = vw - M - F;
  const deskY = Math.round(clamp(140, vh * 0.2, 230));
  const mh = Math.round(Math.min(vh - 14 - 32, Math.max(M * 0.95, 640)));
  const monitor = { x: L + 8, y: 14, w: M - 16, h: mh };
  const screen = { x: monitor.x + 22, y: monitor.y + 58, w: monitor.w - 44, h: mh - 58 - 48 };
  const formY = deskY + 20;
  const s = clamp(0.72, vh / 1000, 1.2);
  const lamp = { x: L - Math.round(clamp(176, L * 0.5, 300)), y: Math.round(114 * s) + 8, s };
  /* The lamp stands at the back; papers lie in front of its foot. */
  const pileY = Math.round(lamp.y + 200 * s) + 6;
  const pile = { x: 12, y: pileY, w: L - 14, h: vh - pileY - 8 };
  const under = { x: L + 14, y: monitor.y + mh + 8, w: M - 150, h: vh - monitor.y - mh - 16 };
  /* The list of tables is 212 or 236 px wide, see .dc-work. */
  const editorX = screen.x + (screen.w <= 800 ? 232 : 260);
  return {
    vw, vh, phone: false, deskY, monitor, screen, editorX, lamp,
    tube: { x: L + M, y: 0, w: F, h: deskY },
    form: { x: L + M + 4, y: formY, w: F - 16, h: Math.min(vh - formY - 12, 780) },
    pile, places: divide(under.h > 120 ? [pile, under] : [pile]),
    read: { x: 4, y: 6, w: editorX - 8, h: vh - 6 - 56 }, hold: Math.round(lamp.y - 12 * s),
    radio: { x: 5, w: clamp(62, lamp.x - 75 * s - 16, 124), foot: deskY - 5 },
  };
}

export const geo = signal<Geo>(measure(1280, 720));
export function watchWindow() {
  const read = () => { geo.value = measure(window.innerWidth, window.innerHeight); };
  read();
  window.addEventListener('resize', read);
}

export const still = signal(false);
export function watchMotion() {
  const q = window.matchMedia('(prefers-reduced-motion: reduce)');
  const read = () => { still.value = q.matches; };
  read();
  q.addEventListener('change', read);
}

/** Preact 11 does not add px to numbers. */
export function px(style: Record<string, string | number>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(style)) out[k] = typeof v === 'number' && k !== 'zIndex' && k !== 'opacity' ? `${v}px` : String(v);
  return out;
}
