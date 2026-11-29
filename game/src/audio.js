// Synthesized sound effects: short oscillator and noise bursts, no audio files.
// The context is created on the first key press or click, as browsers require.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.noise = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const len = this.ctx.sampleRate * 0.3;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  }

  tone(freq, seconds, { type = 'square', gain = 0.12, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds);
  }

  thud(seconds, gain, freq) {
    if (!this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, this.ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + seconds);
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start();
    src.stop(this.ctx.currentTime + seconds);
  }

  whiff() { this.thud(0.08, 0.05, 2400); }
  jabHit() { this.thud(0.1, 0.22, 900); this.tone(180, 0.08, { type: 'triangle', gain: 0.1, slideTo: 90 }); }
  kickHit() { this.thud(0.16, 0.3, 600); this.tone(120, 0.14, { type: 'triangle', gain: 0.14, slideTo: 55 }); }
  block() { this.tone(620, 0.06, { type: 'square', gain: 0.07 }); this.thud(0.05, 0.08, 3000); }
  jump() { this.tone(300, 0.12, { type: 'sine', gain: 0.06, slideTo: 520 }); }
  dash() { this.thud(0.14, 0.1, 1800); }
  round() { this.tone(440, 0.12, { gain: 0.1 }); this.tone(660, 0.16, { gain: 0.1, delay: 0.13 }); }
  fight() { this.tone(880, 0.2, { gain: 0.12 }); }
  ko() {
    this.tone(700, 0.5, { type: 'sawtooth', gain: 0.14, slideTo: 60 });
    this.thud(0.35, 0.3, 500);
  }
  select() { this.tone(520, 0.08, { gain: 0.08 }); this.tone(780, 0.1, { gain: 0.08, delay: 0.07 }); }
}
