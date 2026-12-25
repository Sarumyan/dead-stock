/* The computer alone. ?w=900&h=640 size, ?box=8 starts at that box, ?mail=thump puts the disk on the desk, ?disk=1 puts it in, ?office=fake */
import { render } from 'preact';
import * as state from '../src/state';
import { Computer } from '../src/computer/Computer';
import { MAIL } from '../src/story/mail';
import type { Office } from '../src/db/contract';

const q = new URLSearchParams(location.search);
const size = document.getElementById('screen')!.style;
if (q.has('w')) size.setProperty('--w', `${q.get('w')}px`);
if (q.has('h')) size.setProperty('--h', `${q.get('h')}px`);

async function open(): Promise<Office> {
  if (q.get('office') !== 'fake') {
    try { return await (await import('../src/db/engine')).openOffice(); } catch (e) { console.warn('fake office:', String(e)); }
  }
  return (await import('./computer-fake')).fakeOffice();
}
const office = await open();
state.setOffice(office);
state.start();
state.openMail();
if (q.has('box')) { state.current.value = Number(q.get('box')) - 1; if (state.current.value > 5) state.act.value = 'two'; }
if (q.has('mail')) state.mailLog.value = [...state.mailLog.value, MAIL[q.get('mail')!]];
if (q.has('disk')) state.insertDisk();
Object.assign(window, { state, office });
render(<Computer />, document.getElementById('screen')!);
