import { render } from 'preact';
import { PAPER_META, PaperView } from '../src/papers';
import type { PaperId } from '../src/types';

const q = new URLSearchParams(location.search), only = q.get('id')?.split(','), ids = (Object.keys(PAPER_META) as PaperId[]).filter((i) => !only || only.includes(i));
const css = `body{margin:0;background:#1f4a48;color:#ffdf9e;font:16px/1.4 sans-serif}main{padding:28px}section{margin-bottom:48px}h2{font-size:18px;margin:0 0 12px}.row{display:flex;gap:28px;align-items:flex-start}.sh{filter:drop-shadow(0 2px 3px #0007) drop-shadow(0 10px 18px #0005)}.desk{display:flex;flex-wrap:wrap;gap:22px;align-items:flex-start;margin-bottom:44px}`;
const Thumb = ({ id }: { id: PaperId }) => { const { width: w, height: h } = PAPER_META[id], k = 0.22; return <div class="sh" style={{ width: `${w * k}px`, height: `${h * k}px` }}><div style={{ transform: `scale(${k})`, transformOrigin: '0 0' }}><PaperView id={id} side="front" /></div></div>; };
render(<main><style>{css}</style>
  {q.get('view') !== 'full' && <div class="desk" id="desk">{ids.map((id) => <Thumb id={id} />)}</div>}
  {q.get('view') !== 'desk' && ids.map((id) => <section id={id}><h2>{PAPER_META[id].title}</h2><div class="row">{(['front', 'back', 'lit'] as const).map((side) => <div class="sh" id={`${id}-${side}`}><PaperView id={id} side={side} /></div>)}</div></section>)}
</main>, document.getElementById('app')!);
