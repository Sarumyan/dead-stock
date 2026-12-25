import { act, lampOn, papers, seenPapers } from '../state';
import { capsule, certificate, lean, scene, stamps, tab, type Tab } from './flow';
import { geo, px } from './geo';
import { Lamp, Light } from './Lamp';
import { Hands, Pile } from './Papers';
import { Floppy, MonitorShell, Question, Screen, SoundKnob } from './Monitor';
import { Form9 } from './Form9';
import { Message, Tube } from './Tube';
import { Certificate, Commendation, Credits, LastPage, Lines, ParcelBox } from './Endings';
import { Title } from './Title';

const DROPS = Array.from({ length: 16 }, (_, i) => ({ x: (i * 61.8) % 100, d: 2.6 + ((i * 7) % 5) * 0.7, w: -((i * 13) % 9) }));

function Room() {
  const { W, vh, deskY } = geo.value;
  return (
    <div class="room" aria-hidden="true">
      <div class="wall" style={px({ width: W, height: deskY + 2 })}>
        <div class="window" style={px({ height: deskY - 14 })}>
          <div class="street" />
          {DROPS.map((r, i) => <i key={i} class="run" style={px({ left: `${r.x}%`, animationDuration: `${r.d * 2.4}s`, animationDelay: `${r.w}s` })} />)}
          <div class="frame" />
        </div>
      </div>
      <div class="lino" style={px({ width: W, top: deskY, height: vh - deskY })}><div class="moon" /></div>
    </div>
  );
}

function Tabs() {
  const fresh = papers.value.filter((p) => !seenPapers.value.includes(p)).length;
  const items: [Tab, string, string][] = [
    ['computer', 'Computer', ''], ['papers', 'Papers', fresh ? `${fresh} new` : ''], ['form', 'Form 9', capsule.value ? 'Message' : ''],
  ];
  return (
    <nav class="tabs" role="tablist" aria-label="Parts of the desk">
      {items.map(([id, name, note]) => <button key={id} type="button" role="tab" aria-selected={tab.value === id} onClick={() => { tab.value = id; }}>{name}{note && <em>{note}</em>}</button>)}
    </nav>
  );
}

function Desk() {
  const g = geo.value;
  const shift = lean.value === 'right' ? -g.lean : 0;
  const busy = !!certificate.value || scene.value !== 'desk';
  return (
    <>
      <main class={`stage ${g.phone ? `phone tab-${tab.value}` : ''} ${lampOn.value ? 'lamp-on' : 'lamp-off'}`} style={px({ width: g.W, height: g.vh, transform: `translate3d(${shift}px,0,0)` })} inert={busy}>
        <h1 class="sr">Dead Stock</h1>
        <Room />
        <div class="zone z-monitor"><MonitorShell /></div>
        <div class="zone z-lamp"><Lamp /></div>
        <div class="zone z-tube"><Tube /></div>
        <div class="zone z-form"><Form9 /></div>
        <div class="zone z-papers"><Pile /><ParcelBox />{g.phone && <SoundKnob />}</div>
        <div class="zone z-monitor"><Question />{!g.phone && <SoundKnob />}</div>
        <Light />
        <div class="zone z-screen"><Screen /></div>
        <div class="zone z-over"><Floppy /><Hands /></div>
        <div class="zone z-over z-message"><Message /></div>
        {g.phone && <Tabs />}
      </main>
      {scene.value === 'desk' && !certificate.value && stamps.value[0] && <Commendation id={stamps.value[0]} key={stamps.value[0]} />}
      <Certificate />
      {scene.value === 'credits' && <Credits />}
      {scene.value === 'lines' && <Lines />}
      {scene.value === 'last' && <LastPage />}
    </>
  );
}

export function App() {
  return <div class="office">{act.value === 'title' ? <Title /> : <Desk />}</div>;
}
