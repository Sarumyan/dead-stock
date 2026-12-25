import { act, lampGreen, lampOn, openPapers, papers, seenPapers } from '../state';
import { capsule, certificate, given, night, putOneAway, scene, tab, type Tab } from './flow';
import { geo, px } from './geo';
import { Lamp, Light, Radio } from './Lamp';
import { Carried, Hands, Pile } from './Papers';
import { Floppy, MonitorShell, Question, Screen, SoundKnob, SoundLabel } from './Monitor';
import { Form9 } from './Form9';
import { Message, Tube } from './Tube';
import { Certificate, Commendation, Credits, Dawn, LastPage, Lines, ParcelBox, Wrapping } from './Endings';
import { Title } from './Title';

const DROPS = Array.from({ length: 16 }, (_, i) => ({ x: (i * 61.8) % 100, d: 2.6 + ((i * 7) % 5) * 0.7, w: -((i * 13) % 9) }));

function Room() {
  const { vw: W, vh, deskY } = geo.value;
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

/* A click beside a letter puts it away. Only the empty desk and the wall count: a paper may stay open while the player
   types at the computer, and a drag that ends out here is not a click. */
let pressed = false;
const empty = (e: Event) => !!(e.target as Element).closest?.('.room');

function Desk() {
  const g = geo.value;
  const busy = !!certificate.value || !!night.value || scene.value !== 'desk';
  return (
    <>
      <main class={`stage ${g.phone ? `phone tab-${tab.value}` : ''} ${openPapers.value.includes('letter') ? 'hushed' : ''} ${lampOn.value ? 'lamp-on' : 'lamp-off'} ${lampGreen.value ? 'green-light' : ''}`} style={px({ width: g.vw, height: g.vh })} inert={busy}
        onPointerDown={(e) => { pressed = e.button === 0 && empty(e); }} onClick={(e) => { if (pressed && empty(e)) putOneAway(); pressed = false; }}>
        <h1 class="sr">Dead Stock</h1>
        <Room />
        <div class="zone z-monitor"><MonitorShell /></div>
        <div class="zone z-lamp"><Radio /><Lamp /></div>
        <div class="zone z-tube"><Tube /></div>
        <div class="zone z-form"><Form9 />{given.value?.at === 'form' && <Commendation />}</div>
        <div class="zone z-papers"><Wrapping /><Pile /><ParcelBox />{given.value?.at === 'desk' && <Commendation />}{g.phone && <SoundKnob />}</div>
        <div class="zone z-monitor"><Question />{!g.phone && <SoundKnob />}</div>
        <Light />
        <div class="zone z-screen"><Screen /><SoundLabel /></div>
        <div class="zone z-over"><Floppy /><Hands /><Carried /></div>
        <div class="zone z-over z-message"><Message /></div>
        {g.phone && <Tabs />}
      </main>
      <Dawn />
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
