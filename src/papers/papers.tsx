// The eighteen papers. Words come from PAPERS.md and are not to be improved here.
import type { PaperId } from '../types';
import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';
import { At, Fold, Halftone, px, RoundStamp, Staple, Typed, type PaperDef } from './sheet';
import { ChasingArrows, Key, LampMark, LeafLamp, Marks, Owl, PawPrint, PressedFlower, Sunrise, Thistle } from './art';
import { accordionist, director } from './screens';

const T = Typed;

// ---------------------------------------------------------------- Bureau
const appointment: PaperDef = {
  title: 'Letter of appointment', width: 540, height: 700, thin: true,
  shape: { holes: [[24, 292, 8.5], [24, 408, 8.5]], seed: 3 },
  mark: 'a candle, put out', Mark: Marks.candle,
  Front: () => <>
    <Fold y={236} /><Fold y={468} />
    <header><p class="org">Bureau of Dead Companies</p><h1>Letter of appointment</h1></header>
    <p class="date line"><T tired="a">Monday 1 March 1999</T></p>
    <div class="body">
      <p><T tired="a">You are appointed Clerk, third class, on trial.</T></p>
      <p><T tired="a">Your desk is by the pipe. Your lamp works. Your predecessor left in good order and was not eaten by the archive, whatever Benno says.</T></p>
      <p><T tired="a">When a company dies, somebody must write down why. That is now you.</T></p>
      <p><T tired="a">The Bureau closes at five. The Bureau has never closed at five.</T></p>
    </div>
    <footer><p class="moll sig">A. Moll</p><p class="line"><T tired="a">A. Moll, Head of Section</T></p></footer>
    <At x={360} y={520}><RoundStamp ring="BUREAU OF DEAD COMPANIES" turn={-19} size={138}><g transform="translate(42 40)"><LampMark size={48} /></g></RoundStamp></At>
    <svg class="pp-abs clip-rust" style={{ left: '470px', top: '-2px' }} width="30" height="84" viewBox="0 0 30 84" aria-hidden="true"><path d="M8 0V62a7 7 0 0 0 14 0V0M12 0V50" fill="none" stroke="#a4501c" stroke-width="2.200" /></svg>
  </>,
  Back: () => <section class="menu">
    <p><b>Monday:</b> pea soup.</p><p><b>Tuesday:</b> pea soup (Monday’s).</p><p><b>Wednesday:</b> ask.</p>
  </section>,
};

// ---------------------------------------------------------------- Casimir
const cover: PaperDef = {
  title: 'Letter from Casimir Halvet', width: 540, height: 720, mark: 'PremiumGloss 120',
  Mark: () => <p class="gloss-mark">PremiumGloss 120</p>,
  Front: () => <>
    <header><Sunrise size={196} /><div><p class="firm">Fresh Halvet Consulting.</p><p class="claimline">Change is a gift.</p></div></header>
    <div class="body">
      <h1>Hi team!</h1>
      <p>Absolutely thrilled to hand over the box. I’ve gone ahead and tidied it for you, so you can hit the ground running!</p>
      <p>It was a sad time for the Halvet &amp; Sorn family, and I say that as actual family. But every fire is also a clearing.</p>
      <p>I believe the picture is pretty clear. I don’t want to point fingers at anyone, least of all Irma, who was always at the books, day and night, alone.</p>
      <p>If anything is missing, it probably wasn’t important!</p>
      <p>Warmly,</p><p class="casimir sig">Casimir Halvet</p>
    </div>
    <div class="swoosh" aria-hidden="true" /><div class="sheen" aria-hidden="true" />
  </>,
  Back: () => <><p class="pp-sr">Nothing at all.</p><div class="sheen" aria-hidden="true" /></>,
};

