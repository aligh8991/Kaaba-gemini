export type AudioCategoryId = 'footsteps' | 'crowd' | 'wind' | 'mosque';

export interface CategoryAudioState {
  volume: number; // 0..1
  muted: boolean;
}

/**
 * Procedural Web Audio synthesizer for respectful ambient categories:
 * footsteps, natural crowd ambience, wind/environment, and calm mosque ambience.
 */
export class AmbientAudioSystem {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private crowdGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private mosqueGain: GainNode | null = null;
  private initialized = false;

  public state: Record<AudioCategoryId, CategoryAudioState> = {
    footsteps: { volume: 0.55, muted: false },
    crowd: { volume: 0.35, muted: false },
    wind: { volume: 0.3, muted: false },
    mosque: { volume: 0.25, muted: false }
  };

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.initialized && this.ctx) {
      this.setupAmbientLoops(this.ctx);
      this.initialized = true;
    }

    this.applyCategoryGains();
  }

  public setCategoryVolume(cat: AudioCategoryId, volume: number): void {
    this.state[cat].volume = Math.max(0, Math.min(1, volume));
    this.applyCategoryGains();
  }

  public toggleCategoryMute(cat: AudioCategoryId): void {
    this.state[cat].muted = !this.state[cat].muted;
    this.applyCategoryGains();
  }

  public playFootstep(): void {
    const st = this.state.footsteps;
    if (st.muted || st.volume <= 0) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.055);

    const peak = 0.08 * st.volume;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.065);
  }

  public destroy(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.initialized = false;
    }
  }

  private setupAmbientLoops(ctx: AudioContext): void {
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.65;
    this.masterGain.connect(ctx.destination);

    // Filtered noise buffer for soft crowd & wind textures
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.5;
    }

    // Crowd ambience (warm low-mid murmur)
    const crowdSrc = ctx.createBufferSource();
    crowdSrc.buffer = noiseBuffer;
    crowdSrc.loop = true;
    const crowdFilter = ctx.createBiquadFilter();
    crowdFilter.type = 'bandpass';
    crowdFilter.frequency.value = 420;
    crowdFilter.Q.value = 0.7;
    this.crowdGain = ctx.createGain();
    crowdSrc.connect(crowdFilter);
    crowdFilter.connect(this.crowdGain);
    this.crowdGain.connect(this.masterGain);
    crowdSrc.start();

    // Wind / breeze ambience (gentle airy filter)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 220;
    this.windGain = ctx.createGain();
    windSrc.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSrc.start();

    // Calm mosque ambience (soft harmonic drone)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.value = 146.83; // D3
    osc2.frequency.value = 220.0; // A3
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 340;
    this.mosqueGain = ctx.createGain();
    osc1.connect(droneFilter);
    osc2.connect(droneFilter);
    droneFilter.connect(this.mosqueGain);
    this.mosqueGain.connect(this.masterGain);
    osc1.start();
    osc2.start();
  }

  private applyCategoryGains(): void {
    if (!this.crowdGain || !this.windGain || !this.mosqueGain) return;
    this.crowdGain.gain.value = this.state.crowd.muted ? 0 : this.state.crowd.volume * 0.14;
    this.windGain.gain.value = this.state.wind.muted ? 0 : this.state.wind.volume * 0.12;
    this.mosqueGain.gain.value = this.state.mosque.muted ? 0 : this.state.mosque.volume * 0.045;
  }
}
