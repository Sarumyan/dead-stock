// Small drawings. A confident silhouette beats a fussy one.
import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';
type P = { size?: number; class?: string };
const deg = Math.PI / 180;

/** The firm's mark: a desk lamp. */
export const LampMark = ({ size = 46, class: c }: P) => (
  <svg class={c} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" fill="currentColor">
    <path d="M7 24C8 11 15 5 24 5S40 11 41 24Z" /><path d="M22.500 26h3v14h-3z" /><path d="M13 43c0-3 5-4.500 11-4.500S35 40 35 43Z" /><path d="M31 26v7" stroke="currentColor" stroke-width="1.200" /><circle cx="31" cy="34.500" r="1.700" />
  </svg>
);

/** A block arrow from 90s clip art, pointing up. */
const Arrow = ({ fill, t }: { fill: string; t: string }) => (
  <g transform={t}><path d="M-11 0L-11 -40L-25 -40L0 -72L25 -40L11 -40L11 0Z" fill="#8a8f98" transform="translate(4 4)" /><path d="M-11 0L-11 -40L-25 -40L0 -72L25 -40L11 -40L11 0Z" fill={fill} stroke="#111" stroke-width="2.200" stroke-linejoin="round" /></g>
);
export function Sunrise({ size = 170 }: P) {
  const id = useId();
  return (
    <svg width={size} height={size * 0.62} viewBox="0 0 200 124" role="img" aria-label="Logo: a sunrise made of three clip-art arrows">
      <defs>
        <linearGradient id={id + 'a'} x2="0" y2="1"><stop offset="0" stop-color="#fff100" /><stop offset="1" stop-color="#ff7a00" /></linearGradient>
        <linearGradient id={id + 'b'} x2="0" y2="1"><stop offset="0" stop-color="#ff9a00" /><stop offset="1" stop-color="#e3127c" /></linearGradient>
        <radialGradient id={id + 's'} cy="1" r="1"><stop offset="0" stop-color="#fffbd0" /><stop offset="1" stop-color="#ffb000" /></radialGradient>
      </defs>
      <Arrow fill={`url(#${id}b)`} t="translate(70 86) rotate(-52)" /><Arrow fill={`url(#${id}b)`} t="translate(130 86) rotate(52)" /><Arrow fill={`url(#${id}a)`} t="translate(100 78)" />
      <path d="M54 106A46 46 0 0 1 146 106Z" fill={`url(#${id}s)`} stroke="#111" stroke-width="2.200" />
      <path d="M10 108Q55 98 100 108T190 108L190 114Q145 104 100 114T10 114Z" fill="#00a0a8" />
    </svg>
  );
}

/** Two arrows chasing each other, going nowhere. */
export function ChasingArrows({ size = 170 }: P) {
  const id = useId(), pt = (r: number, a: number) => `${(100 + r * Math.cos(a * deg)).toFixed(1)} ${(100 + r * Math.sin(a * deg)).toFixed(1)}`;
  const one = `M${pt(76, 200)}A76 76 0 0 1 ${pt(76, 322)}L${pt(96, 322)}L${pt(62, 356)}L${pt(28, 322)}L${pt(48, 322)}A48 48 0 0 0 ${pt(48, 200)}Z`;
  return (
    <svg width={size} height={size} viewBox="0 0 208 208" role="img" aria-label="Clip art: two arrows chasing each other">
      <defs><linearGradient id={id + 'a'}><stop offset="0" stop-color="#00e0e0" /><stop offset="1" stop-color="#0037c8" /></linearGradient><linearGradient id={id + 'b'}><stop offset="0" stop-color="#e3127c" /><stop offset="1" stop-color="#ffd000" /></linearGradient></defs>
      <g fill="#7d8794" transform="translate(6 6)"><path d={one} /><path d={one} transform="rotate(180 100 100)" /></g>
      <g stroke="#111" stroke-width="2.600" stroke-linejoin="round"><path d={one} fill={`url(#${id}a)`} /><path d={one} fill={`url(#${id}b)`} transform="rotate(180 100 100)" /></g>
    </svg>
  );
}

