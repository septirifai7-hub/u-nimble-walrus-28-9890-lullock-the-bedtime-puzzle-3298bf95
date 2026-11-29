// Lullock — the session: one slow puzzle that dims and quiets as it goes,
// then closes on a short breathing cue.
//
// Phases: intro -> playing -> settling (the moon rises) -> breathing (three
// slow breaths) -> goodnight. The dimming and the quieting both follow the
// puzzle's progress, so the light and the sound fall gradually and together,
// never in a jump. There is no score, no timer and no fail state anywhere.

import { SESSION } from './config.js';
import { LullockPuzzle } from './puzzle.js';
import { LullockRenderer } from './render.js';
import { LullockSound } from './audio.js';
import { LullockInput } from './input.js';
import { applyShot } from './shots.js';

const SETTLE_SECONDS = 2.2;

export class LullockSession {
  constructor(canvas, seed = 1) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.puzzle = new LullockPuzzle(seed);
    this.renderer = new LullockRenderer();
    this.sound = new LullockSound();
    this.input = new LullockInput(canvas, this);
    this.phase = 'intro';
    this.selected = 0;
    this.soundOn = true;
    this.dim = 0;
    this.dimTarget = 0;
    this.time = 0;
    this.settleTimer = 0;
    this.moonRise = 0;
    this.breath = null;
    this.last = performance.now();
    this.seed = seed;
  }

  begin() {
    if (this.phase !== 'intro') return;
    this.phase = 'playing';
  }

  beginAgain() {
    this.puzzle.reset(this.seed);
    this.phase = 'playing';
    this.selected = 0;
    this.dim = 0;
    this.dimTarget = 0;
    this.settleTimer = 0;
    this.moonRise = 0;
    this.breath = null;
  }

  // One frame: advance the rings, the dimming, the moon and the breath.
  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;

    if (this.phase === 'playing') {
      const settled = this.puzzle.update(dt);
      for (const index of settled) {
        void index;
        this.sound.chime();
      }
      this.dimTarget = SESSION.dimAtRest * this.puzzle.progress();
      if (this.puzzle.allSettled) {
        this.phase = 'settling';
        this.settleTimer = 0;
      }
    } else if (this.phase === 'settling') {
      this.settleTimer += dt;
      this.moonRise = Math.min(1, this.settleTimer / SETTLE_SECONDS);
      this.dimTarget = SESSION.dimAtRest;
      if (this.settleTimer >= SETTLE_SECONDS) {
        this.phase = 'breathing';
        this.breath = { count: 1, t: 0, inhale: true, size: 0, label: 'breathe in…' };
      }
    } else if (this.phase === 'breathing' && this.breath) {
      const b = this.breath;
      b.t += dt;
      const span = b.inhale ? SESSION.breathInSeconds : SESSION.breathOutSeconds;
      const k = Math.min(1, b.t / span);
      // The circle eases out, never snaps: slow at both ends of each breath.
      const eased = k * k * (3 - 2 * k);
      b.size = b.inhale ? eased : 1 - eased;
      if (k >= 1) {
        if (b.inhale) {
          b.inhale = false;
          b.t = 0;
          b.label = 'and out…';
        } else if (b.count < SESSION.breaths) {
          b.count++;
          b.inhale = true;
          b.t = 0;
          b.label = 'breathe in…';
        } else {
          this.phase = 'goodnight';
          this.breath = null;
        }
      }
    }

    // The dimming itself eases toward its target, so the light never jumps.
    this.dim += (this.dimTarget - this.dim) * Math.min(1, dt * 0.8);
    this.sound.setQuiet(this.puzzle.progress());

    this.renderer.draw(this.ctx, {
      puzzle: this.puzzle,
      phase: this.phase,
      dim: this.dim,
      moonRise: this.moonRise,
      breath: this.breath,
      time: this.time,
      selected: this.selected,
      soundOn: this.soundOn,
    });
    requestAnimationFrame((t) => this.frame(t));
  }

  start() {
    requestAnimationFrame((t) => this.frame(t));
  }
}

// Boot: fit the canvas to the window, read ?shot= / ?seed= for screenshots,
// then run the session.
const canvas = document.getElementById('lullock');
function fit() {
  const scale = Math.min(window.innerWidth / SESSION.width, window.innerHeight / SESSION.height);
  canvas.style.width = `${Math.floor(SESSION.width * scale)}px`;
  canvas.style.height = `${Math.floor(SESSION.height * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const session = new LullockSession(canvas, seed);
applyShot(session, params.get('shot'));
session.start();
