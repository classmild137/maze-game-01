// Synthesised sound only — no audio files. Soft chimes for keys and gems, a low
// shiver for wraiths, a rising arpeggio when a depth clears. M mutes.
export class SoundBank {
  constructor() { this.ctx = null; this.muted = false; }
  wake() {
    if (!this.ctx) { try { this.ctx = new AudioContext(); } catch { this.ctx = null; } }
    if (this.ctx?.state === 'suspended') this.ctx.resume();
  }
  tone(freq, seconds, type = 'sine', gain = 0.08, delay = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), amp = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + seconds + 0.02);
  }
  play(event) {
    this.wake();
    if (event === 'gem') this.tone(1180, 0.16, 'sine', 0.05);
    else if (event === 'key') { this.tone(784, 0.22, 'triangle', 0.09); this.tone(1175, 0.34, 'triangle', 0.09, 0.1); }
    else if (event === 'wraith') this.tone(220, 0.5, 'sawtooth', 0.05, 0, 82);
    else if (event === 'sealed') this.tone(164, 0.3, 'square', 0.04);
    else if (event === 'flare') this.tone(520, 0.45, 'sine', 0.07, 0, 1560);
    else if (event === 'clear') [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.09, i * 0.12));
    else if (event === 'over') [392, 330, 262].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.08, i * 0.18));
  }
}