/** Copperplate thistle for a firm that has not changed since 1811. */
export function Thistle({ size = 96, class: c }: P) {
  const spikes = []; for (let i = -8; i <= 8; i++) { const a = i * 8.5 * deg, l = 45 - Math.abs(i) * 1.1; spikes.push(<path d={`M${(60 + i * 1.9).toFixed(1)} 48Q${(60 + i * 2.4).toFixed(1)} 32 ${(60 + Math.sin(a) * l).toFixed(1)} ${(50 - Math.cos(a) * l).toFixed(1)}`} />); }
  const scales = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 6 - (r % 2); i++) { const x = 38 + i * 9 + (r % 2) * 4.5, y = 53 + r * 7; if (Math.hypot((x - 60) / 25, (y - 67) / 19) < 1) scales.push(<path d={`M${x - 4.5} ${y}q4.500 9 9 0M${x} ${y + 4.5}v3.500`} />); }
  const leaf = 'M60 116C52 104 46 106 40 96C38 104 34 104 26 94C26 102 20 102 10 92C14 106 20 108 16 114C26 112 28 118 26 124C36 118 42 124 60 122';
  const vein = 'M58 118C44 112 30 106 15 97M44 111l-3-9M32 106l-4-7M40 110l-8 6';
  return (
    <svg class={c} width={size} height={size * 1.25} viewBox="0 0 120 150" fill="none" stroke="currentColor" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {spikes}<path d="M36 50C32 62 36 82 60 88C84 82 88 62 84 50C76 45 44 45 36 50Z" stroke-width="1.800" />{scales}
      <path d="M58.500 88C59 108 58 128 54 148M62 88C62.500 108 61 130 57 148" /><path d={leaf} stroke-width="1.700" /><path d={vein} />
      <g transform="translate(120 4) scale(-1 1)"><path d={leaf} stroke-width="1.700" /><path d={vein} /></g>
    </svg>
  );
}

export const Key = ({ size = 120, class: c }: P) => (
  <svg class={c} width={size} height={size * 0.4} viewBox="0 0 150 60" aria-hidden="true" fill="currentColor">
    <path fill-rule="evenodd" d="M30 4C12 4 3 16 3 30S12 56 30 56C44 56 53 48 56 37L112 37L112 54L121 54L121 45L128 45L128 54L140 54L140 37C146 37 147 34 147 30S146 23 140 23L56 23C53 12 44 4 30 4ZM30 15C39 15 45 21 45 30S39 45 30 45S15 39 15 30S21 15 30 15Z" /><path d="M62 18h5v24h-5zM71 18h3v24h-3z" />
  </svg>
);

export function PawPrint({ size = 250, class: c }: P) {
  return (
    <svg class={`pp-mud ${c ?? ''}`} width={size} height={size} viewBox="0 0 200 200" role="img" aria-label="A muddy paw print" fill="#6b4a2c">
      <path d="M100 98C124 96 136 118 150 132C164 148 156 172 136 172C122 172 114 166 100 166S78 172 64 172C44 172 36 148 50 132C64 118 76 96 100 98Z" />
      <ellipse cx="42" cy="98" rx="17" ry="25" transform="rotate(-24 42 98)" /><ellipse cx="78" cy="58" rx="18" ry="28" transform="rotate(-7 78 58)" /><ellipse cx="123" cy="58" rx="18" ry="28" transform="rotate(7 123 58)" /><ellipse cx="159" cy="98" rx="17" ry="25" transform="rotate(24 159 98)" />
      <path d="M30 72l-5-13 10 8zM74 28l1-14 7 13zM120 27l6-13 2 14zM166 72l10-11-3 14z" />
      <g opacity=".75"><circle cx="180" cy="150" r="4" /><circle cx="188" cy="163" r="2.200" /><circle cx="20" cy="150" r="2.800" /><circle cx="103" cy="188" r="3.200" /><circle cx="171" cy="40" r="2.400" /><circle cx="48" cy="26" r="2" /></g>
    </svg>
  );
}