// ---------------------------------------------------------------- insurer
const claim: PaperDef = {
  title: 'Fire claim', width: 600, height: 740, thin: true, mark: 'an umbrella', Mark: Marks.umbrella,
  shape: { top: { perf: 9 }, seed: 5 },
  Front: () => <>
    <header>
      <svg width="62" height="62" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#23364d" /><path d="M14 54C16 32 32 22 50 22S84 32 86 54C78 47 70 47 64 54C58 47 42 47 36 54C30 47 22 47 14 54Z" fill="#fff" /><path d="M50 16V74C50 85 36 85 36 74" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" /></svg>
      <h1>Nordic Mutual</h1><p class="form">Fire claim, form 2</p><p class="casimir date">2 December 1998</p>
    </header>
    <dl>
      <div><dt>Insured</dt><dd class="casimir">Halvet &amp; Sorn, lamp makers, 4 Quay Street, Vennby</dd></div>
      <div class="tall"><dt>Lost</dt><dd class="casimir">100 bundles of walnut boards, 40 kg each, delivered 16 November 1998</dd></div>
      <div class="half"><dt>Value</dt><dd class="casimir big">84,000 crowns</dd></div>
      <div class="half r"><dt>Other stock</dt><dd class="casimir">smoke damage, see list</dd></div>
      <div><dt>Completed by</dt><dd class="casimir">C. Halvet, office manager</dd></div>
    </dl>
    <At x={316} y={596} r={-7} class="paid"><p>PAID</p><p>18 DEC 1998</p></At>
    <Staple x={18} y={26} turn={-38} />
    <svg class="pp-abs" style={{ left: '40px', bottom: '34px' }} width="170" height="60" viewBox="0 0 170 60" aria-hidden="true" fill="#b9c0c6">{Array.from({ length: 34 }, (_, i) => <rect x={i * 5} width={1 + (i * 7) % 4} height="44" />)}</svg>
  </>,
  Back: () => <div class="sum">
    <del><p class="n">84,000 ...</p><p>4 tonnes ...</p><p>that is a lot of walnut for lamps?</p></del>
    <p class="after">Not my department.</p>
  </div>,
};

// ---------------------------------------------------------------- police
const police: PaperDef = {
  title: 'Police note', width: 520, height: 660, thin: true, mark: 'three pines on a shield', Mark: Marks.pines,
  shape: { holes: [[22, 272, 8], [22, 388, 8]], seed: 11 },
  Front: () => <>
    <Fold y={330} />
    <header><Badge /><div><h1>Vennby police</h1><p><T>Note for the file</T></p><p><T>4 December 1998</T></p></div></header>
    <div class="body">
      <p><T>The fire was set by hand.</T></p>
      <p><T>The bookkeeper, Miss I. Dolk, left town the same afternoon with a suitcase. We asked the office computer who had ordered the walnut, and it said Miss Dolk.</T></p>
      <p><T>She has not been found. We have looked at the station twice.</T></p>
      <p><T>We are not looking for anybody else.</T></p>
    </div>
    <footer><p class="rand sig">E. Rand</p><p><T>Constable E. Rand</T></p></footer>
    <CoffeeRing />
  </>,
  Back: () => <svg class="games" viewBox="0 0 520 660" role="img" aria-label="Noughts and crosses in biro. Crosses has won. The constable was noughts.">
    <g fill="none" stroke="#27407f" stroke-width="4" stroke-linecap="round">
      <g transform="translate(120 130)"><path d="M92 -4C88 90 96 190 90 282M188 2C194 100 184 200 190 278M-4 94C80 88 190 98 284 90M0 188C100 194 200 182 280 190" stroke-width="3" />
        <path d="M20 18L70 74M72 16L18 76M112 112L166 170M168 110L114 172M208 206L262 262M264 204L210 266M212 20L262 72M266 18L208 76" />
        <path d="M140 18C108 20 106 74 140 76C176 74 174 18 136 20M44 206C12 210 14 262 46 264C80 260 76 208 40 208M236 112C204 116 206 168 238 170C270 166 268 114 232 114" />
        <path d="M-6 -8L292 290" stroke-width="5.500" /></g>
      <g transform="translate(330 480) rotate(6) scale(.36)" stroke-width="9"><path d="M92 0V280M188 0V280M0 94H284M0 188H280M116 114L166 168M168 112L114 170" /></g>
    </g>
  </svg>,
};
function Badge() { return <svg width="58" height="66" viewBox="0 0 100 114" aria-hidden="true"><path d="M50 4L92 16V56C92 82 72 100 50 110C28 100 8 82 8 56V16Z" fill="none" stroke="#1f3247" stroke-width="5" /><path d="M50 22L66 52H58L72 74H54V90H46V74H28L42 52H34Z" fill="#1f3247" /></svg>; }
function CoffeeRing() {
  return <svg class="pp-abs coffee" style={{ left: '330px', top: '470px' }} width="176" height="176" viewBox="0 0 176 176" aria-hidden="true" fill="none" stroke="#7a4a1d">
    <circle cx="88" cy="88" r="70" stroke-width="6" opacity=".3" /><path d="M20 72A70 70 0 0 1 128 30" stroke-width="8" opacity=".32" stroke-linecap="round" /><path d="M155 108A70 70 0 0 1 60 152" stroke-width="3" opacity=".5" stroke-linecap="round" /><circle cx="88" cy="88" r="73.500" stroke-width="1.200" opacity=".5" /><path d="M150 152q8 10 3 14q-7 2-3-14z" fill="#7a4a1d" stroke="none" opacity=".35" />
  </svg>;
}

