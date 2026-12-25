import { signal } from '@preact/signals';

export interface Rect { x: number; y: number; w: number; h: number }
export interface Geo {
  vw: number; vh: number; phone: boolean;
  /** Width of the whole scene. When it is wider than the window, the player leans. */
  W: number; lean: number;
  deskY: number;
  monitor: Rect; screen: Rect; form: Rect; tube: Rect;
  /** Where small papers lie, and where an opened one is read. */
  pile: Rect; read: Rect; thumb: number;
  /** The bulb. */
  lamp: { x: number; y: number; s: number };
}

const clamp = (a: number, v: number, b: number) => Math.max(a, Math.min(v, b));
export const TABS_H = 60;

export function measure(vw: number, vh: number): Geo {
  if (vw < 900 || vh < 520) {
    const h = vh - TABS_H;
    const deskY = clamp(96, h * 0.2, 150);
    const wide = Math.min(vw, 760);
    const x0 = Math.round((vw - wide) / 2);
    return {
      vw, vh, phone: true, W: vw, lean: 0, deskY,
      monitor: { x: 0, y: 0, w: vw, h },
      screen: { x: 8, y: 62, w: vw - 16, h: h - 62 - 8 },
      tube: { x: x0, y: 0, w: wide, h: deskY },
      form: { x: x0 + 8, y: deskY + 6, w: wide - 16, h: h - deskY - 12 },
      pile: { x: 14, y: deskY + 66, w: vw - 28, h: h - deskY - 80 },
      read: { x: 6, y: 8, w: vw - 12, h: h - 70 },
      thumb: clamp(84, vw * 0.26, 130),
      lamp: { x: Math.round(vw * 0.4), y: Math.round(deskY * 0.75), s: 0.72 },
    };
  }
  const F = Math.round(clamp(312, vw * 0.2, 430));
  const M = Math.round(clamp(670, vw * 0.485, 1040));
  /* Wide enough to read a paper beside the whole monitor; a strip of the form stays in sight. */
  const L = Math.max(vw - M - F, Math.min(654, vw - M - 44));
  const W = L + M + F;
  const lean = W - vw;
  const deskY = Math.round(clamp(140, vh * 0.2, 230));
  const mh = Math.round(Math.min(vh - 14 - 32, Math.max(M * 0.95, 640)));
  const monitor = { x: L + 8, y: 14, w: M - 16, h: mh };
  const formY = deskY + 20;
  const pile = { x: lean + 14, y: deskY + 74, w: L - lean - 22, h: vh - deskY - 74 - 12 };
  return {
    vw, vh, phone: false, W, lean, deskY, monitor,
    screen: { x: monitor.x + 22, y: monitor.y + 58, w: monitor.w - 44, h: mh - 58 - 48 },
    tube: { x: L + M, y: 0, w: F, h: deskY },
    form: { x: L + M + 4, y: formY, w: F - 16, h: Math.min(vh - formY - 12, 780) },
    pile,
    read: { x: 8, y: 10, w: L - 14, h: vh - 10 - 62 },
    thumb: Math.round(clamp(100, Math.sqrt((pile.w * pile.h * 1.5) / 22), 158)),
    lamp: { x: L - Math.round(clamp(176, (L - lean) * 0.5, 300)), y: Math.round(deskY * 0.72), s: clamp(0.78, vh / 900, 1.2) },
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