/** Pressed since November: a harebell, a little see-through, with its ghost on the page. */
export function PressedFlower({ size = 150, class: c }: P) {
  const bell = 'M0 0C-13 5 -17 20 -20 36L-11 31L-6 43L0 33L7 43L11 31L20 35C17 20 13 5 0 0Z';
  const flower = (t: string, o: number) => <g transform={t} opacity={o}><path d={bell} fill="#837d9f" /><path d="M0 3L-6 40M0 3L7 40M0 3V32M0 3L-14 30M0 3L14 30" stroke="#554f78" stroke-width=".9" fill="none" /><path d="M-7 3L0 -5L7 3L3 2L0 8L-3 2Z" fill="#6d7347" /></g>;
  return (
    <svg class={c} width={size} height={size * 1.5} viewBox="0 0 160 240" role="img" aria-label="A pressed flower, a harebell">
      <ellipse cx="86" cy="96" rx="58" ry="74" fill="#a08c4c" opacity=".13" /><ellipse cx="84" cy="80" rx="40" ry="46" fill="#a08c4c" opacity=".12" />
      <g fill="none" stroke="#6d7347" stroke-linecap="round"><path d="M70 234C76 180 92 130 84 78C80 54 66 38 50 36" stroke-width="2.400" /><path d="M86 120C96 96 110 84 122 88" stroke-width="1.800" /><path d="M85 88C90 62 96 48 98 40" stroke-width="1.800" /></g>
      <path d="M80 160C60 154 44 140 36 122C56 126 74 140 81 156ZM78 184C98 180 118 166 128 146C106 150 86 166 78 180Z" fill="#80805a" opacity=".85" /><path d="M80 158L42 126M78 182L122 150" stroke="#555b34" stroke-width=".8" />
      {flower('translate(50 38) rotate(24)', .9)}{flower('translate(122 90) rotate(-22)', .82)}{flower('translate(98 42) rotate(172) scale(.8)', .75)}
    </svg>
  );
}