const statement = (name: string, role: string, text: ComponentChildren, tail = '') => <section><h2><T>{name}</T>, <T>{role}</T>{tail && <span> <T>{tail}</T></span>}</h2><p>{text}</p></section>;
const statements: PaperDef = {
  title: 'Statements', width: 640, height: 744, thin: true, mark: 'three pines on a shield', Mark: Marks.pines,
  shape: { holes: [[18, 314, 7.5], [18, 430, 7.5]], seed: 17 },
  Front: () => <>
    <header><h1><T>Statements taken 2 December 1998</T></h1></header>
    <div class="cols"><div>
      {statement('Olle Tamm', 'gate.', <><T>I weigh the lorry in, I weigh it out. I write it down. You have not asked me about the numbers.</T> <em><T>You could have said something.</T></em> <T>You have not asked me.</T></>)}
      {statement('Remi Kask', 'store.', <T>The walnut was at the back, behind the tarpaulin. No, I did not look. I was told it was there. It was a very full-looking tarpaulin.</T>)}
      {statement('Pauli Sorn', 'partner.', <T>On the fourteenth I was at the lamp fair in Lissa. All day. Lamps everywhere. Why do you ask about the fourteenth?</T>)}
    </div><div>
      {statement('Casimir Halvet', 'office manager.', <T>Honestly, I’m more of a people person. I don’t even have a key! I believe in open doors.</T>)}
      {statement('Aldo Brik', 'night watchman.', <T>I hear better than I see. What I hear goes in my notebook. You will be wanting the notebook.</T>)}
      {statement('Viktor Halvet', 'partner', <T>Is the lamp in the window still there? The green one. No, I have no idea about walnut. We make lamps out of brass and glass. Why would we have walnut?</T>, '(from hospital).')}
    </div></div>
    <div class="copier" aria-hidden="true" /><Staple x={14} y={16} turn={-40} />
  </>,
  Back: () => <p class="rand q">Notebook = where?<svg width="330" height="26" viewBox="0 0 330 26" aria-hidden="true"><path d="M4 8C90 2 220 4 322 6M14 20C110 13 210 14 300 18" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" /></svg></p>,
};

// ---------------------------------------------------------------- the dog
const licence: PaperDef = {
  title: 'Dog licence', width: 600, height: 384, mark: 'the town arms: a lamp over water', Mark: Marks.waves,
  shape: { round: 13, chewed: true },
  Front: () => <>
    <Fold x={300} />
    <header><p class="org">Vennby municipality</p><h1>Dog licence <span>no. 118</span></h1></header>
    <Halftone screen={director} alt="Photograph of Director, a large dog, mostly brown, with a white shirt front and a dark mark on it exactly like a necktie. One ear is up. He looks straight at the camera." class="photo" />
    <dl>
      <div class="w"><dt>Name</dt><dd>Director</dd></div>
      <div class="w"><dt>Breed</dt><dd>uncertain, mostly brown</dd></div>
      <div class="w"><dt>Weight</dt><dd>31 kg</dd></div>
      <div class="w"><dt>Owner</dt><dd>O. Tamm, 4 Quay Street, the gate</dd></div>
      <div class="rem"><dt>Remarks</dt><dd>Likes lorries. Does not like the postman’s bicycle.</dd></div>
    </dl>
    <p class="valid">Valid 1 October 1998 to 30 September 1999</p>
    <At x={122} y={228}><RoundStamp ring="VENNBY MUNICIPALITY" turn={-16} size={118}><path d="M50 62c0-14 8-20 16-20s16 6 16 20zM66 62v8M46 78q5-5 10 0t10 0t10 0t10 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" /></RoundStamp></At>
  </>,
  Back: () => <><Fold x={300} /><At x={176} y={62} r={14}><PawPrint size={256} /></At></>,
};

