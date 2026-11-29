// Lullock — shared tuning for the whole session.
// One slow puzzle, one slow dimming, one short breathing cue. Nothing here
// is allowed to hurry: every number below is a ceiling on speed, never a
// target to race toward.

export const SESSION = {
  // Logical canvas size. The page scales this to the window; screenshots are
  // taken at exactly this size so the judge sees what the player sees.
  width: 1280,
  height: 720,
  // A ring may turn at most this many radians per second, however hard the
  // player drags. The puzzle turns at a gentle pace by construction.
  maxTurnSpeed: 0.55,
  // How quickly a ring eases toward where the player is guiding it.
  turnEase: 5.0,
  // A ring counts as settled when its home mark is this close to the top.
  settleTolerance: 0.045,
  // How far the dimming and the quieting have gone once every ring is home.
  dimAtRest: 0.58,
  // Breathing cue: seconds in, seconds out, breaths before goodnight.
  breathInSeconds: 4,
  breathOutSeconds: 6,
  breaths: 3,
};

export const RINGS = [
  {
    name: 'outer',
    radius: 232,
    thickness: 44,
    // Where the ring starts, radians from the top notch.
    startAngle: 2.35,
    glyph: 'moon',
    tint: '#c9b8e8',
  },
  {
    name: 'middle',
    radius: 180,
    thickness: 40,
    startAngle: -2.6,
    glyph: 'star',
    tint: '#a8c8e8',
  },
  {
    name: 'inner',
    radius: 130,
    thickness: 38,
    startAngle: 1.15,
    glyph: 'cloud',
    tint: '#a8dcc8',
  },
];

// The small marks painted around each ring; the ring's home mark is the one
// named in `glyph`, and it belongs at the top notch when the ring is home.
export const RING_MARKS = ['moon', 'star', 'cloud', 'feather', 'drop', 'leaf'];

export const PALETTE = {
  skyTop: '#1c2340',
  skyBottom: '#0d1126',
  dialFace: '#232c4e',
  dialEdge: '#39436e',
  ringTrack: '#171d38',
  notch: '#f2d98c',
  textSoft: '#c9cede',
  textDim: '#8b90a8',
  moon: '#f2e3b0',
  breathRing: '#b9c8f2',
};
