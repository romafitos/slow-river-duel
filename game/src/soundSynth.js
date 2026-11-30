// Small WebAudio synthesiser for the fight sounds: punchy noise thumps for hits, a bright tick for blocks,
// a rising sweep for supers and a low gong for K.O. No audio files; it starts on the first key or click.

export class SoundSynth {
  constructor() { this.ctx = null; this.muted = false; }

  wake() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type = 'square', vol = 0.12, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + dur);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = lowpass;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start();
  }

  play(events) {
    for (const e of events) {
      if (e.type === 'hit') { this.noise(e.heavy ? 0.22 : 0.1, e.heavy ? 0.5 : 0.3, e.heavy ? 900 : 2200); this.tone(e.heavy ? 90 : 160, 0.12, 'sine', 0.3, 0.5); }
      else if (e.type === 'block') { this.tone(1400, 0.06, 'triangle', 0.12); this.noise(0.05, 0.15, 5000); }
      else if (e.type === 'super') this.tone(220, 0.5, 'sawtooth', 0.1, 4);
      else if (e.type === 'ko') { this.tone(70, 1.2, 'sine', 0.4, 0.6); this.noise(0.4, 0.4, 600); }
      else if (e.type === 'fight') this.tone(660, 0.18, 'square', 0.08, 1.5);
      else if (e.type === 'roundStart') this.tone(330, 0.2, 'square', 0.06);
    }
  }
}
