// Stage and match constants for Neon Dojo Duel. One fixed simulation step is 1/60 s,
// so every duration in moves.js is counted in frames and the game plays identically
// on any refresh rate.

export const VIEW = { width: 960, height: 540 };
export const FLOOR_Y = 462;
export const STEP = 1 / 60;

export const PHYSICS = {
  gravity: 2600, // px/s^2
  walkSpeed: 250, // px/s
  jumpVelocity: 1010, // px/s upward at takeoff
  airDrift: 170, // px/s horizontal control while airborne
  friction: 2400, // px/s^2 ground deceleration for pushback slides
};

export const MATCH = {
  maxHealth: 100,
  maxMeter: 100,
  specialCost: 50,
  roundSeconds: 60,
  roundsToWin: 2,
  introFrames: 95, // "ROUND n" then "FIGHT!" before control unlocks
  roundEndFrames: 150, // KO / time-up banner before the next round
};

export const FIGHTER_SIZE = {
  width: 58,
  standHeight: 148,
  crouchHeight: 100,
  downHeight: 38,
};