/** Drawn with great care by a man with plenty of night. */
export function Owl({ size = 300, class: c }: P) {
  const id = useId(), feathers = [], rays = [];
  for (let r = 0; r < 9; r++) for (let i = 0; i < 9; i++) { const x = 92 + i * 17 + (r % 2) * 8.5, y = 188 + r * 14; feathers.push(<path d={`M${x - 8} ${y}q8 ${15 + (i * r) % 3} 16 0M${x} ${y + 3}v5`} />); }
  for (const cx of [121, 199]) for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, l = 38 + (i * 7) % 4; rays.push(<path d={`M${(cx + Math.cos(a) * 25).toFixed(1)} ${(132 + Math.sin(a) * 25).toFixed(1)}L${(cx + Math.cos(a) * l).toFixed(1)} ${(132 + Math.sin(a) * l).toFixed(1)}`} />); }
  const wing = 'M70 164C44 214 56 284 100 316C116 266 104 204 70 164Z', wl = 'M68 196Q88 210 104 238M62 220Q86 234 105 260M62 246Q86 258 104 280M70 272Q88 282 101 298';
  const foot = (x: number) => <path d={`M${x - 13} 336C${x - 16} 322 ${x - 6} 320 ${x - 5} 334C${x - 4} 320 ${x + 5} 320 ${x + 5} 334C${x + 6} 320 ${x + 16} 322 ${x + 13} 336`} fill="var(--pp-sheet)" />;
  return (
    <svg class={`pp-pencil ${c ?? ''}`} width={size} height={size * 1.22} viewBox="0 0 320 390" role="img" aria-label="A careful pencil drawing of an owl on a branch" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">
      <clipPath id={id}><path d="M160 182C120 178 104 200 106 240C108 290 134 326 160 328C186 326 212 290 214 240C216 200 200 178 160 182Z" /></clipPath>
      <path d="M88 92C78 70 74 50 72 28C92 34 112 46 126 60C148 52 172 52 194 60C208 46 228 34 248 28C246 50 242 70 232 92C250 120 256 150 254 184C250 260 214 330 160 332C106 330 70 260 66 184C64 150 70 120 88 92Z" stroke-width="3" />
      <path d="M80 40L98 76M86 42L108 70M240 40L222 76M234 42L212 70" stroke-width="1.500" />
      <g stroke-width="1.300">{rays}</g><circle cx="121" cy="132" r="42" /><circle cx="199" cy="132" r="42" /><circle cx="121" cy="132" r="22" stroke-width="3" /><circle cx="199" cy="132" r="22" stroke-width="3" />
      <circle cx="122" cy="133" r="13" fill="currentColor" /><circle cx="198" cy="133" r="13" fill="currentColor" /><circle cx="117" cy="128" r="4" fill="#fff" stroke="none" /><circle cx="193" cy="128" r="4" fill="#fff" stroke="none" />
      <path d="M160 142C152 150 151 162 160 178C169 162 168 150 160 142Z" fill="currentColor" fill-opacity=".45" stroke-width="2.600" /><path d="M160 62V112M152 64Q154 92 157 112M168 64Q166 92 163 112" stroke-width="1.500" />
      <g clip-path={`url(#${id})`} stroke-width="1.500">{feathers}</g>
      <g><path d={wing} fill="var(--pp-sheet)" stroke-width="2.600" /><path d={wl} stroke-width="1.700" /><g transform="translate(320 0) scale(-1 1)"><path d={wing} fill="var(--pp-sheet)" stroke-width="2.600" /><path d={wl} stroke-width="1.700" /></g></g>
      <path d="M10 346C70 334 120 340 160 336S260 328 312 338M12 362C80 352 130 358 170 354S260 348 310 354M262 330C274 312 286 306 300 304M40 344C34 330 24 322 16 320" stroke-width="2.600" /><path d="M50 350q30-5 50-2M130 347q30 2 60-2M220 342q30-4 60 0" stroke-width="1.300" />
      <path d="M300 304C292 290 298 278 308 272C314 286 312 298 300 304ZM16 320C6 312 6 300 10 292C20 300 22 312 16 320Z" />{foot(136)}{foot(184)}
      <g stroke-width="1.200" opacity=".8"><path d="M232 210l12-10M230 224l18-14M228 238l20-16M225 252l19-15M221 266l17-14M216 280l16-13" /></g>
    </svg>
  );
}

/** Viktor cannot help it. */
export function LeafLamp({ size = 300, class: c }: P) {
  const leaf = 'M0 0C10 -22 38 -34 70 -26C56 -2 28 10 0 0Z', vein = 'M0 0C22 -8 44 -18 66 -25M18 -7L24 -21M32 -12L42 -26M24 -9L36 -2M38 -15L52 -10';
  return (
    <svg class={`pp-pencil ${c ?? ''}`} width={size} height={size * 1.3} viewBox="0 0 320 416" role="img" aria-label="A pencil sketch of a lamp with leaves" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">
      <g stroke-width="1" opacity=".55"><path d="M150 20V402M60 376H262M206 84L206 300M100 172H296" stroke-dasharray="14 5" /></g>
      <path d="M94 376C96 358 122 350 150 350S204 358 206 376ZM90 377H211M92 383H208" stroke-width="2.800" /><path d="M112 370q8-8 24-10" stroke-width="1.300" />
      <path d="M146 350C142 300 104 262 106 196C108 120 148 66 190 64C208 64 216 76 216 92M154 350C152 300 114 258 115 196C118 128 154 74 190 72C202 72 207 80 208 92" stroke-width="2.600" />
      <path d="M212 90C186 96 164 126 158 172C170 180 178 170 186 178C194 186 202 176 212 182C222 176 230 186 238 178C246 170 254 180 266 172C260 126 238 96 212 90Z" fill="var(--pp-sheet)" stroke-width="3" />
      <path d="M212 92C200 120 188 146 186 176M212 92C224 120 236 146 238 176M212 92V180M202 90C204 82 220 82 222 90" stroke-width="1.500" />
      <path d="M204 184C200 202 206 212 212 212S224 202 220 184M212 212v4" /><path d="M176 200L164 226M194 210L188 240M212 226V256M230 210L236 240M248 200L260 226" stroke-width="1.500" />
      <g transform="translate(108 236) rotate(14)"><path d={leaf} fill="var(--pp-sheet)" /><path d={vein} stroke-width="1.300" /></g>
      <g transform="translate(108 190) scale(-1 1) rotate(-6)"><path d={leaf} fill="var(--pp-sheet)" /><path d={vein} stroke-width="1.300" /></g>
      <g transform="translate(132 302) scale(-1.150 1.150) rotate(12)"><path d={leaf} fill="var(--pp-sheet)" /><path d={vein} stroke-width="1.300" /></g>
      <g transform="translate(140 98) scale(-.7 .7) rotate(30)"><path d={leaf} fill="var(--pp-sheet)" /><path d={vein} stroke-width="1.500" /></g>
      <path d="M250 366C268 366 276 356 274 344M178 353C200 340 236 346 250 366C254 372 262 376 272 376" stroke-width="1.800" />
    </svg>
  );
}

