import { render, type ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { BureauSeal, CertificateSheet, TallySlip } from '../src/papers/certificate';
import { FALSE_CERT, TRUE_CERT } from '../src/story/endings';
import { REWARDS } from '../src/story/rewards';
import { PAPER_META, PaperView } from '../src/papers';
import type { PaperId } from '../src/types';

const q = new URLSearchParams(location.search), only = q.get('id')?.split(','), ids = (Object.keys(PAPER_META) as PaperId[]).filter((i) => !only || only.includes(i));
const css = `body{margin:0;background:#1f4a48;color:#ffdf9e;font:16px/1.4 sans-serif}main{padding:28px}section{margin-bottom:48px}h2{font-size:18px;margin:0 0 12px}.row{display:flex;gap:28px;align-items:flex-start}.wrap{flex-wrap:wrap}h2 label{font-size:15px;margin-left:20px}.sh{filter:drop-shadow(0 2px 3px #0007) drop-shadow(0 10px 18px #0005)}.desk{display:flex;flex-wrap:wrap;gap:22px;align-items:flex-start;margin-bottom:44px}`;
const Thumb = ({ id }: { id: PaperId }) => { const { width: w, height: h } = PAPER_META[id], k = 0.22; return <div class="sh" style={{ width: `${w * k}px`, height: `${h * k}px` }}><div style={{ transform: `scale(${k})`, transformOrigin: '0 0' }}><PaperView id={id} side="front" /></div></div>; };
const text = (list: { id: string; text: string }[], id: string) => list.find((o) => o.id === id)!.text;
const prizes = Object.entries(REWARDS).map(([id, r]) => ({ id, ...r }));
const rows = [['Time at the desk', '1 h 12 min'], ['Questions asked', '64'], ['Notes from Benno', '3'], ['Signatures crossed out', '1, Mrs Moll’s'], ['Class', 'Second, from Monday']].map(([label, value]) => ({ label: label!, value: value! }));
function Certificates() {
  const [cause, setCause] = useState(''), [person, setPerson] = useState(''), [n, setN] = useState(1);
  const choose = { kind: 'choose' as const, causes: TRUE_CERT.causes, people: TRUE_CERT.people, onCause: setCause, onPerson: setPerson };
  const wrong = { kind: 'filled' as const, cause: FALSE_CERT.cause, by: FALSE_CERT.by };
  const final = { kind: 'filled' as const, cause: text(TRUE_CERT.causes, 'walnut'), by: text(TRUE_CERT.people, 'casimir'), remaining: 'One green lamp. Not worth anything.' };
  const W = ({ id, w, children }: { id: string; w: number; children: ComponentChildren }) => <form class="sh" id={id} style={{ width: `${w}px`, flex: 'none' }}>{children}</form>; // a form each, so that radio groups stay apart
  return <>
    <h2>The seal</h2><div class="row" id="seals" style={{ background: '#f4eab0', padding: '14px', width: '900px', alignItems: 'center' }}>
      <BureauSeal size={148} fresh /><BureauSeal size={148} initials /><BureauSeal size={72} fresh initials /><BureauSeal size={66} fresh initials /><BureauSeal size={66} /><BureauSeal size={30} initials /><BureauSeal size={30} /></div>
    <h2>The certificate <label>signed <input type="range" min="0" max="1" step="0.01" value={n} onInput={(e) => setN(+e.currentTarget.value)} /></label></h2>
    <div class="row wrap">
      <form class="sh" id="cert-choose" style={{ width: '640px' }}><CertificateSheet entry={{ ...choose, cause, person }} /></form>
      <W id="cert-wrong" w={640}><CertificateSheet entry={wrong} /></W>
      <W id="cert-wrong-signed" w={640}><CertificateSheet entry={wrong} signature="clerk" signed={n} stamp="fresh" /></W>
      <W id="cert-moll" w={640}><CertificateSheet entry={wrong} signature="moll" signed={n} stamp="fresh" /></W>
      <W id="cert-chosen" w={640}><CertificateSheet entry={{ ...choose, cause: 'walnut', person: 'casimir', disabled: true }} signature="clerk" signed={0.55} /></W>
      <W id="cert-final" w={640}><CertificateSheet entry={final} signature="clerk" stamp="dry" /></W>
    </div>
    <h2>The slip</h2>
    <div class="row wrap">{[0, 1, 6, 7, 15].map((k) => <W id={`tally-${k}`} w={340}><TallySlip rows={k ? rows : rows.filter((r) => !r.label.startsWith('Sig'))} commendations={prizes.slice(0, k)} closing={k === 15 ? 'That is all of them.' : k ? `${15 - k} more were not given out. They are given for curiosity.` : 'None this time. There are 15. They are given for curiosity.'} /></W>)}</div>
    <div class="row wrap">{[4, 5, 6].map((k) => <W id={`tally-worst-${k}`} w={340}><TallySlip rows={rows} commendations={[...prizes].sort((a, b) => b.text.length - a.text.length).slice(0, k)} closing={`${15 - k} more were not given out. They are given for curiosity.`} /></W>)}</div>
    <h2>On a phone</h2>
    <div class="row wrap"><W id="cert-phone" w={366}><CertificateSheet entry={final} signature="clerk" stamp="dry" /></W><form class="sh" id="cert-phone-choose" style={{ width: '366px' }}><CertificateSheet entry={{ ...choose, onCause() {}, onPerson() {}, cause: 'walnut', person: 'olle', disabled: true }} /></form></div>
  </>;
}
render(<main><style>{css}</style>
  {q.get('view') !== 'full' && <div class="desk" id="desk">{ids.map((id) => <Thumb id={id} />)}</div>}
  {q.get('view') !== 'desk' && ids.map((id) => <section id={id}><h2>{PAPER_META[id].title}</h2><div class="row">{(['front', 'back', 'lit'] as const).map((side) => <div class="sh" id={`${id}-${side}`}><PaperView id={id} side={side} /></div>)}</div></section>)}
  {(!only || only.includes('certificate' as PaperId)) && <section id="certificates"><Certificates /></section>}
</main>, document.getElementById('app')!);
