// Lullock — its sound: one soft drone that quiets as the session winds
// down, and one low chime each time a ring comes home.
//
// Everything is synthesised with the Web Audio API; the game ships no sound
// files and makes no network request. Audio only starts after the player's
// first gesture (the browser's rule), and a quiet toggle in the corner turns
// it off without stopping the session.

export class LullockSound {
  constructor() {
    this.context = null;
    this.master = null;
    this.droneGain = null;
    this.enabled = true;
    // 1 at the bright opening, falling toward 0.22 as the rings come home.
    this.quiet = 1;
  }

  // Called from the player's first gesture. Safe to call more than once.
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    this.context = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    // A low pad: two slow sines a fifth apart, breathing almost inaudibly.
    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0.05;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.droneGain.connect(filter);
    filter.connect(this.master);
    for (const freq of [110, 164.81]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = 0.5;
      osc.connect(g);
      g.connect(this.droneGain);
      osc.start();
    }
    // A slow swell so the pad never starts with a click.
    this.master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 2.5);
  }

  // The session calls this every frame with the wind-down progress (0..1).
  // The drone's level follows it, smoothly, with no sudden jump.
  setQuiet(progress) {
    this.quiet = 1 - 0.78 * progress;
    if (!this.context || !this.master) return;
    const target = this.enabled ? 0.5 * this.quiet : 0;
    this.master.gain.setTargetAtTime(target, this.context.currentTime, 1.2);
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.context || !this.master) return this.enabled;
    const target = this.enabled ? 0.5 * this.quiet : 0;
    this.master.gain.setTargetAtTime(target, this.context.currentTime, 0.4);
    return this.enabled;
  }

  // One soft bell for a ring coming home: a sine that fades, never a ping.
  chime() {
    if (!this.context || !this.enabled) return;
    const ctx = this.context;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 523.25;
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.16 * this.quiet, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 2.5);
  }
}
