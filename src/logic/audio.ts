type SoundId =
  | "move"
  | "rotate"
  | "drop"
  | "line"
  | "tetris"
  | "achievement"
  | "pause"
  | "theme";

interface SoundConfig {
  frequency: number;
  duration: number;
  type: OscillatorType;
  gain: number;
}

const SOUND_MAP: Record<SoundId, SoundConfig[]> = {
  move: [
    { frequency: 480, duration: 0.04, type: "square", gain: 0.2 }
  ],
  rotate: [
    { frequency: 620, duration: 0.05, type: "triangle", gain: 0.25 }
  ],
  drop: [
    { frequency: 220, duration: 0.1, type: "sawtooth", gain: 0.3 }
  ],
  line: [
    { frequency: 880, duration: 0.12, type: "square", gain: 0.25 }
  ],
  tetris: [
    { frequency: 440, duration: 0.12, type: "triangle", gain: 0.3 },
    { frequency: 660, duration: 0.16, type: "triangle", gain: 0.3 }
  ],
  achievement: [
    { frequency: 523.25, duration: 0.2, type: "sine", gain: 0.28 },
    { frequency: 659.25, duration: 0.2, type: "sine", gain: 0.28 }
  ],
  pause: [
    { frequency: 240, duration: 0.08, type: "sine", gain: 0.2 }
  ],
  theme: [
    { frequency: 261.63, duration: 0.4, type: "triangle", gain: 0.15 },
    { frequency: 329.63, duration: 0.4, type: "triangle", gain: 0.15 }
  ]
};

export class Soundscape {
  private context: AudioContext | null = null;
  private masterGain?: GainNode;
  private volume = 0.6;
  private enabled = true;

  getVolume() {
    return this.volume;
  }

  setVolume(value: number) {
    this.volume = Math.min(1, Math.max(0, value));
    if (this.masterGain) {
      this.masterGain.gain.value = this.volume;
    }
  }

  toggle(value?: boolean) {
    this.enabled = typeof value === "boolean" ? value : !this.enabled;
  }

  async play(id: SoundId) {
    if (!this.enabled || this.volume <= 0) {
      return;
    }

    const config = SOUND_MAP[id];
    if (!config) {
      return;
    }

    const ctx = await this.getContext();
    const now = ctx.currentTime;

    config.forEach((sound, index) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();

      oscillator.type = sound.type;
      oscillator.frequency.setValueAtTime(sound.frequency, now + index * 0.02);

      gain.gain.value = sound.gain;
      gain.gain.setTargetAtTime(0, now + sound.duration + index * 0.02, 0.05);

      oscillator.connect(gain);
      gain.connect(this.masterGain ?? ctx.destination);
      oscillator.start(now + index * 0.02);
      oscillator.stop(now + sound.duration + index * 0.04);
    });
  }

  private async getContext() {
    if (this.context) {
      return this.context;
    }
    const ctx = new AudioContext();
    this.context = ctx;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(ctx.destination);
    await ctx.resume();
    return ctx;
  }
}

export const soundscape = new Soundscape();
