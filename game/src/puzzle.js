// Lullock — the puzzle itself: three slow rings around one quiet dial.
//
// A ring is a band of small sleepy marks. One mark on each ring is its home
// mark; the ring is settled when that mark rests at the top notch. The
// player turns a ring by dragging it or with the arrow keys, and the ring
// never turns faster than the gentle ceiling in config.js, however hard it is
// dragged. There is no score, no timer and no fail state: a ring is either
// still turning or softly home, and the session ends when all three are home.

import { RINGS, RING_MARKS, SESSION } from './config.js';

const TAU = Math.PI * 2;

// Wrap an angle into (-PI, PI].
export function wrapAngle(a) {
  let v = a % TAU;
  if (v > Math.PI) v -= TAU;
  if (v <= -Math.PI) v += TAU;
  return v;
}

// A tiny deterministic generator, so a seeded session always lays its stars
// and marks out the same way (screenshots use seed 1).
export function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class LullockPuzzle {
  constructor(seed = 1) {
    const rand = mulberry32(seed);
    // The dial's stars: fixed once per seed, so the night sky never jumps.
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: rand() * SESSION.width,
        y: rand() * SESSION.height * 0.85,
        r: 0.6 + rand() * 1.5,
        twinkle: rand() * TAU,
      });
    }
    this.rings = RINGS.map((def, i) => {
      // Each ring's marks are shuffled per seed, but its home mark always
      // sits at a different place around the band.
      const marks = [...RING_MARKS];
      for (let j = marks.length - 1; j > 0; j--) {
        const k = Math.floor(rand() * (j + 1));
        [marks[j], marks[k]] = [marks[k], marks[j]];
      }
      const homeIndex = marks.indexOf(def.glyph);
      return {
        def,
        index: i,
        angle: def.startAngle,
        target: def.startAngle,
        // The mark angles, relative to the ring, in band order.
        marks,
        homeIndex,
        settled: false,
        settleGlow: 0,
      };
    });
    this.settledCount = 0;
    this.allSettled = false;
  }

  // Where a ring's home mark currently points, 0 = the top notch.
  homeOffset(ring) {
    const step = TAU / ring.marks.length;
    const homeAngle = ring.angle + ring.homeIndex * step;
    return wrapAngle(homeAngle);
  }

  // The ring the pointer is over, by distance from the dial centre, or -1.
  ringAt(x, y) {
    const cx = SESSION.width / 2;
    const cy = SESSION.height / 2 + 24;
    const d = Math.hypot(x - cx, y - cy);
    for (const ring of this.rings) {
      const half = ring.def.thickness / 2 + 14;
      if (Math.abs(d - ring.def.radius) <= half) return ring.index;
    }
    return -1;
  }

  // Guide a ring toward a new angle. The ring itself moves in update(), at
  // the gentle ceiling, so a fast drag still turns slowly.
  guideRing(index, angle) {
    const ring = this.rings[index];
    if (ring.settled) return;
    ring.target = angle;
  }

  // Nudge a ring's target by a small step (arrow keys).
  nudgeRing(index, step) {
    const ring = this.rings[index];
    if (ring.settled) return;
    ring.target = wrapAngle(ring.target + step);
  }

  // Advance the rings by dt seconds. Returns the indexes that settled on
  // this step, so the session can chime for each one.
  update(dt) {
    const newly = [];
    for (const ring of this.rings) {
      if (ring.settled) {
        ring.settleGlow = Math.min(1, ring.settleGlow + dt * 0.6);
        continue;
      }
      const diff = wrapAngle(ring.target - ring.angle);
      const step = Math.max(
        -SESSION.maxTurnSpeed * dt,
        Math.min(SESSION.maxTurnSpeed * dt, diff * SESSION.turnEase * dt),
      );
      ring.angle = wrapAngle(ring.angle + step);
      if (Math.abs(this.homeOffset(ring)) <= SESSION.settleTolerance) {
        ring.angle = wrapAngle(ring.angle - this.homeOffset(ring));
        ring.target = ring.angle;
        ring.settled = true;
        ring.settleGlow = 0.15;
        this.settledCount++;
        newly.push(ring.index);
      }
    }
    if (this.settledCount === this.rings.length) this.allSettled = true;
    return newly;
  }

  // How far the session has wound down, 0 at the first turn, 1 at rest.
  progress() {
    return this.settledCount / this.rings.length;
  }

  reset(seed = 1) {
    const fresh = new LullockPuzzle(seed);
    this.stars = fresh.stars;
    this.rings = fresh.rings;
    this.settledCount = 0;
    this.allSettled = false;
  }
}
