import type { Volume } from '@dbulk/game-shell';
import type { GameEvent } from './game.ts';

const VOLUME = 0.08;

const tones: Record<GameEvent, { pitch: number, seconds: number }> = {
  grub: { pitch: 459, seconds: 0.04 },
  armed: { pitch: 330, seconds: 0.08 },
  trapped: { pitch: 880, seconds: 0.2 },
  caught: { pitch: 150, seconds: 0.35 },
  over: { pitch: 110, seconds: 0.6 },
  picked: { pitch: 620, seconds: 0.1 },
  spotted: { pitch: 980, seconds: 0.12 },
  eaten: { pitch: 740, seconds: 0.15 },
  burrow: { pitch: 240, seconds: 0.18 },
  won: { pitch: 690, seconds: 0.3 }
};

export class Sound {
  private readonly volume: Volume;
  private context: AudioContext | undefined;

  constructor (volume: Volume) {
    this.volume = volume;
  }

  /** Browsers only allow sound after a click or key press, so call this from one */
  unlock (): void {
    this.context ??= new AudioContext();
    this.context.resume().catch(() => { }); // closed while the browser was still holding sound back
  }

  /** Lets go of the browser's audio when the game leaves the page. The next unlock() starts it again. */
  close (): void {
    void this.context?.close();
    this.context = undefined;
  }

  play (event: GameEvent): void {
    const volume = this.volume.of('effects');
    if (volume === 0 || this.context === undefined) {
      return;
    }
    const { pitch, seconds } = tones[event];
    const oscillator = new OscillatorNode(this.context, { type: 'square', frequency: pitch });
    const gain = new GainNode(this.context, { gain: VOLUME * volume });
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start();
    oscillator.stop(this.context.currentTime + seconds);
  }
}