// ---------------------------------------------------------------- Leith
const murray: PaperDef = {
  title: 'Letter from Leith', width: 540, height: 740, mark: 'a thistle', Mark: Marks.thistle,
  Front: () => <>
    <Fold y={250} /><Fold y={496} />
    <header><Thistle size={78} /><p class="firm">Murray &amp; Pike</p><p class="trade">glass founders, Leith</p></header>
    <div class="body pike">
      <p class="date">11 June 1997</p>
      <p>Dear Miss Dolk,</p>
      <p>We are in receipt of your letter, and of your second letter, and of the diagram.</p>
      <p>We have weighed our globes in pounds since 1811 and do not propose to stop on account of Vennby.</p>
      <p>You will find that one pound is 0.454 of your kilogrammes. We find this too.</p>
      <p class="yours">Yours faithfully,</p><p class="sig">H. Pike</p>
    </div>
  </>,
  Back: () => <p class="dolk pencil note">0.454. Fine.</p>,
};

// ---------------------------------------------------------------- the gate
const scale: PaperDef = {
  title: 'Sign from the scale', width: 520, height: 390,
  shape: { top: { tear: 11 }, right: { tear: 7 }, bottom: { tear: 16 }, left: 'cut', seed: 23 },
  Front: () => <div class="olle">
    <h1>SCALE FROZEN.</h1><p class="when">3 to 6 February.</p><p>No slips. Do not stand on it. Remi.</p><p class="ot">O.T.</p>
  </div>,
  Back: () => <section class="boxlabel">
    <LampMark size={92} /><div><h1>Lamp shades, green, 12 pcs.</h1><p>This way up.</p></div>
    <svg width="66" height="86" viewBox="0 0 66 86" aria-hidden="true" fill="currentColor"><path d="M18 2L34 24H24V66H12V24H2ZM48 2L64 24H54V66H42V24H32ZM2 74H64V82H2Z" /></svg>
  </section>,
  Over: ({ side }) => <div class="tapes" aria-hidden="true">{([[-16, 6, -38], [452, 0, 41], [-14, 344, 36], [446, 342, -34]] as const).map(([x, y, r]) => <i style={{ left: px(side === 'back' ? 520 - x - 88 : x), top: px(y), rotate: `${side === 'back' ? -r : r}deg` }} />)}</div>,
};

// ---------------------------------------------------------------- Sorn
const fairclaim: PaperDef = {
  title: 'Expense slip', width: 420, height: 580, thin: true, mark: 'the firm’s lamp', Mark: Marks.lamp,
  shape: { top: { perf: 8 }, left: { tear: 3 }, seed: 29 },
  Front: () => <>
    <header><LampMark size={44} /><p class="firm">Halvet &amp; Sorn</p><h1>Expense slip <b>291</b></h1></header>
    <div class="who"><p class="sorn">P. Sorn</p><p class="sorn">16 November 1998</p></div>
    <p class="what sorn">Lamp fair, Lissa, Saturday 14 November, all day.</p>
    <table><tbody>
      <tr><th scope="row">Lunch,</th><td>38 crowns.</td></tr>
      <tr><th scope="row">Parking,</th><td>12 crowns.</td></tr>
      <tr><th scope="row">Beeswax,</th><td>9 crowns</td></tr>
    </tbody></table>
    <At x={40} y={472} r={-4} class="dolk red">Beeswax?</At>
  </>,
  Back: () => <section class="music"><Music /><p class="sorn">slower here!!</p></section>,
};
function Music() {
  // Four staves; the third bar of the second is circled, hard.
  const row = (y: number, notes: [number, number][], beams: [number, number][] = []) => <g transform={`translate(26 ${y}) rotate(${(y % 7) / 9 - .3})`}>
    <g stroke-width="1.300">{[0, 11, 22, 33, 44].map((k) => <path d={`M0 ${k}Q180 ${k + 2} 366 ${k - 1}`} />)}</g>
    <path d="M10 52C2 40 26 26 18 6C14 -6 6 6 12 18C18 32 32 34 26 46C20 54 8 44 16 34M17 4L22 58" stroke-width="2" />
    {[132, 246, 366].map((x) => <path d={`M${x} -1V45`} stroke-width="1.700" />)}
    {notes.map(([x, k]) => <g><ellipse cx={x} cy={k} rx="7" ry="5" transform={`rotate(-24 ${x} ${k})`} fill="currentColor" stroke="none" /><path d={k > 20 ? `M${x + 6} ${k - 2}V${k - 34}` : `M${x - 6} ${k + 2}V${k + 34}`} stroke-width="1.900" /></g>)}
    {beams.map(([a, b]) => { const A = notes[a]!, B = notes[b]!; return <path d={`M${A[0] + 6} ${A[1] - 34}L${B[0] + 6} ${B[1] - 34}`} stroke-width="5" />; })}
  </g>;
  return <svg class="pp-abs" style={{ left: '0px', top: '40px' }} width="420" height="540" viewBox="0 0 420 540" role="img" aria-label="A few bars of handwritten music" fill="none" stroke="currentColor" stroke-linecap="round">
    {row(30, [[50, 33], [74, 28], [98, 33], [118, 22], [152, 27], [176, 33], [204, 22], [230, 27], [268, 16], [298, 33], [328, 27], [350, 22]], [[0, 1], [4, 5], [9, 10]])}
    {row(140, [[52, 28], [82, 33], [112, 38], [156, 33], [190, 27], [222, 33], [272, 11], [306, 16], [340, 22]], [[0, 1], [3, 4]])}
    {row(300, [[50, 38], [74, 33], [98, 27], [118, 22], [154, 33], [186, 38], [222, 44], [266, 33], [296, 27], [336, 33]], [[0, 1], [2, 3], [7, 8]])}
    {row(410, [[54, 33], [92, 27], [156, 38], [206, 33], [290, 44]], [[0, 1]])}
    <path d="M290 126C340 104 408 122 410 164C410 208 340 220 296 204C258 190 262 140 312 122" stroke-width="3" />
  </svg>;
}

