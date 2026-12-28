// Synthesized Web Audio sound effects for "طاولة الجلسة"
// Zero external audio files required; works offline on Local WiFi.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = localStorage.getItem('tawla_muted') === '1';
      } catch {
        this.muted = false;
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
    try {
      localStorage.setItem('tawla_muted', val ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    startOffset = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, volume = 0.12, startOffset = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.4, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  public playSelect(): void {
    this.playTone(540, 0.07, 'triangle', 0.1, 0, 720);
  }

  public playJoin(): void {
    // Warm Moroccan-inspired plucked chime
    this.playTone(392, 0.18, 'triangle', 0.12, 0);
    this.playTone(494, 0.18, 'triangle', 0.12, 0.07);
    this.playTone(587.3, 0.28, 'sine', 0.14, 0.14);
  }

  public playGameStart(): void {
    this.playNoise(0.09, 1200, 0.1, 0);
    this.playTone(330, 0.15, 'triangle', 0.13, 0.04);
    this.playTone(440, 0.15, 'triangle', 0.13, 0.14);
    this.playTone(554.37, 0.15, 'triangle', 0.13, 0.24);
    this.playTone(659.25, 0.35, 'triangle', 0.16, 0.34);
  }

  public playQuestionReveal(): void {
    this.playNoise(0.14, 900, 0.09, 0);
    this.playTone(440, 0.16, 'sine', 0.1, 0.05, 587);
  }

  public playAnswerLock(): void {
    this.playTone(660, 0.08, 'sine', 0.08, 0, 780);
  }

  public playTick(urgent = false): void {
    if (urgent) {
      this.playTone(880, 0.06, 'square', 0.06, 0, 660);
    } else {
      this.playTone(520, 0.04, 'sine', 0.035, 0);
    }
  }

  public playCorrect(): void {
    this.playTone(523.25, 0.14, 'triangle', 0.15, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.15, 0.09);
    this.playTone(783.99, 0.22, 'triangle', 0.16, 0.18);
    this.playTone(1046.5, 0.38, 'sine', 0.14, 0.28);
  }

  public playWrong(): void {
    // Playful comic wah-wah descending tone
    this.playTone(293.66, 0.22, 'sawtooth', 0.09, 0, 265);
    this.playTone(261.63, 0.22, 'sawtooth', 0.09, 0.21, 220);
    this.playTone(196, 0.48, 'sawtooth', 0.08, 0.42, 165);
  }

  public playCardFlip(): void {
    this.playNoise(0.11, 2000, 0.16, 0);
    this.playTone(320, 0.08, 'triangle', 0.1, 0.04, 620);
  }

  public playDrumroll(): void {
    // Playful rhythmic darbuka/snare suspense roll
    const beats = 12;
    for (let i = 0; i < beats; i += 1) {
      const t = i * 0.075;
      const vol = 0.05 + (i / beats) * 0.11;
      this.playNoise(0.055, i % 2 === 0 ? 450 : 1100, vol, t);
      if (i % 3 === 0) {
        this.playTone(120 + i * 4, 0.06, 'sine', vol * 0.9, t, 85);
      }
    }
    this.playTone(440, 0.45, 'triangle', 0.16, beats * 0.075);
    this.playTone(554.37, 0.45, 'triangle', 0.13, beats * 0.075);
  }

  public playWinnerFanfare(): void {
    const notes = [
      { f: 523.25, t: 0, d: 0.14 },
      { f: 523.25, t: 0.14, d: 0.14 },
      { f: 659.25, t: 0.28, d: 0.14 },
      { f: 783.99, t: 0.42, d: 0.26 },
      { f: 659.25, t: 0.68, d: 0.14 },
      { f: 1046.5, t: 0.82, d: 0.55 },
    ];
    notes.forEach((n) => {
      this.playTone(n.f, n.d, 'triangle', 0.16, n.t);
      this.playTone(n.f * 0.5, n.d, 'sine', 0.08, n.t);
    });
    // subtle sparkle shimmer
    this.playNoise(0.35, 3600, 0.04, 0.82);
  }

  public playPunishmentDone(): void {
    this.playTone(440, 0.12, 'triangle', 0.14, 0);
    this.playTone(554.37, 0.12, 'triangle', 0.14, 0.08);
    this.playTone(659.25, 0.16, 'triangle', 0.14, 0.16);
    this.playTone(880, 0.36, 'sine', 0.16, 0.24);
  }
}

export const sound = new SoundEngine();
