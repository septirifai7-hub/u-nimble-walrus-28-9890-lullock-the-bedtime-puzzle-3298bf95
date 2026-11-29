// Lullock — how the player turns the rings: drag a ring, or keys.
//
// Dragging follows the pointer around the dial, but the puzzle itself caps
// how fast a ring may turn, so a quick flick still moves slowly. Arrow keys
// turn the selected ring a little at a time; 1, 2 and 3 choose a ring. The
// sound toggle lives in the top-right corner; the Begin and Begin-again
// buttons are the session's only other controls.

import { SESSION } from './config.js';

const TAU = Math.PI * 2;

export class LullockInput {
  constructor(canvas, session) {
    this.canvas = canvas;
    this.session = session;
    this.dragging = -1;
    this.lastPointerAngle = 0;
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    window.addEventListener('pointerup', () => this.onUp());
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  // Canvas pixels -> the session's logical 1280x720 space.
  toLogical(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * SESSION.width,
      y: ((e.clientY - rect.top) / rect.height) * SESSION.height,
    };
  }

  pointerAngle(p) {
    return Math.atan2(p.y - (SESSION.height / 2 + 24), p.x - SESSION.width / 2);
  }

  onDown(e) {
    const s = this.session;
    const p = this.toLogical(e);
    s.sound.ensure();
    // Sound toggle, top-right corner.
    if (Math.hypot(p.x - (SESSION.width - 52), p.y - 44) <= 22) {
      s.soundOn = s.sound.toggle();
      return;
    }
    if (s.phase === 'intro') {
      if (p.x > SESSION.width / 2 - 110 && p.x < SESSION.width / 2 + 110 && p.y > 400 && p.y < 456) {
        s.begin();
      }
      return;
    }
    if (s.phase === 'goodnight') {
      if (p.x > SESSION.width / 2 - 120 && p.x < SESSION.width / 2 + 120 && p.y > 622 && p.y < 672) {
        s.beginAgain();
      }
      return;
    }
    if (s.phase !== 'playing') return;
    const ring = s.puzzle.ringAt(p.x, p.y);
    if (ring >= 0) {
      this.dragging = ring;
      s.selected = ring;
      this.lastPointerAngle = this.pointerAngle(p);
      this.canvas.setPointerCapture(e.pointerId);
    }
  }

  onMove(e) {
    const s = this.session;
    if (this.dragging < 0 || s.phase !== 'playing') return;
    const p = this.toLogical(e);
    const a = this.pointerAngle(p);
    let delta = a - this.lastPointerAngle;
    while (delta > Math.PI) delta -= TAU;
    while (delta < -Math.PI) delta += TAU;
    this.lastPointerAngle = a;
    const ring = s.puzzle.rings[this.dragging];
    s.puzzle.guideRing(this.dragging, ring.target + delta);
  }

  onUp() {
    this.dragging = -1;
  }

  onKey(e) {
    const s = this.session;
    if (e.key === 'Enter' && s.phase === 'intro') {
      s.sound.ensure();
      s.begin();
      return;
    }
    if (e.key === 'Enter' && s.phase === 'goodnight') {
      s.beginAgain();
      return;
    }
    if (s.phase !== 'playing') return;
    if (e.key === '1' || e.key === '2' || e.key === '3') {
      s.selected = Number(e.key) - 1;
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      s.selected = (s.selected + 1) % 3;
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      s.sound.ensure();
      const step = (e.key === 'ArrowRight' ? 1 : -1) * 0.16;
      s.puzzle.nudgeRing(s.selected, step);
    }
  }
}
