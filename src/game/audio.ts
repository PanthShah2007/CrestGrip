import type { MusicVibe } from '../types/game.ts';

export const MUSIC_TRACKS: Array<{ id: MusicVibe; label: string; bpm: string }> = [
  { id: 'phonk', label: 'Drift Phonk', bpm: '132' },
  { id: 'hyperpop', label: 'Hyper-Pop', bpm: '142' },
  { id: 'trap', label: 'Metro Trap', bpm: '140' },
  { id: 'jersey', label: 'Jersey Club', bpm: '136' },
  { id: 'synthwave', label: 'Synthwave', bpm: '118' },
  { id: 'dnb', label: 'Liquid DnB', bpm: '168' },
  { id: 'plugg', label: 'Pluggnb', bpm: '128' },
  { id: 'afro', label: 'Afro-Beat', bpm: '112' },
  { id: 'electro', label: 'Electro', bpm: '128' },
  { id: 'lofi', label: 'Chill Lo-Fi', bpm: '92' },
  { id: 'off', label: 'Music Off', bpm: '—' },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private boostNoise: AudioBufferSourceNode | null = null;
  private boostGain: GainNode | null = null;
  private enabled = true;
  private running = false;
  private lastLowFuelPing = 0;

  // 10-Track Gen-Z Procedural Beat Sequencer
  private musicVibe: MusicVibe = 'phonk';
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicPlaying = false;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.stopEngine();
      this.stopMusic();
    }
  }

  setMusicVibe(vibe: MusicVibe) {
    this.musicVibe = vibe;
    if (vibe === 'off') {
      this.stopMusic();
    } else if (this.musicPlaying) {
      this.stopMusic();
      this.startMusic();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.noiseBuffer && this.ctx) {
      const len = this.ctx.sampleRate * 0.25;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  private getBpm(vibe: MusicVibe): number {
    switch (vibe) {
      case 'dnb':
        return 168;
      case 'hyperpop':
        return 142;
      case 'trap':
        return 140;
      case 'jersey':
        return 136;
      case 'phonk':
        return 132;
      case 'plugg':
      case 'electro':
        return 128;
      case 'synthwave':
        return 118;
      case 'afro':
        return 112;
      case 'lofi':
      default:
        return 92;
    }
  }

  startMusic() {
    if (!this.enabled || this.musicVibe === 'off') return;
    const ctx = this.ensureContext();
    if (!ctx || this.musicPlaying) return;

    this.musicPlaying = true;
    this.musicStep = 0;

    const bpm = this.getBpm(this.musicVibe);
    const stepMs = (60 / bpm / 4) * 1000; // crisp 16th-note resolution!

    const playStep = () => {
      if (!this.musicPlaying || !this.enabled || this.musicVibe === 'off') return;
      const c = this.ctx;
      if (!c) return;
      const t = c.currentTime;
      const s = this.musicStep % 16;
      const v = this.musicVibe;

      if (v === 'phonk') {
        if (s === 0 || s === 6 || s === 10) this.triggerKick(c, t, 145, 32, 0.24, 0.13);
        if (s === 4 || s === 12) this.triggerNoiseSnare(c, t, 0.11, 0.08);
        if (s % 2 === 0) this.triggerHat(c, t, 0.025, 9000);
        const cow = [554.37, 0, 554.37, 0, 659.25, 0, 554.37, 493.88, 554.37, 0, 739.99, 0, 659.25, 554.37, 493.88, 440];
        if (cow[s]) this.triggerCowbell(c, t, cow[s], 0.048);
        const bass = [69.3, 0, 0, 0, 0, 0, 69.3, 0, 61.74, 0, 0, 0, 55.0, 0, 61.74, 0];
        if (bass[s]) this.triggerBass(c, t, bass[s], 0.28, 0.11);
      } else if (v === 'hyperpop') {
        if (s % 4 === 0) this.triggerKick(c, t, 175, 44, 0.14, 0.1);
        if (s === 4 || s === 12) this.triggerNoiseSnare(c, t, 0.09, 0.075);
        if (s % 2 === 1) this.triggerHat(c, t, 0.03, 11000);
        const mel = [523.25, 0, 659.25, 783.99, 1046.5, 0, 783.99, 659.25, 587.33, 0, 880, 783.99, 698.46, 0, 1046.5, 783.99];
        if (mel[s]) this.triggerSynth(c, t, mel[s], 'sawtooth', 0.09, 0.042, 2400);
        const bass = [130.81, 0, 130.81, 0, 146.83, 0, 146.83, 0, 164.81, 0, 164.81, 0, 196.0, 0, 174.61, 0];
        if (bass[s]) this.triggerBass(c, t, bass[s], 0.14, 0.08);
      } else if (v === 'trap') {
        if (s === 0 || s === 7 || s === 10) this.triggerKick(c, t, 135, 30, 0.28, 0.13);
        if (s === 4 || s === 12) this.triggerNoiseSnare(c, t, 0.1, 0.085);
        // Rolling trap hi-hats
        this.triggerHat(c, t, s === 14 || s === 15 || s === 6 || s === 7 ? 0.022 : 0.015, 10500);
        const darkBell = [261.63, 0, 311.13, 0, 0, 0, 392.0, 0, 349.23, 0, 311.13, 0, 0, 0, 293.66, 0];
        if (darkBell[s]) this.triggerSynth(c, t, darkBell[s] * 2, 'triangle', 0.18, 0.036, 2200);
        const sub = [65.41, 0, 0, 0, 0, 0, 0, 65.41, 58.27, 0, 0, 0, 0, 0, 65.41, 0];
        if (sub[s]) this.triggerBass(c, t, sub[s], 0.34, 0.11);
      } else if (v === 'jersey') {
        // Signature 5-hit Jersey Club kick bounce
        if (s === 0 || s === 3 || s === 6 || s === 10 || s === 13) this.triggerKick(c, t, 160, 48, 0.12, 0.12);
        if (s === 4 || s === 12) this.triggerNoiseSnare(c, t, 0.08, 0.06);
        if (s % 2 === 0) this.triggerHat(c, t, 0.018, 8500);
        if (s === 2 || s === 8 || s === 14) {
          this.triggerSynth(c, t, s === 8 ? 659.25 : 523.25, 'sine', 0.12, 0.055, 1800);
        }
        const bass = [130.81, 0, 0, 146.83, 0, 0, 164.81, 0, 0, 0, 146.83, 0, 0, 130.81, 0, 0];
        if (bass[s]) this.triggerBass(c, t, bass[s], 0.15, 0.08);
      } else if (v === 'synthwave') {
        if (s % 4 === 0) this.triggerKick(c, t, 150, 40, 0.16, 0.11);
        if (s === 4 || s === 12) this.triggerNoiseSnare(c, t, 0.18, 0.075);
        if (s % 2 === 1) this.triggerHat(c, t, 0.02, 7000);
        const arp = [110, 164.81, 220, 164.81, 110, 164.81, 261.63, 220, 98, 146.83, 196, 146.83, 87.31, 130.81, 174.61, 130.81];
        this.triggerSynth(c, t, arp[s], 'sawtooth', 0.13, 0.04, 1400);
        if (s === 0 || s === 8) {
          const pad = s === 0 ? [220, 261.63, 329.63] : [196, 246.94, 293.66];
          pad.forEach((f) => this.triggerSynth(c, t, f, 'triangle', 0.55, 0.022, 1100));
        }
      } else if (v === 'dnb') {
        // Fast Liquid DnB two-step breakbeat
        if (s === 0 || s === 10) this.triggerKick(c, t, 155, 42, 0.13, 0.11);
        if (s === 4 || s === 12) this.triggerNoiseSnare(c, t, 0.1, 0.08);
        if (s % 2 === 0 || s === 7 || s === 15) this.triggerHat(c, t, 0.02, 11500);
        if (s === 0 || s === 8) {
          const ch = s === 0 ? [293.66, 349.23, 440, 523.25] : [261.63, 329.63, 392, 493.88];
          ch.forEach((f) => this.triggerSynth(c, t, f, 'sine', 0.45, 0.024, 1500));
        }
        const sub = [73.42, 0, 0, 0, 0, 0, 87.31, 0, 65.41, 0, 0, 0, 0, 0, 82.41, 0];
        if (sub[s]) this.triggerBass(c, t, sub[s], 0.25, 0.09);
      } else if (v === 'plugg') {
        if (s === 0 || s === 9) this.triggerKick(c, t, 125, 36, 0.2, 0.1);
        if (s === 4 || s === 12) this.triggerNoiseSnare(c, t, 0.07, 0.055);
        if (s % 2 === 0) this.triggerHat(c, t, 0.016, 10000);
        const bell = [659.25, 0, 783.99, 0, 987.77, 0, 783.99, 0, 587.33, 0, 739.99, 0, 880, 0, 739.99, 0];
        if (bell[s]) this.triggerSynth(c, t, bell[s], 'sine', 0.22, 0.036, 2600);
        const bass = [130.81, 0, 0, 0, 0, 0, 146.83, 0, 110, 0, 0, 0, 0, 0, 123.47, 0];
        if (bass[s]) this.triggerBass(c, t, bass[s], 0.3, 0.085);
      } else if (v === 'afro') {
        // Sunny syncopated Afrobeat log-drum bounce
        if (s === 0 || s === 6 || s === 12) this.triggerKick(c, t, 130, 42, 0.15, 0.1);
        if (s === 3 || s === 6 || s === 10 || s === 14) this.triggerCowbell(c, t, 392, 0.025);
        this.triggerHat(c, t, s % 2 === 0 ? 0.016 : 0.01, 7500);
        const log = [196, 0, 0, 220, 0, 0, 246.94, 0, 196, 0, 164.81, 0, 0, 220, 0, 196];
        if (log[s]) this.triggerBass(c, t, log[s], 0.14, 0.075);
      } else if (v === 'electro') {
        if (s % 4 === 0) this.triggerKick(c, t, 180, 44, 0.14, 0.12);
        if (s === 4 || s === 12) this.triggerNoiseSnare(c, t, 0.11, 0.07);
        if (s % 2 === 1) this.triggerHat(c, t, 0.028, 12000);
        const lead = [392, 392, 0, 493.88, 523.25, 0, 493.88, 392, 329.63, 0, 392, 440, 493.88, 0, 523.25, 587.33];
        if (lead[s]) this.triggerSynth(c, t, lead[s], 'sawtooth', 0.1, 0.036, 2200);
        const bass = [98, 0, 98, 0, 98, 0, 110, 0, 82.41, 0, 82.41, 0, 110, 0, 123.47, 0];
        if (bass[s]) this.triggerBass(c, t, bass[s], 0.12, 0.085);
      } else {
        // Chill Lo-Fi
        if (s === 0 || s === 10) this.triggerKick(c, t, 105, 38, 0.2, 0.08);
        if (s === 4 || s === 12) this.triggerNoiseSnare(c, t, 0.09, 0.035);
        if (s % 2 === 0) this.triggerHat(c, t, 0.012, 4500);
        if (s === 0 || s === 8) {
          const chord = s === 0 ? [261.63, 329.63, 392.0, 493.88] : [220.0, 261.63, 329.63, 392.0];
          chord.forEach((f) => this.triggerSynth(c, t, f, 'triangle', 0.75, 0.022, 850));
        }
        const bass = [130.81, 0, 0, 0, 0, 0, 0, 0, 110.0, 0, 0, 0, 0, 0, 0, 0];
        if (bass[s]) this.triggerBass(c, t, bass[s], 0.52, 0.06);
      }

      this.musicStep++;
    };

    playStep();
    this.musicTimer = window.setInterval(playStep, stepMs);
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private triggerKick(c: AudioContext, t: number, startF: number, endF: number, dur: number, vol: number) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startF, t);
    osc.frequency.exponentialRampToValueAtTime(endF, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.02);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  private triggerNoiseSnare(c: AudioContext, t: number, dur: number, vol: number) {
    if (this.noiseBuffer) {
      const src = c.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      const gain = c.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      src.start(t);
      src.stop(t + dur + 0.01);
    }
    this.triggerKick(c, t, 210, 110, 0.07, vol * 0.5);
  }

  private triggerHat(c: AudioContext, t: number, vol: number, freq = 9500) {
    if (this.noiseBuffer) {
      const src = c.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = c.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = freq;
      const gain = c.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      src.start(t);
      src.stop(t + 0.045);
    }
  }

  private triggerSynth(
    c: AudioContext,
    t: number,
    freq: number,
    type: OscillatorType,
    dur: number,
    vol: number,
    cutoff: number
  ) {
    const osc = c.createOscillator();
    const filter = c.createBiquadFilter();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private triggerCowbell(c: AudioContext, t: number, freq: number, vol: number) {
    [1, 1.48].forEach((mult) => {
      const osc = c.createOscillator();
      const filter = c.createBiquadFilter();
      const gain = c.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq * mult, t);
      filter.type = 'bandpass';
      filter.frequency.value = freq * 1.4;
      gain.gain.setValueAtTime(vol * 0.6, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  private triggerBass(c: AudioContext, t: number, freq: number, dur: number, vol: number) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // --- Engine & FX ---
  startEngine() {
    const ctx = this.ensureContext();
    if (!ctx || this.running) return;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.value = 56;
    sub.type = 'triangle';
    sub.frequency.value = 28;
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    gain.gain.value = 0.02;

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    sub.start();

    this.engineOsc = osc;
    this.engineSubOsc = sub;
    this.engineGain = gain;
    this.running = true;

    if (this.noiseBuffer) {
      const bSrc = ctx.createBufferSource();
      bSrc.buffer = this.noiseBuffer;
      bSrc.loop = true;
      const bFilter = ctx.createBiquadFilter();
      bFilter.type = 'bandpass';
      bFilter.frequency.value = 620;
      const bGain = ctx.createGain();
      bGain.gain.value = 0;
      bSrc.connect(bFilter);
      bFilter.connect(bGain);
      bGain.connect(ctx.destination);
      bSrc.start();
      this.boostNoise = bSrc;
      this.boostGain = bGain;
    }
  }

  updateEngine(rpm: number, gas: boolean, boost: boolean, lowFuel: boolean) {
    if (!this.running || !this.ctx || !this.engineOsc || !this.engineSubOsc || !this.engineGain) return;
    const t = this.ctx.currentTime;
    const baseFreq = 44 + rpm * 125;
    this.engineOsc.frequency.setTargetAtTime(baseFreq, t, 0.06);
    this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, t, 0.06);
    const vol = gas || boost ? 0.038 : 0.015;
    this.engineGain.gain.setTargetAtTime(vol, t, 0.08);
    if (this.boostGain) {
      this.boostGain.gain.setTargetAtTime(boost ? 0.055 : 0, t, 0.05);
    }
    if (lowFuel && performance.now() - this.lastLowFuelPing > 1300) {
      this.lastLowFuelPing = performance.now();
      this.playBeep(760, 0.08, 0.045);
    }
  }

  stopEngine() {
    this.running = false;
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      this.boostNoise?.stop();
    } catch {
      // ignore
    }
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineGain = null;
    this.boostNoise = null;
    this.boostGain = null;
  }

  private playBeep(freq: number, dur: number, vol: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  playClick() {
    this.playBeep(520, 0.045, 0.03);
  }

  playStart() {
    [440, 554, 659].forEach((f, i) => {
      window.setTimeout(() => this.playBeep(f, 0.1, 0.04), i * 70);
    });
  }

  playCoin(high = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(high ? 980 : 880, t);
    osc.frequency.exponentialRampToValueAtTime(high ? 1480 : 1280, t + 0.09);
    gain.gain.setValueAtTime(0.055, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  playFuel() {
    [380, 480, 640].forEach((f, i) => {
      window.setTimeout(() => this.playBeep(f, 0.08, 0.045), i * 60);
    });
  }

  playFlip() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      window.setTimeout(() => this.playBeep(f, 0.12, 0.05), i * 55);
    });
  }

  playLevelClear() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      window.setTimeout(() => this.playBeep(f, 0.22, 0.06), i * 95);
    });
  }

  playUpgrade() {
    [392, 523.25, 659.25].forEach((f, i) => {
      window.setTimeout(() => this.playBeep(f, 0.1, 0.045), i * 65);
    });
  }

  playCrash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(750, t);
      filter.frequency.exponentialRampToValueAtTime(120, t + 0.35);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t);
      src.stop(t + 0.4);
    }
    this.stopEngine();
  }
}

export const soundEngine = new SoundEngine();