const clipping: PaperDef = {
  title: 'Newspaper cutting', width: 440, height: 668,
  shape: { top: { tear: 9 }, right: { tear: 12 }, bottom: { tear: 14 }, left: { tear: 7 }, seed: 41 },
  Front: () => <>
    <header><p class="mast">Vennby Evening Post</p><p class="date">Monday 16 November 1998</p></header>
    <Halftone screen={accordionist} alt="Photograph: a very large man with a moustache beams and weeps on a very small podium marked 3, holding an accordion open as wide as it will go." class="photo" />
    <h1>Accordion: a long Saturday in Hallberg</h1>
    <p class="body">Fourteen players and an audience of nineteen met at the parish hall on Saturday for the regional accordion championship. First was Miss T. Lund, aged eleven. Third was a Mr P. S. of Vennby, who wept, and asked us not to print his name.</p>
  </>,
  Back: () => <section class="advert">
    <svg viewBox="0 0 440 420" aria-hidden="true"><g transform="translate(330 214)"><circle r="196" fill="#1f1d1c" />{Array.from({ length: 36 }, (_, i) => <path d="M-7 -200L7 -200L10 -170L-4 -164Z" fill="#cfcbbf" transform={`rotate(${i * 10})`} />)}<circle r="150" fill="none" stroke="#cfcbbf" stroke-width="3" /><circle r="112" fill="#cfcbbf" /><circle r="100" fill="#4a4745" />{Array.from({ length: 6 }, (_, i) => <path d="M-13 -20L-9 -96H9L13 -20Z" fill="#cfcbbf" transform={`rotate(${i * 60 + 12})`} />)}<circle r="26" fill="#cfcbbf" /><circle r="11" fill="#1f1d1c" /></g></svg>
    <p class="a">...ast chance!</p><p class="b">Winter ty...</p>
  </section>,
};

// ---------------------------------------------------------------- Orsa
const register: PaperDef = {
  title: 'Page from a church register', width: 640, height: 760, mark: 'a church bell', Mark: Marks.bell,
  shape: { left: { tear: 5 }, seed: 53 },
  Front: () => <>
    <div class="gutter" aria-hidden="true" /><Rules />
    <header><p>Orsa parish</p><h1>Marriages</h1><p>1998</p></header>
    <p class="day clerk">Saturday 14 November.</p>
    <dl>
      <div><dt>Groom</dt><dd class="clerk">Nils Aune, fisherman.</dd></div>
      <div><dt>Bride</dt><dd class="clerk">Marta Dolk, teacher</dd></div>
      <div class="wit"><dt>Witnesses, <span>present from 10 in the morning until the dancing ended</span></dt>
        <dd><span class="dolk ink">Irma Dolk,</span> <span class="clerk">sister of the bride.</span></dd>
        <dd><span class="aune">Per Aune,</span> <span class="clerk">brother of the groom</span></dd></div>
      <div class="note"><dt>Pastor’s note</dt><dd class="pastor">Miss I. Dolk held the bouquet, corrected the seating plan, and found an error in the parish accounts. We are grateful, on the whole.</dd></div>
    </dl>
    <At x={486} y={112} r={9}><PressedFlower size={132} /></At>
  </>,
  Back: () => <><Rules /><div class="gutter" aria-hidden="true" /><p class="pp-sr">An empty page, ruled in brown.</p></>,
};
function Rules() { return <div class="rules" aria-hidden="true" />; }

