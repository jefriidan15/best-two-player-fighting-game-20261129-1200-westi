// Sound effects: tiny WebAudio synth, no audio files. Each effect is a short
// oscillator or noise burst built on the fly; the whole game stays silent until
// the player presses a key (browsers require a user gesture for audio).
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  /** Play the sound for a combat event name from combat.js. */
  playEvent(name) {
    if (name === 'hit') { this.noise(0.09, 0.5, 2400); this.tone(190, 0.1, 'square', 0.22, 70); }
    else if (name === 'block') { this.tone(320, 0.07, 'triangle', 0.25, 180); }
    else if (name === 'fireball') { this.tone(520, 0.28, 'sawtooth', 0.18, 130); this.noise(0.2, 0.12, 1200); }
    else if (name === 'ko') { this.tone(110, 0.7, 'sawtooth', 0.3, 38); this.noise(0.5, 0.35, 900); }
    else if (name === 'fight') { this.tone(660, 0.09, 'square', 0.2); this.tone(880, 0.16, 'square', 0.2); }
    else if (name === 'round') { this.tone(440, 0.12, 'square', 0.18); }
  }
}