// Watermarks: plain shapes, seen only against the lamp.
const mark = (label: string, d: ComponentChildren, w = 200, vb = '0 0 100 100') => () => <svg width={w} height={w} viewBox={vb} data-mark={label} fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round">{d}</svg>;
export const Marks = {
  candle: mark('candle', <><circle cx="50" cy="50" r="46" /><path d="M42 46H58V78H42ZM32 78H68L64 86H36ZM50 46V40" /><path d="M50 36C42 30 58 24 50 14" /></>),
  umbrella: mark('umbrella', <><path d="M10 52C12 28 30 16 50 16S88 28 90 52C82 44 72 44 66 52C60 44 40 44 34 52C28 44 18 44 10 52Z" fill="currentColor" fill-opacity=".5" /><path d="M50 10V78C50 90 34 90 34 78" /></>),
  pines: mark('pines', <><path d="M50 6L88 16V50C88 74 70 88 50 95C30 88 12 74 12 50V16Z" /><path d="M50 24L63 50H56L67 66H33L44 50H37ZM50 66V76M26 40L33 54H19ZM74 40L81 54H67Z" fill="currentColor" fill-opacity=".5" /></>),
  waves: mark('waves', <><path d="M50 6L88 16V50C88 74 70 88 50 95C30 88 12 74 12 50V16Z" /><path d="M36 48C36 30 42 22 50 22S64 30 64 48ZM50 48V56" fill="currentColor" fill-opacity=".5" /><path d="M18 64q8-7 16 0t16 0t16 0t16 0M27 76q6-6 12 0t12 0t12 0t10 0" /></>),
  thistle: () => <Thistle size={210} />, lamp: () => <LampMark size={190} />, key: () => <Key size={260} />,
  crown: mark('crown', <><path d="M14 74L8 34L30 52L50 20L70 52L92 34L86 74Z" fill="currentColor" fill-opacity=".45" /><path d="M16 84H84" /><circle cx="8" cy="30" r="3.500" /><circle cx="50" cy="15" r="3.500" /><circle cx="92" cy="30" r="3.500" /></>),
  star: mark('star', <path d="M50 8L61 38L93 39L68 58L77 89L50 71L23 89L32 58L7 39L39 38Z" fill="currentColor" fill-opacity=".4" />),
  cross: mark('cross', <><circle cx="50" cy="50" r="44" /><path d="M41 22H59V41H78V59H59V78H41V59H22V41H41Z" fill="currentColor" fill-opacity=".5" /></>),
  bell: mark('bell', <><path d="M50 14C32 16 30 34 28 50C26 64 22 70 14 76H86C78 70 74 64 72 50C70 34 68 16 50 14Z" fill="currentColor" fill-opacity=".42" /><path d="M42 14C40 2 60 2 58 14M27 58H73M21 70H79" /><circle cx="50" cy="83" r="6.500" fill="currentColor" /></>, 300),
};