// ---------------------------------------------------------------- both sides
const notice: PaperDef = {
  title: 'Stock count notice', width: 520, height: 700, mark: 'a crown', Mark: Marks.crown,
  shape: { holes: [[260, 26, 3], [22, 292, 8], [22, 408, 8]], seed: 61 },
  Front: () => <>
    <svg class="pp-abs pin" style={{ left: '240px', top: '6px' }} width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="11" fill="none" stroke="#a4501c" stroke-width="3" opacity=".28" /></svg>
    <h1>STOCK COUNT</h1>
    <p class="when">Tuesday 1 December 1998, from 08:00</p>
    <div class="body">
      <p>Everything in the store will be counted, by everybody, with their own hands.</p>
      <p>I have had time to think in here, and I would like to know what we own.</p>
      <p>Yes, everything. Also behind the tarpaulin.</p>
    </div>
    <footer><p>Viktor Halvet</p><p>By telephone, 19 November</p></footer>
  </>,
  Back: () => <>
    <div class="party">
      <WordArt />
      <p class="day">Friday 20 November</p>
      <div class="pic"><ChasingArrows size={132} /><p class="great">Great news, team!</p><ChasingArrows size={132} /></div>
      <p class="main">From <b>MONDAY 23 NOVEMBER</b>, desks C and F change places!</p>
      <p>Irma finally gets the window. Eleven years she’s been asking! I’ll take the dark corner by the stove. No need to thank me.</p>
      <p>I’ve already updated the computer.</p>
      <p class="gift">Change is a gift! <span class="casimir">Casimir</span></p>
    </div>
    <div class="banding" aria-hidden="true" />
    <p class="dolk red">Other side is blank. Used it for the stock notice. I.D.</p>
  </>,
};
function WordArt() {
  const id = useId(), words = 'OPERATION FRESH START!';
  const line = (dx: number, fill: string, more = {}) => <text transform={`translate(${dx} ${dx})`} fill={fill} {...more}><textPath href={`#${id}p`} startOffset="50%" text-anchor="middle" textLength="440" lengthAdjust="spacingAndGlyphs">{words}</textPath></text>;
  return <h1><span class="pp-sr">{words}</span><svg width="480" height="124" viewBox="0 0 480 124" aria-hidden="true">
    <defs><path id={`${id}p`} d="M16 112Q240 28 464 112" /><linearGradient id={`${id}g`}><stop offset="0" stop-color="#ff1a1a" /><stop offset=".22" stop-color="#ff9d00" /><stop offset=".42" stop-color="#e8d500" /><stop offset=".6" stop-color="#00a83c" /><stop offset=".8" stop-color="#0070ff" /><stop offset="1" stop-color="#a000d8" /></linearGradient></defs>
    {[7, 6, 5, 4, 3, 2, 1].map((d) => line(d, '#8b93a5'))}{line(0, `url(#${id}g)`, { stroke: '#1b1b4b', 'stroke-width': 1.3 })}
  </svg></h1>;
}

const deskcard: PaperDef = {
  title: 'Index card', width: 620, height: 440, shape: { round: 5, holes: [[310, 416, 6]] }, mark: 'the firm’s lamp', Mark: Marks.lamp,
  Front: () => <div class="dolk ink">
    <h1>How to find anything</h1>
    <p>Two letters for the goods. Two figures for the weight of one piece, in kilos, as I weighed it myself. Then the person who ordered it, not the desk. Desks move. People don’t.</p>
    <p>BR-07-RK. Brass, seven kilos, Remi Kask. You see? It is not difficult. It is only careful.</p>
    <p>The lightest card I have is 01, for tea. Everything that exists weighs something.</p>
    <p>I only file what is true.</p>
  </div>,
  Back: () => <p class="dolk ink right">If you are reading the back, you are the right person.</p>,
};

// ---------------------------------------------------------------- the night
const watchman: PaperDef = {
  title: 'Watchman’s notebook', width: 640, height: 456, shape: { round: 11 }, mark: 'a star', Mark: Marks.star,
  Front: () => <>
    <div class="spine" aria-hidden="true" />
    <div class="pages brik"><div>
      <h1>Monday 30 November</h1>
      <p><time>16:10</time> <span>Miss Dolk out, with a suitcase. She said good night. She never says good night at ten past four.</span></p>
      <p><time>17:00</time> <span>All out. Gate locked.</span></p>
    </div><div>
      <p><time>20:40</time> <span>Somebody in, with a key. Too dark to see. The lock <strong>SHRIEKED.</strong></span></p>
      <p><time>20:55</time> <span>Same person out. Whistling.</span></p>
      <p><time>21:05</time> <span>Smoke.</span></p>
      <p><time>21:06</time> <span>I am also shouting.</span></p>
    </div></div>
    <Staple x={300} y={96} turn={90} /><Staple x={300} y={352} turn={90} />
  </>,
  Back: () => <><div class="spine" aria-hidden="true" /><At x={352} y={62}><Owl size={256} /></At></>,
};

