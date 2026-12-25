import { sound, TUBE_ARRIVES_MS } from '../src/audio/sound';
import type { SoundName } from '../src/audio/contract';
const NAMES: SoundName[] = ['tubeWhoosh', 'tubeThump', 'capsuleOpen', 'capsuleSend', 'stampYes', 'stampNo', 'pen', 'ruler', 'paper', 'paperFlip', 'paperDown', 'attach', 'card', 'sealOpen', 'lampOn', 'lampOff', 'key', 'run', 'rows', 'error', 'floppy', 'reward', 'fire', 'bark'];
const button = (where: string, text: string, click: (b: HTMLButtonElement) => void) => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = text;
  b.onclick = () => { sound.unlock(); click(b); };
  document.getElementById(where)!.append(b);
  return b;
};
const toggle = (text: string, set: (on: boolean) => void) => {
  const b = button('places', text, () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); set(on); });
  b.setAttribute('aria-pressed', 'false');
};
toggle('Rainy evening', (on) => sound.ambience(on));
toggle('Radio', (on) => sound.radio(on));
toggle('Mute', (on) => sound.setMuted(on));
const later = (list: [number, SoundName][]) => list.forEach(([ms, n]) => setTimeout(() => sound.play(n), ms));
button('scenes', 'Post arrives', () => later([[0, 'tubeWhoosh'], [TUBE_ARRIVES_MS, 'tubeThump'], [TUBE_ARRIVES_MS + 1100, 'capsuleOpen'], [TUBE_ARRIVES_MS + 1800, 'paper']]));
button('scenes', 'A box is approved', () => later([[0, 'attach'], [900, 'stampYes'], [1700, 'reward']]));
button('scenes', 'Sign, then the ruler', () => later([[0, 'pen'], [2200, 'ruler']]));
button('scenes', 'Thump in the dark', () => { sound.radio(false); later([[2500, 'tubeThump']]); });
for (const n of NAMES) button('fx', n, () => sound.play(n));
const box = document.getElementById('type')!;
box.addEventListener('focus', () => sound.unlock());
box.addEventListener('keydown', (e) => sound.play((e as KeyboardEvent).key === 'Enter' ? 'run' : 'key'));
