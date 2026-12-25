// The mechanics of paper: outlines, holes, tears, light, stamps, dots.
import type { ComponentChildren, FunctionComponent } from 'preact';
import { useId, useMemo } from 'preact/hooks';
import type { Screen } from './screens';

export type Side = 'front' | 'back' | 'lit';

type Edge = 'cut' | { tear: number } | { perf: number };
export interface Shape {
  top?: Edge; right?: Edge; bottom?: Edge; left?: Edge;
  /** Round punch holes: centre and radius. */
  holes?: [number, number, number][];
  /** Corner radius, for cards. */
  round?: number;
  /** Somebody has chewed the bottom right corner. */
  chewed?: boolean;
  seed?: number;
}

/** Preact 11 does not add units to numbers. */
export const px = (n: number | undefined) => (n === undefined ? undefined : `${n}px`);

const random = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function edge(kind: Edge | undefined, x0: number, y0: number, x1: number, y1: number, r: () => number): [number, number][] {
  if (!kind || kind === 'cut') return [[x1, y1]];
  const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len;
  const nx = -uy, ny = ux; // points into the sheet when we walk clockwise
  const pts: [number, number][] = [];
  if ('perf' in kind) {
    const step = kind.perf, n = Math.floor(len / step);
    for (let i = 0; i < n; i++) for (const [t, d] of [[0.15, 0], [0.28, 2.2], [0.6, 2.2], [0.74, 0]] as const) {
      const s = (i + t) * step; pts.push([x0 + ux * s + nx * (d + 0.4), y0 + uy * s + ny * (d + 0.4)]);
    }
  } else {
    const a = kind.tear, p1 = r() * 6, p2 = r() * 6;
    for (let s = kind.tear * .7; s < len - kind.tear * .7; s += 2.5 + r() * 5) {
      const d = a * (0.5 + 0.3 * Math.sin(s / 47 + p1) + 0.2 * Math.sin(s / 17 + p2)) + r() * Math.min(3.5, a * 0.35);
      pts.push([x0 + ux * s + nx * d, y0 + uy * s + ny * d]);
    }
  }
  if (!('tear' in kind)) pts.push([x1, y1]);
  return pts;
}

export function outline(w: number, h: number, s: Shape, mirror: boolean): { sheet: string; torn: string } {
  const r = random(s.seed ?? 7), X = (x: number) => +(mirror ? w - x : x).toFixed(1), k = s.round ?? 0;
  let d: string, torn = '';
  if (k) {
    const q = (cx: number, cy: number, x: number, y: number) => `Q${X(cx)} ${cy} ${X(x)} ${y}`;
    d = `M${X(k)} 0L${X(w - k)} 0${q(w, 0, w, k)}`;
    d += s.chewed
      ? `L${X(w)} ${h - 58}${q(w - 13, h - 60, w - 11, h - 46)}${q(w - 24, h - 45, w - 20, h - 31)}${q(w - 35, h - 32, w - 33, h - 17)}${q(w - 50, h - 17, w - 50, h)}`
      : `L${X(w)} ${h - k}${q(w, h, w - k, h)}`;
    d += `L${X(k)} ${h}${q(0, h, 0, h - k)}L${X(0)} ${k}${q(0, 0, k, 0)}Z`;
  } else {
    const sides = ([[s.top, 0, 0, w, 0], [s.right, w, 0, w, h], [s.bottom, w, h, 0, h], [s.left, 0, h, 0, 0]] as const).map(([k, x0, y0, x1, y1]) => ({ k, pts: edge(k, x0, y0, x1, y1, r) }));
    const line = (pts: [number, number][]) => pts.map(([x, y]) => `${X(x)} ${+y.toFixed(1)}`).join('L');
    d = 'M' + sides.map((e) => line(e.pts)).join('L') + 'Z';
    torn = sides.filter(({ k }) => k && typeof k === 'object' && 'tear' in k).map((e) => 'M' + line(e.pts)).join('');
  }
  for (const [x, y, c] of s.holes ?? []) d += `M${X(x) - c} ${y}a${c} ${c} 0 1 0 ${2 * c} 0a${c} ${c} 0 1 0 ${-2 * c} 0Z`;
  return { sheet: d, torn };
}

export interface PaperDef {
  title: string; width: number; height: number;
  shape?: Shape;
  /** Sheets that are not one flat rectangle bring their own ground. */
  Ground?: FunctionComponent<{ side: Side }>;
  Front: FunctionComponent;
  Back: FunctionComponent;
  /** What only the lamp shows. */
  Mark?: FunctionComponent;
  /** The watermark in words, for screen readers. */
  mark?: string;
  /** Things lying over the edge of the sheet: tape, string. */
  Over?: FunctionComponent<{ side: Side }>;
  /** Thin enough for the front to ghost through on the back. */
  thin?: boolean;
}

