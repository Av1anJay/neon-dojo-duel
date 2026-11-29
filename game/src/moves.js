// The move table. Every attack is startup -> active -> recovery frames, with its own
// reach, damage, pushback and stun, so the four moves read differently in a match:
// the jab is fast and short, the kick reaches far but leaves you open, the sweep
// (crouch + jab) knocks down, and the dash strike spends meter to close distance.

export const MOVES = {
  jab: {
    label: 'Jab',
    startup: 4,
    active: 3,
    recovery: 9,
    range: 76,
    damage: 4,
    chip: 0,
    pushback: 70,
    hitstun: 11,
    blockstun: 6,
    meterGain: 6,
    hitstop: 3,
    height: 'mid',
  },
  kick: {
    label: 'Roundhouse kick',
    startup: 11,
    active: 4,
    recovery: 18,
    range: 100,
    damage: 9,
    chip: 1,
    pushback: 170,
    hitstun: 17,
    blockstun: 10,
    meterGain: 9,
    hitstop: 6,
    height: 'mid',
  },
  sweep: {
    label: 'Sweep',
    startup: 7,
    active: 3,
    recovery: 15,
    range: 84,
    damage: 5,
    chip: 0,
    pushback: 90,
    hitstun: 14,
    blockstun: 7,
    meterGain: 7,
    hitstop: 4,
    height: 'low',
    knockdown: true,
  },
  dash: {
    label: 'Dash strike',
    startup: 7,
    active: 6,
    recovery: 19,
    range: 62,
    damage: 7,
    chip: 1,
    pushback: 130,
    hitstun: 15,
    blockstun: 9,
    meterGain: 4,
    hitstop: 5,
    height: 'mid',
    dashSpeed: 640,
    dashFrames: 10,
    meterCost: 50,
  },
  jumpJab: {
    label: 'Jump jab',
    startup: 5,
    active: 6,
    recovery: 4,
    range: 72,
    damage: 5,
    chip: 0,
    pushback: 80,
    hitstun: 12,
    blockstun: 7,
    meterGain: 6,
    hitstop: 3,
    height: 'high',
  },
};

export const totalFrames = (move) => move.startup + move.active + move.recovery;

/** Which phase a move is in at `frame` (0-based from the press), or null when done. */
export function movePhase(move, frame) {
  if (frame < move.startup) return 'startup';
  if (frame < move.startup + move.active) return 'active';
  if (frame < totalFrames(move)) return 'recovery';
  return null;
}
