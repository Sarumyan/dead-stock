// The two "photographs", drawn in full tone. screen.mjs turns them into halftone dots.
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

/** Short fur strokes that follow a direction field. */
function fur(seed, n, inside, dir, tone, len = 12, width = 1.6) {
  const r = rng(seed); let o = '';
  for (let i = 0; i < n; i++) {
    const p = inside(r); if (!p) continue;
    const [x, y] = p, a = dir(x, y) + (r() - 0.5) * 0.7, l = len * (0.6 + r() * 0.8);
    const g = tone(x, y, r);
    o += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}q${(Math.cos(a) * l * 0.5 + (r() - .5) * 3).toFixed(1)} ${(Math.sin(a) * l * 0.5).toFixed(1)} ${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)}" stroke="rgb(${g},${g},${g})" stroke-width="${width}"/>`;
  }
  return `<g fill="none" stroke-linecap="round" opacity=".55">${o}</g>`;
}
const g = (v) => `rgb(${v},${v},${v})`;

export function director() {
  const head = 'M190 70C216 62 262 70 280 112C290 142 290 182 280 210C273 232 262 244 258 268C254 306 226 328 190 328C154 328 126 306 122 268C118 244 107 232 100 210C90 182 90 142 100 112C118 70 164 62 190 70Z';
  const body = 'M12 470C14 400 44 352 96 322C116 310 124 292 126 262L254 262C256 292 264 310 284 322C336 352 366 400 368 470Z';
  const bib = 'M150 306C164 330 176 336 190 336C204 336 216 330 230 306C252 336 258 380 246 420C240 442 236 456 236 470L144 470C144 456 140 442 134 420C122 380 128 336 150 306Z';
  const inEll = (cx, cy, rx, ry) => (r) => { const a = r() * 6.283, q = Math.sqrt(r()); return [cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q]; };
  let pleats = '';
  for (let i = -1; i < 13; i++) pleats += `<rect x="${i * 34}" y="0" width="34" height="470" fill="url(#pl)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 460" width="380" height="460">
  <defs>
    <linearGradient id="pl"><stop offset="0" stop-color="${g(188)}"/><stop offset=".45" stop-color="${g(232)}"/><stop offset="1" stop-color="${g(196)}"/></linearGradient>
    <radialGradient id="hd" cx=".42" cy=".3" r=".8"><stop offset="0" stop-color="${g(186)}"/><stop offset=".55" stop-color="${g(144)}"/><stop offset="1" stop-color="${g(92)}"/></radialGradient>
    <linearGradient id="bd" x2="0" y2="1"><stop offset="0" stop-color="${g(96)}"/><stop offset=".5" stop-color="${g(140)}"/><stop offset="1" stop-color="${g(120)}"/></linearGradient>
    <radialGradient id="mz" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="${g(246)}"/><stop offset=".7" stop-color="${g(214)}"/><stop offset="1" stop-color="${g(150)}"/></radialGradient>
    <linearGradient id="er" x2="0" y2="1"><stop offset="0" stop-color="${g(76)}"/><stop offset="1" stop-color="${g(34)}"/></linearGradient>
    <filter id="b2"><feGaussianBlur stdDeviation="2"/></filter><filter id="b6"><feGaussianBlur stdDeviation="6"/></filter><filter id="b14"><feGaussianBlur stdDeviation="14"/></filter>
    <clipPath id="ch"><path d="${head}"/></clipPath><clipPath id="cb"><path d="${body}"/></clipPath><clipPath id="cbib"><path d="${bib}"/></clipPath>
  </defs>
  ${pleats}
  <path d="${body}" fill="${g(90)}" opacity=".35" transform="translate(16 6)" filter="url(#b14)"/>
  <path d="${body}" fill="url(#bd)"/>
  <g clip-path="url(#cb)">
    ${fur(11, 900, inEll(190, 400, 170, 110), (x) => 1.57 + (190 - x) / 260, (x, y, r) => 90 + r() * 90 | 0, 16)}
    <path d="${bib}" fill="${g(236)}" filter="url(#b2)"/>
    ${fur(5, 260, inEll(190, 390, 58, 90), (x) => 1.57 + (190 - x) / 200, (x, y, r) => 190 + r() * 65 | 0, 15)}
    <path d="M179 368L201 368L198 380L214 446L190 474L166 446L182 380Z" fill="${g(38)}" filter="url(#b2)"/>
    <path d="M140 296C160 326 220 326 240 296L262 336C226 356 154 356 118 336Z" fill="${g(20)}" opacity=".5" filter="url(#b6)"/>
  </g>
  <path d="M116 308C146 348 234 348 264 308L271 323C236 364 144 364 109 323Z" fill="${g(30)}"/>
  <path d="M118 317C148 354 232 354 262 317" fill="none" stroke="${g(120)}" stroke-width="2"/>
  <circle cx="190" cy="360" r="14" fill="${g(225)}" stroke="${g(50)}" stroke-width="2.5"/><circle cx="186" cy="356" r="4" fill="#fff"/>
  <g transform="rotate(-4 190 300)">
    <path d="M262 100C268 62 290 30 312 22C330 40 346 70 344 104C330 98 318 100 308 110C300 128 290 146 276 152Z" fill="url(#er)"/>
    <path d="M312 22C334 34 350 74 346 112C340 128 326 128 318 116C308 92 304 56 312 22Z" fill="${g(96)}"/>
    <path d="${head}" fill="url(#hd)"/>
    <g clip-path="url(#ch)">
      ${fur(3, 1100, inEll(190, 185, 100, 130), (x, y) => Math.atan2(y - 235, x - 190), (x, y, r) => Math.max(60, 164 - Math.abs(x - 180) * .7 + r() * 60) | 0, 13)}
      <path d="M190 58C202 90 204 130 208 170C212 200 226 216 238 234L252 330L128 330L142 234C154 216 168 200 172 170C176 130 178 90 190 58Z" fill="${g(232)}" filter="url(#b2)"/>
      <ellipse cx="190" cy="272" rx="72" ry="56" fill="url(#mz)"/>
      <ellipse cx="148" cy="172" rx="24" ry="19" fill="${g(84)}" filter="url(#b6)"/><ellipse cx="232" cy="172" rx="24" ry="19" fill="${g(84)}" filter="url(#b6)"/>
      <ellipse cx="144" cy="138" rx="14" ry="8" fill="${g(205)}" filter="url(#b2)" transform="rotate(-16 144 138)"/><ellipse cx="236" cy="138" rx="14" ry="8" fill="${g(205)}" filter="url(#b2)" transform="rotate(16 236 138)"/>
    </g>
    <path d="M134 80C100 76 68 96 54 132C40 172 38 214 54 238C74 250 96 224 106 192C112 164 126 132 146 106Z" fill="url(#er)"/>
    <path d="M112 92C86 100 70 126 62 164" fill="none" stroke="${g(120)}" stroke-width="7" stroke-linecap="round" opacity=".6" filter="url(#b2)"/>
    ${[148, 232].map((x) => `<ellipse cx="${x}" cy="174" rx="15.5" ry="14" fill="${g(12)}"/><path d="M${x - 11} 181Q${x} 189 ${x + 11} 181" stroke="${g(200)}" stroke-width="4" fill="none"/><circle cx="${x - 5}" cy="168" r="6.4" fill="#fff"/>`).join('')}
    <path d="M190 212C210 212 222 218 221 230C220 244 204 254 190 254C176 254 160 244 159 230C158 218 170 212 190 212Z" fill="${g(14)}"/>
    <path d="M172 221C180 216 198 216 206 220" stroke="${g(190)}" stroke-width="5" stroke-linecap="round" fill="none" filter="url(#b2)"/>
    <path d="M190 254L190 276M190 278C178 300 146 300 131 274M190 278C202 300 234 300 249 274" stroke="${g(28)}" stroke-width="5" stroke-linecap="round" fill="none"/>
    <path d="M168 304C180 315 200 315 212 304" stroke="${g(120)}" stroke-width="5" stroke-linecap="round" fill="none" filter="url(#b2)"/>
    ${[[156, 264], [147, 273], [163, 277], [224, 264], [233, 273], [217, 277]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.200" fill="${g(70)}"/>`).join('')}
  </g></svg>`;
}

export function accordionist() {
  // Bellows: a fan of pleats between two boxes, sagging in the middle.
  let bellows = ''; const n = 13;
  const top = (t) => [262 + t * 238, 318 - Math.sin(t * Math.PI) * 26], bot = (t) => [226 + t * 310, 452 + Math.sin(t * Math.PI) * 26];
  for (let i = 0; i < n; i++) {
    const a = i / n, m = (i + .55) / n, b = (i + 1) / n, P = (p) => p.map((v) => v.toFixed(1)).join(' ');
    bellows += `<path d="M${P(top(a))}L${P(top(m))}L${P(bot(m))}L${P(bot(a))}Z" fill="${g(214)}"/><path d="M${P(top(m))}L${P(top(b))}L${P(bot(b))}L${P(bot(m))}Z" fill="${g(34)}"/>`;
    const [x, y] = top(m), [x2, y2] = bot(m);
    bellows += `<circle cx="${x}" cy="${y}" r="4" fill="${g(245)}"/><circle cx="${x2}" cy="${y2}" r="4" fill="${g(245)}"/>`;
  }
  let keys = ''; for (let i = 0; i < 10; i++) keys += `<rect x="0" y="${i * 15}" width="40" height="13.500" rx="2" fill="${g(250)}"/>` + (i % 7 !== 2 && i % 7 !== 6 && i < 9 ? `<rect x="0" y="${i * 15 + 10}" width="22" height="8" fill="${g(12)}"/>` : '');
  let btn = ''; for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) btn += `<circle cx="${14 + j * 12}" cy="${22 + i * 15}" r="3.800" fill="${g(240)}"/>`;
  let flags = ''; for (let i = 0; i < 9; i++) { const x = 10 + i * 88, y = 44 + Math.sin((i + .5) / 9 * Math.PI) * 34; flags += `<path d="M${x} ${y}L${x + 46} ${y + 4}L${x + 21} ${y + 50}Z" fill="${g(i % 2 ? 238 : 92)}"/>`; }
  let boards = ''; for (let i = 0; i < 13; i++) boards += `<rect x="${i * 60}" y="330" width="58" height="190" fill="${g(176 + (i * 37) % 17)}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 620" width="760" height="620">
  <defs>
    <linearGradient id="wl" x2="0" y2="1"><stop offset="0" stop-color="${g(188)}"/><stop offset="1" stop-color="${g(216)}"/></linearGradient>
    <radialGradient id="fc" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="${g(250)}"/><stop offset=".65" stop-color="${g(222)}"/><stop offset="1" stop-color="${g(150)}"/></radialGradient>
    <radialGradient id="sh" cx=".42" cy=".2" r=".9"><stop offset="0" stop-color="${g(255)}"/><stop offset=".6" stop-color="${g(232)}"/><stop offset="1" stop-color="${g(160)}"/></radialGradient>
    <linearGradient id="vs" x2="1"><stop offset="0" stop-color="${g(66)}"/><stop offset=".4" stop-color="${g(44)}"/><stop offset="1" stop-color="${g(18)}"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <filter id="b3"><feGaussianBlur stdDeviation="3"/></filter><filter id="b9"><feGaussianBlur stdDeviation="9"/></filter>
  </defs>
  <rect width="760" height="620" fill="url(#wl)"/>${boards}<rect y="322" width="760" height="10" fill="${g(120)}"/>
  <rect y="520" width="760" height="100" fill="${g(134)}"/><rect y="520" width="760" height="5" fill="${g(70)}"/>
  <path d="M0 40Q380 116 760 40" fill="none" stroke="${g(60)}" stroke-width="2.500"/>${flags}
  <ellipse cx="382" cy="250" rx="330" ry="260" fill="url(#glow)"/>
  <ellipse cx="392" cy="600" rx="190" ry="16" fill="${g(30)}" opacity=".7" filter="url(#b9)"/>
  <!-- podium -->
  <path d="M296 540L474 540L484 552L286 552Z" fill="${g(250)}"/><rect x="286" y="552" width="198" height="58" fill="${g(222)}"/><rect x="454" y="552" width="30" height="58" fill="${g(170)}"/>
  <path d="M366 565Q386 556 396 567Q402 578 384 581Q406 582 400 597Q388 610 364 599" fill="none" stroke="${g(20)}" stroke-width="7.500" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- legs -->
  <path d="M288 440L480 440C482 480 466 506 456 530L396 530L385 490L374 530L314 530C304 506 286 480 288 440Z" fill="${g(38)}"/>
  <path d="M300 545C298 530 316 524 340 526L374 528L374 545Z" fill="${g(10)}"/><path d="M470 545C472 530 454 524 430 526L396 528L396 545Z" fill="${g(10)}"/><path d="M310 533Q322 527 338 530M460 533Q448 527 432 530" stroke="${g(190)}" stroke-width="3" fill="none"/>
  <!-- torso -->
  <path d="M384 210C466 210 528 250 540 330C546 400 524 462 484 484L284 484C244 462 222 400 228 330C240 250 302 210 384 210Z" fill="url(#sh)"/>
  <path d="M326 218C284 234 246 276 238 330C230 400 250 462 284 484L484 484C518 462 538 400 530 330C522 276 484 234 442 218L384 330Z" fill="url(#vs)"/>
  <!-- arms -->
  <path d="M296 226C240 232 196 274 172 334C164 358 182 378 208 374C236 366 256 338 282 314Z" fill="url(#sh)"/><path d="M472 226C528 232 572 274 598 334C606 358 588 378 562 374C534 366 512 338 486 314Z" fill="url(#sh)"/>
  <path d="M286 262C262 280 240 306 226 334M484 262C508 280 530 306 544 334" stroke="${g(150)}" stroke-width="5" fill="none" filter="url(#b3)"/>
  <!-- accordion -->
  <path d="M196 340L560 340L560 480L196 480Z" fill="${g(10)}" opacity=".45" filter="url(#b9)"/>
  ${bellows}
  <g transform="translate(176 306) rotate(9)"><rect width="78" height="168" rx="9" fill="${g(24)}"/><rect x="50" y="10" width="20" height="148" rx="4" fill="${g(120)}"/><path d="M60 18V150" stroke="${g(225)}" stroke-width="4" stroke-dasharray="7 6"/><g transform="translate(3 9)">${keys}</g></g>
  <g transform="translate(508 318) rotate(-9)"><rect width="66" height="164" rx="9" fill="${g(24)}"/><rect x="6" y="8" width="54" height="146" rx="6" fill="none" stroke="${g(170)}" stroke-width="2.500"/><g transform="translate(8 0)">${btn}</g></g>
  <!-- hands -->
  <g fill="url(#fc)" stroke="${g(70)}" stroke-width="2.6" stroke-linejoin="round"><path d="M164 346C170 326 196 324 206 338C216 346 214 356 206 362L214 372C216 380 206 384 200 378L206 392C206 400 196 402 190 394L192 404C188 412 178 408 176 398C162 388 158 366 164 346Z"/>
  <path d="M606 350C600 330 574 328 564 342C554 350 556 360 564 366L556 376C554 384 564 388 570 382L564 396C564 404 574 406 580 398L578 408C582 416 592 412 594 402C608 392 612 370 606 350Z"/></g>
  <path d="M186 350q12 2 19 11M180 364q12 0 20 12M178 380q8 0 13 12M584 350q-12 2 -19 11M590 364q-12 0 -20 12M592 380q-8 0 -13 12" stroke="${g(70)}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <!-- head -->
  <path d="M332 214C350 246 418 246 436 214L430 190L338 190Z" fill="${g(190)}"/>
  <ellipse cx="384" cy="150" rx="70" ry="74" fill="url(#fc)"/>
  <ellipse cx="314" cy="156" rx="12" ry="18" fill="${g(214)}"/><ellipse cx="454" cy="156" rx="12" ry="18" fill="${g(180)}"/>
  <path d="M315 146C308 116 318 94 338 84C330 104 327 122 327 146ZM453 146C460 116 450 94 430 84C438 104 441 122 441 146Z" fill="${g(44)}"/>
  <path d="M350 84C366 72 396 68 414 84M356 90C374 78 394 78 408 90" stroke="${g(60)}" stroke-width="4" fill="none"/>
  <circle cx="336" cy="176" r="17" fill="${g(190)}" filter="url(#b3)"/><circle cx="432" cy="176" r="17" fill="${g(180)}" filter="url(#b3)"/>
  <path d="M340 146Q353 130 368 146M400 146Q415 130 428 146" stroke="${g(14)}" stroke-width="6" stroke-linecap="round" fill="none"/>
  <path d="M336 122Q352 108 370 118M398 118Q416 108 432 122" stroke="${g(40)}" stroke-width="7" stroke-linecap="round" fill="none"/>
  <ellipse cx="384" cy="162" rx="15" ry="13" fill="${g(236)}" stroke="${g(130)}" stroke-width="2.500"/>
  <path d="M344 184Q384 192 424 184Q420 220 384 222Q348 220 344 184Z" fill="${g(16)}"/><path d="M352 188Q384 196 416 188L413 199Q384 204 355 199Z" fill="#fff"/>
  <path d="M384 174C372 168 350 172 330 190C348 198 372 194 384 186C396 194 420 198 438 190C418 172 396 168 384 174Z" fill="${g(26)}"/>
  <path d="M328 152C318 168 316 180 325 184C335 186 340 172 328 152Z" fill="#fff" stroke="${g(50)}" stroke-width="3.5"/>
  <!-- bow tie -->
  <path d="M384 238L350 222L350 256ZM384 238L418 222L418 256Z" fill="${g(12)}"/><circle cx="384" cy="238" r="7" fill="${g(70)}"/>
  <!-- straps -->
  <path d="M338 236C322 262 306 290 300 316M430 236C446 262 462 290 468 316" stroke="${g(12)}" stroke-width="9" fill="none"/>
  </svg>`;
}