const locksmith: PaperDef = {
  title: 'Locksmith’s bill', width: 480, height: 740, thin: true, mark: 'a key', Mark: Marks.key,
  shape: { top: { perf: 8 }, seed: 71 },
  Front: () => <>
    <header><Key size={128} /><p class="firm">J. Moberg</p><p class="trade">locks and keys</p><h1>Bill <b>77</b></h1><p class="moberg date">9 October 1998</p></header>
    <p class="to"><span>To:</span> <span class="moberg">Halvet &amp; Sorn</span></p>
    <p class="moberg job">Gate lock. Three keys exist.</p>
    <table><tbody>
      <tr><th scope="row">Mr Sorn’s key:</th><td>cut new. Runs like butter</td></tr>
      <tr><th scope="row">Mr Kask’s key:</th><td>cut new. Runs like butter</td></tr>
      <tr class="old"><th scope="row">Mr V. Halvet’s key:</th><td>original, 1961. Offered to cut new. He says it was his father’s. It shrieks. It will always shriek</td></tr>
    </tbody></table>
    <p class="total"><span>Total</span> <span class="moberg">85 crowns</span></p>
    <svg class="pp-abs thumb" style={{ left: px(394), top: px(654), rotate: '22deg' }} width="58" height="74" viewBox="0 0 58 74" aria-hidden="true" fill="none" stroke="#33332a" stroke-width="1.900"><clipPath id="pp-thumb"><ellipse cx="29" cy="37" rx="25" ry="34" /></clipPath><g clip-path="url(#pp-thumb)">{Array.from({ length: 12 }, (_, i) => <path d={`M${27 - i * 3.6} 76C${25 - i * 3.6} ${40 - i * 4} ${22 - i * 2} ${32 - i * 3.6} ${30 + i * .4} ${31 - i * 3.6}S${36 + i * 3.6} ${40 - i * 3} ${33 + i * 3.8} 76`} />)}</g></svg>
  </>,
  Back: () => <p class="moberg note">He gave me a lamp. I did not charge for the oil.</p>,
};

const hospital: PaperDef = {
  title: 'Letter from the hospital', width: 540, height: 700, thin: true, mark: 'a cross in a circle', Mark: Marks.cross,
  Front: () => <>
    <Fold y={240} /><Fold y={480} />
    <header><svg width="58" height="58" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="none" stroke="#1d6a55" stroke-width="7" /><path d="M41 21H59V41H79V59H59V79H41V59H21V41H41Z" fill="#1d6a55" /></svg><div><h1>Vennby hospital</h1><p>ward 3</p></div></header>
    <div class="body">
      <p class="addr">To the Bureau of Dead Companies<br />22 February 1999</p>
      <p>Mr Viktor Halvet was a patient here from 10 November to 10 December 1998 and did not leave the ward, although he asked.</p>
      <p>Kept in the ward safe for him: one watch, one wallet, one sketchbook.</p>
      <p>One gate key, old, was handed to his nephew on 12 November, at the nephew’s request, to water the plants. Receipt signed.</p>
      <p>He has designed us a new lamp for the corridor. It will be fitted in April.</p>
      <p class="holm">B. Holm</p><p>Sister B. Holm</p>
    </div>
    <div class="fax" aria-hidden="true" />
  </>,
  Back: () => <At x={110} y={120} r={-3}><LeafLamp size={330} /></At>,
};

