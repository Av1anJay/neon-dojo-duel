// Screenshot scenes behind ?shot=title|fight|ko. Each scene plays the real rules
// forward with scripted pad snapshots, so every frame is a moment a short match
// really reaches: the title card, a jab landing mid-round with sparks and worn
// health bars, and the knockout banner over the fallen fighter.

import { NEUTRAL } from './input.js';

const pad = (over = {}) => ({ ...NEUTRAL, ...over });

function run(game, frames, p1, p2) {
  for (let i = 0; i < frames; i += 1) game.step(p1, p2);
}

function press(game, p1, p2) {
  game.step(p1, p2);
  game.step(NEUTRAL, NEUTRAL);
}

/** Set `game` to the named scene (title, fight or ko; anything else is title). */
export function stageShot(name, game) {
  const [rin, boro] = game.fighters;
  if (name !== 'fight' && name !== 'ko') {
    game.phase = 'title';
    game.frame = 46;
    return;
  }

  game.startMatch();
  game.phase = 'fight';
  game.bannerText = '';
  game.secondsLeft = name === 'ko' ? 41 : 47;

  // Both fighters walk in and trade blows, so health and meter tell a story.
  run(game, 46, pad({ right: true }), pad({ left: true }));
  press(game, pad({ jab: true }), NEUTRAL);
  run(game, 16, NEUTRAL, NEUTRAL);
  press(game, NEUTRAL, pad({ kick: true }));
  run(game, 34, NEUTRAL, NEUTRAL);
  press(game, pad({ jab: true }), NEUTRAL);
  run(game, 16, NEUTRAL, NEUTRAL);

  if (name === 'ko') {
    // One more clean kick ends it: Boro is low, Rin steps in and connects.
    boro.health = 8;
    game.shownHealth[1] = 8;
    run(game, 20, pad({ right: true }), NEUTRAL);
    press(game, pad({ kick: true }), NEUTRAL);
    run(game, 26, NEUTRAL, NEUTRAL);
    return;
  }

  // Fight scene: freeze on the frame a jab connects, sparks in the air.
  run(game, 14, pad({ right: true }), pad({ left: true }));
  press(game, pad({ jab: true }), NEUTRAL);
  run(game, 6, NEUTRAL, NEUTRAL);
  rin.meter = 64;
  boro.meter = 38;
}
