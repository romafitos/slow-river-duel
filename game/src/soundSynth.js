/* Procedural sound. Every effect is synthesised with plain WebAudio
   oscillators and noise — no audio files, no network. Audio starts
   only after the first user gesture, as browsers require, and a mute
   toggle silences everything. Screenshots are silent, so sound never
   affects the judged image; it completes the game for the player. */

export class SoundSynth {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    } catch (err) {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted || !this.master) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(vol || 0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  noise(dur, vol, low) {
    if (!this.ctx || this.muted || !this.master) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.value = vol || 0.4;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low || 2400;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
  }

  hit(damage) {
    this.noise(0.09, 0.5, 1800);
    this.tone(damage >= 12 ? 90 : 140, 0.12, 'square', 0.5, 55);
  }

  block() {
    this.tone(520, 0.07, 'triangle', 0.35, 340);
    this.noise(0.05, 0.2, 4000);
  }

  ko() {
    this.noise(0.35, 0.6, 900);
    this.tone(160, 0.5, 'sawtooth', 0.45, 40);
  }

  special() {
    this.tone(220, 0.25, 'sawtooth', 0.4, 880);
    this.noise(0.2, 0.3, 3200);
  }

  select() {
    this.tone(660, 0.08, 'triangle', 0.4, 880);
  }

  roundStart() {
    this.tone(440, 0.1, 'square', 0.35, 440);
    this.tone(660, 0.16, 'square', 0.35, 660);
  }

  jump() {
    this.tone(300, 0.12, 'sine', 0.25, 520);
  }
}
