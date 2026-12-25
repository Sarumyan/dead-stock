export type SoundName =
  | 'key' | 'run' | 'rows' | 'error' | 'attach' | 'stampYes' | 'stampNo' | 'paper' | 'paperFlip' | 'paperDown'
  | 'lampOn' | 'lampOff' | 'tubeWhoosh' | 'tubeThump' | 'capsuleOpen' | 'capsuleSend' | 'floppy' | 'card' | 'sealOpen'
  | 'pen' | 'ruler' | 'reward' | 'fire' | 'bark';
export interface Sound {
  /** Call once from a user gesture. Safe to call again. */
  unlock(): void;
  play(name: SoundName): void;
  /** Quiet room: rain on the window, the monitor's hum, now and then a pipe. */
  ambience(on: boolean): void;
  /** A slow, slightly wrong accordion waltz from a radio far away. */
  radio(on: boolean): void;
  setMuted(muted: boolean): void;
}
