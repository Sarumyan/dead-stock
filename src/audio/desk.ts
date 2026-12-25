/* The mixing desk: everything meets here. Works the same on a live and on an offline context. */
import type { SoundName } from './contract';
import type { Rng } from './clay';
import { RECIPES, render } from './effects';
import { impulse, officeLoops, officeScene, toBuffer, type Scene } from './rooms';
import { radioScene } from './radio';

export interface Desk {
  /** A new performance of the sound, ready to be played. */
  make(name: SoundName): AudioBuffer;
  play(name: SoundName, buffer: AudioBuffer, at: number): AudioBufferSourceNode;
  office(from: number): Scene;
  radio(from: number): Scene;
  /** Slow work that can be done early, in small steps. */
  warm: (() => void)[];
  /** Last gain before the loudspeaker. */
  master: GainNode;
}

export function buildDesk(ctx: BaseAudioContext, rng: Rng, open = 1): Desk {
  const master = ctx.createGain(); master.gain.value = open;
  // Browsers add make-up gain to this compressor by themselves; `trim` takes it back.
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 2.5; comp.attack.value = 0.006; comp.release.value = 0.22;
  const trim = ctx.createGain(); trim.gain.value = 0.56;
  comp.connect(trim).connect(master).connect(ctx.destination);

  const mix = ctx.createGain(); mix.connect(comp);
  const room = ctx.createGain();
  const walls = ctx.createConvolver(); walls.normalize = false; walls.buffer = impulse(ctx, 0.55, 0.095, 2600, rng);
  const roomOut = ctx.createGain(); roomOut.gain.value = 0.55;
  // Bass does not belong in a small room's echo: it only makes things boom.
  const lean = ctx.createBiquadFilter(); lean.type = 'highpass'; lean.frequency.value = 190; lean.Q.value = 0.5;
  room.connect(lean).connect(walls).connect(roomOut).connect(mix);

  const loops = officeLoops(ctx, rng);
  return {
    master,
    warm: Object.values(loops),
    make: (name) => toBuffer(ctx, [render(name, ctx.sampleRate, rng)]),
    play(name, buffer, at) {
      const s = ctx.createBufferSource(); s.buffer = buffer;
      const send = ctx.createGain(); send.gain.value = RECIPES[name].room;
      s.connect(mix); s.connect(send).connect(room);
      s.onended = () => { s.disconnect(); send.disconnect(); };
      s.start(at);
      return s;
    },
    office: (from) => officeScene(ctx, mix, room, rng, from, loops),
    radio: (from) => radioScene(ctx, mix, rng, from),
  };
}
