import { AudioCategoryId, AudioSettingsMap } from '../../types/project';

/**
 * Respectful, synthesized Web Audio ambient system with independent per-category
 * volume and mute controls (no external audio files required initially).
 */
export class AmbientAudioSystem {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private categoryGains: Record<AudioCategoryId, GainNode | null> = {
    footsteps: null,
    crowd: null,
    wind: null,
    mosque: null
  };
  private startedAmbience = false;

  public state: AudioSettingsMap = {
    footsteps: { volume: 0.45, muted: false },
    crowd: { volume: 0.25, muted: false },
    wind: { volume: 0.2, muted: false },
    mosque: { volume: 0.25, muted: false }
  };

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.35;
      this.masterGain.connect(this.ctx.destination);

      (['footsteps', 'crowd', 'wind', 'mosque'] as AudioCategoryId[]).forEach((cat) => {
        if (!this.ctx || !this.masterGain) return;
        const g = this.ctx.createGain();
        g.gain.value = this.getEffectiveGain(cat);
        g.connect(this.masterGain);
        this.categoryGains[cat] = g;
      });
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.startedAmbience && this.ctx) {
      this.startedAmbience = true;
      this.startSoftNoiseBed('crowd', 420, 0.035);
      this.startSoftNoiseBed('wind', 240, 0.03);
      this.startGentleDrone('mosque', 146.83, 0.018);
    }
  }

  private getEffectiveGain(cat: AudioCategoryId): number {
    const s = this.state[cat];
    return s.muted ? 0 : Math.max(0, Math.min(1, s.volume));
  }

  private applyCategoryGain(cat: AudioCategoryId): void {
    const gainNode = this.categoryGains[cat];
    if (gainNode && this.ctx) {
      gainNode.gain.setTargetAtTime(this.getEffectiveGain(cat), this.ctx.currentTime, 0.05);
    }
  }

  public setCategoryVolume(cat: AudioCategoryId, volume: number): void {
    this.state[cat].volume = Math.max(0, Math.min(1, volume));
    this.applyCategoryGain(cat);
  }

  public toggleCategoryMute(cat: AudioCategoryId): void {
    this.state[cat].muted = !this.state[cat].muted;
    this.applyCategoryGain(cat);
  }

  public playFootstep(): void {
    this.unlock();
    const target = this.categoryGains.footsteps;
    if (!this.ctx || !target || this.state.footsteps.muted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.055);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(target);

    osc.start(now);
    osc.stop(now + 0.065);
  }

  private startSoftNoiseBed(
    cat: 'crowd' | 'wind',
    filterFreq: number,
    baseAmp: number
  ): void {
    const target = this.categoryGains[cat];
    if (!this.ctx || !target) return;

    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.7;

    const amp = this.ctx.createGain();
    amp.gain.value = baseAmp;

    noise.connect(filter);
    filter.connect(amp);
    amp.connect(target);
    noise.start();
  }

  private startGentleDrone(cat: 'mosque', freqHz: number, baseAmp: number): void {
    const target = this.categoryGains[cat];
    if (!this.ctx || !target) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freqHz;

    const amp = this.ctx.createGain();
    amp.gain.value = baseAmp;

    osc.connect(amp);
    amp.connect(target);
    osc.start();
  }

  public destroy(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.startedAmbience = false;
  }
}