// ---------------------------------------------------------------- Miss Dolk
const letter: PaperDef = {
  title: 'Miss Dolk’s record', width: 640, height: 1286, mark: 'a crown', Mark: Marks.crown,
  Ground: () => <><div class="page p2"><Fold y={352} /></div><div class="page p1"><Fold y={338} /></div></>,
  Front: () => <div class="dolk ink">
    <div class="one">
      <h1>30 November 1998, 15:50</h1>
      <p>To whoever looks things up properly.</p>
      <p>There is no walnut. There never was. Five times the lorry went out, and five times it came back with nothing in it, or with Director. Olle wrote it down each time. I should have asked him in March. I asked him today. He said, “I wondered when somebody would.”</p>
      <p>Last week I was given the window. I had asked for that window for eleven years. I sat in it for a week, and I was so pleased that I did not ask myself why.</p>
      <p>This afternoon I asked the computer who had ordered the walnut. It said that I had.</p>
      <p>I went to Casimir. He was very kind. He said the store is old, and that old things burn, and had I thought about a holiday.</p>
    </div>
    <div class="two">
      <p>I am an exact person, and nobody listens to exact people until afterwards. I have asked Olle to keep Director with him tonight. I am filing this where only an honest search will find it, and I am taking the 16:30 to my sister. If the store is still standing tomorrow, I am a foolish woman, and I will apologise to everybody.</p>
      <p>If it is not, please tell Viktor that the green lamp is not in the store. I took it home on Friday, to mend the switch.</p>
      <p class="sig">Irma Dolk</p>
      <p>P.S. If you came here by guessing, go back. If you came here by checking, thank you. It has been a long time since anybody checked.</p>
    </div>
  </div>,
  Back: () => <p class="dolk ink both">Both sides. Good.</p>,
};

const parcel: PaperDef = {
  title: 'Parcel from Orsa', width: 600, height: 726, shape: { bottom: { tear: 9 }, right: { tear: 4 }, seed: 83 },
  mark: 'a crown', Mark: Marks.crown,
  Front: () => <>
    <Fold x={536} /><Fold y={104} />
    <div class="label dolk ink">
      <p>Dear Clerk, third class,</p>
      <p>Mrs Moll writes that you held everything up to the light. I had not thought anyone still did.</p>
      <p>The switch is mended. Viktor says it should stand on a desk where somebody works late.</p>
      <p>It is a good lamp. It is not worth anything. Please write that down somewhere.</p>
      <p class="sig">I. Dolk</p>
      <p class="ps">Orsa. I have a window here, too.</p>
    </div>
    <div class="stampbit" aria-hidden="true"><svg width="74" height="88" viewBox="0 0 74 88"><rect width="74" height="88" fill="#2e6b52" /><g style={{ color: '#f3ecd8' }} transform="translate(12 15)"><LampMark size={50} /></g></svg></div>
    <svg class="pp-abs postmark" style={{ left: '392px', top: '22px' }} width="150" height="104" viewBox="0 0 150 104" role="img" aria-label="Postmark: Orsa" fill="none" stroke="currentColor"><circle cx="52" cy="52" r="46" stroke-width="3" /><circle cx="52" cy="52" r="35" stroke-width="1.500" /><text x="52" y="59" text-anchor="middle" fill="currentColor" stroke="none">Orsa</text><path d="M98 30q12-8 24 0t28 0M99 44q12-8 24 0t28 0M99 58q12-8 24 0t28 0M98 72q12-8 24 0t28 0" stroke-width="2.600" /></svg>
  </>,
  Back: () => <p class="moll note">Third class? We shall see about that. A.M.</p>,
  Over: ({ side }) => <String_ back={side === 'back'} />,
};
function String_({ back }: { back: boolean }) {
  const v = 'M44 -3C47 160 41 420 45 724', h = 'M-3 673C120 669 260 676 372 672S540 671 601 673';
  const bow = 'M44 672C14 648 -4 622 14 612C32 606 42 648 45 671C56 636 86 606 100 620C108 636 72 662 46 672M44 673C34 690 24 700 16 716M46 673C60 686 78 692 88 710';
  return <svg class="pp-abs string" style={{ left: px(0), top: px(0), transform: back ? 'scaleX(-1)' : undefined }} width="600" height="726" viewBox="0 0 600 726" aria-hidden="true" fill="none" stroke-linecap="round">
    {[v, h, ...(back ? [] : [bow])].map((d) => <><path d={d} stroke="#3b2811" stroke-width="4.500" opacity=".32" transform="translate(1.600 2.800)" /><path d={d} stroke="#d8c59c" stroke-width="4" /><path d={d} stroke="#8d7647" stroke-width="4" stroke-dasharray="1 2.200" stroke-linecap="butt" opacity=".75" /></>)}
    {!back && <path d="M38 667q7-6 14 1q2 7-5 10q-9 1-9-11z" fill="#d8c59c" stroke="#8d7647" stroke-width="1.600" />}
  </svg>;
}

export const PAPERS: Record<PaperId, PaperDef> = {
  appointment, cover, claim, police, statements, licence, murray, scale, fairclaim, clipping,
  register, notice, deskcard, watchman, locksmith, hospital, letter, parcel,
};
