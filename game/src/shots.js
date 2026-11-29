// Lullock — fixed states for the dossier screenshots.
//
// ?shot=start shows the puzzle near its start, ?shot=play shows it dimmed
// and quieted later on with two rings home, and ?shot=end shows the closing
// breathing cue. Each state is built from the same session code the player
// runs, with the same seed, so the screenshots are real renders of the app —
// never edited, composited or borrowed.

import { SESSION } from './config.js';

const TAU = Math.PI * 2;

function settleRing(session, index) {
  const ring = session.puzzle.rings[index];
  const step = TAU / ring.marks.length;
  ring.angle = -ring.homeIndex * step;
  ring.target = ring.angle;
  ring.settled = true;
  ring.settleGlow = 1;
}

export function applyShot(session, shot) {
  if (!shot) return;
  const p = session.puzzle;
  if (shot === 'start') {
    // The puzzle at its start: no ring home, the room still bright.
    session.phase = 'playing';
    session.dim = 0;
    session.dimTarget = 0;
  } else if (shot === 'play') {
    // Later in the session: two rings home, the third still turning, the
    // room dimmed and the sound quieted part of the way.
    settleRing(session, 0);
    settleRing(session, 1);
    const third = p.rings[2];
    const step = TAU / third.marks.length;
    third.angle = -third.homeIndex * step + 0.9;
    third.target = third.angle;
    p.settledCount = 2;
    session.phase = 'playing';
    session.dimTarget = SESSION.dimAtRest * p.progress();
    session.dim = session.dimTarget;
  } else if (shot === 'end') {
    // The close: every ring home, the moon risen, the room at its dimmest,
    // mid-way through a slow breath in.
    settleRing(session, 0);
    settleRing(session, 1);
    settleRing(session, 2);
    p.settledCount = 3;
    p.allSettled = true;
    session.phase = 'breathing';
    session.moonRise = 1;
    session.dimTarget = SESSION.dimAtRest;
    session.dim = SESSION.dimAtRest;
    session.breath = { count: 2, t: 2, inhale: true, size: 0.5, label: 'breathe in…' };
  }
}