export function Sheet({ id, def, side }: { id: string; def: PaperDef; side: Side }) {
  const { width: w, height: h, shape = {}, Ground, Front, Back, Mark, Over } = def;
  const back = side === 'back', lit = side === 'lit';
  const { sheet, torn } = useMemo(() => outline(w, h, shape, back), [def, back]);
  return (
    <article class={`pp pp-${id} is-${side}`} style={{ width: px(w), height: px(h) }} aria-label={`${def.title}, ${back ? 'back' : lit ? 'held to the lamp' : 'front'}`}>
      <div class="pp-sheet" style={Ground ? undefined : { clipPath: `path(evenodd, "${sheet}")` }}>
        {Ground ? <Ground side={side} /> : <div class="pp-ground" />}
        {torn && <svg class="pp-fibre" width={w} height={h} aria-hidden="true"><path d={torn} /></svg>}
        {lit && Mark && <div class="pp-mark" aria-hidden="true"><Mark /></div>}
        {lit && def.mark && <p class="pp-sr">Watermark: {def.mark}</p>}
        {lit && <div class="pp-through"><p class="pp-sr">Showing through from the back, mirrored:</p><Back /></div>}
        {back && def.thin && <div class="pp-ghost" aria-hidden="true"><Front /></div>}
        <div class="pp-ink">{back ? <Back /> : <Front />}</div>
        {(shape.holes?.length ?? 0) > 0 && (
          <svg class="pp-holes" width={w} height={h} aria-hidden="true">
            {shape.holes!.map(([x, y, r]) => <circle cx={back ? w - x : x} cy={y} r={r + 0.7} />)}
          </svg>
        )}
      </div>
      {Over && <Over side={side} />}
    </article>
  );
}

/** A drawn photograph, printed in dots. */
export function Halftone({ screen, alt, class: cls }: { screen: Screen; alt: string; class?: string }) {
  const levels = useMemo(() => {
    const by = new Map<number, string>(), { cols, pitch: p, dots } = screen;
    for (let i = 0; i < dots.length; i++) {
      const k = dots.charCodeAt(i) - 97; if (!k) continue;
      const r = Math.floor(i / cols), q = i % cols;
      by.set(k, (by.get(k) ?? '') + `M${((q + (r % 2) / 2 + 0.25) * p).toFixed(1)} ${((r + 0.5) * p / 2).toFixed(1)}h0`);
    }
    return [...by];
  }, [screen]);
  return (
    <svg class={`pp-halftone ${cls ?? ''}`} viewBox={`0 0 ${screen.w} ${screen.h}`} role="img" aria-label={alt}>
      {levels.map(([k, d]) => <path d={d} stroke-width={(screen.pitch * 1.02 * Math.sqrt(k / 25)).toFixed(2)} />)}
    </svg>
  );
}

/** Typing from a machine with a tired letter: it sits low and its bowl is clogged. */
export function Typed({ children, tired = 'e' }: { children: string; tired?: string }) {
  const out: ComponentChildren[] = []; let run = '', n = 0;
  for (const c of children) {
    if (tired.includes(c)) { out.push(run, <i class={`pp-low pp-low${n++ % 3}`}>{c}</i>); run = ''; } else run += c;
  }
  return <>{out}{run}</>;
}

/** A round rubber stamp, never pressed quite flat. */
export function RoundStamp({ ring, size = 132, turn = -12, children, class: cls, start = 28 }: {
  ring: string; size?: number; turn?: number; start?: number; class?: string; children?: ComponentChildren;
}) {
  const id = useId();
  return (
    <svg class={`pp-stamp ${cls ?? ''}`} width={size} height={size} viewBox="0 0 132 132" style={{ rotate: `${turn}deg` }} aria-hidden="true">
      <circle cx="66" cy="66" r="62" fill="none" stroke="currentColor" stroke-width="3.2" />
      <circle cx="66" cy="66" r="40" fill="none" stroke="currentColor" stroke-width="1.4" />
      <path id={id} d="M66 113a47 47 0 1 1 .1 0" fill="none" />
      <text class="pp-ring" fill="currentColor"><textPath href={`#${id}`} startOffset={start} textLength={262 - start} lengthAdjust="spacing">{ring}</textPath></text>
      <path d="M66 107.500l2 4.300 4.700.5-3.500 3.200 1 4.600-4.200-2.300-4.200 2.300 1-4.600-3.500-3.200 4.700-.5z" fill="currentColor" />
      {children}
    </svg>
  );
}

export const Staple = ({ x, y, turn = -24, rust = true }: { x: number; y: number; turn?: number; rust?: boolean }) => (
  <svg class="pp-abs" style={{ left: px(x), top: px(y), rotate: `${turn}deg` }} width="40" height="18" viewBox="0 0 40 18" aria-hidden="true">
    {rust && <><ellipse cx="6" cy="10" rx="6" ry="4.500" fill="#a4501c" opacity=".32" /><ellipse cx="34" cy="10" rx="5" ry="4" fill="#a4501c" opacity=".38" /></>}
    <path d="M6 9.500H34" stroke="#3d4347" stroke-width="3" stroke-linecap="round" opacity=".35" transform="translate(.6 1.700)" />
    <path d="M6 9H34" stroke="#858d92" stroke-width="2.600" stroke-linecap="round" /><path d="M7 8.300H33" stroke="#e8edef" stroke-width=".9" stroke-linecap="round" />
  </svg>
);

export const Fold = ({ y, x }: { y?: number; x?: number }) => <div class={`pp-fold ${x === undefined ? 'is-h' : 'is-v'}`} style={{ top: px(y), left: px(x) }} aria-hidden="true" />;

export const At = ({ x, y, r, w, children, class: cls }: { x: number; y: number; r?: number; w?: number; class?: string; children?: ComponentChildren }) =>
  <div class={`pp-abs ${cls ?? ''}`} style={{ left: px(x), top: px(y), width: px(w), rotate: r ? `${r}deg` : undefined }}>{children}</div>;
