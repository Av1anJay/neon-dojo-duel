// Neon Dojo Duel: match flow and the fixed-step loop. Two fighters share one
// keyboard (or Boro can be handed to the CPU with C). Rounds are best of three,
// 60 seconds each; hits resolve here so hitstop, sparks, shake and sound all
// fire from the same event.

import { Sfx } from './audio.js';
import { MATCH, STEP, VIEW } from './config.js';
import { Fighter, STATE, boxesOverlap } from './fighter.js';
import { NEUTRAL, PAD_ONE, PAD_TWO, Pad } from './input.js';
import { PALETTES, draw } from './render.js';
import { stageShot } from './shots.js';

const MIN_GAP = 56;

export function createGame() {
  const rin = new Fighter({ name: 'Rin', palette: PALETTES.rin, x: 300, facing: 1 });
  const boro = new Fighter({ name: 'Boro', palette: PALETTES.boro, x: 660, facing: -1, bulky: true });
  const game = {
    fighters: [rin, boro],
    shownHealth: [MATCH.maxHealth, MATCH.maxHealth],
    phase: 'title',
    phaseFrame: 0,
    round: 1,
    secondsLeft: MATCH.roundSeconds,
    bannerText: '',
    bannerSub: '',
    sparks: [],
    frame: 0,
    shake: 0,
    hitstop: 0,
    cpu: false,
    cpuMemory: { decideIn: 0, held: { ...NEUTRAL } },
    sfx: new Sfx(),
    statusEl: null,
  };

  function say(text) {
    if (game.statusEl) game.statusEl.textContent = text;
  }

  function startRound() {
    rin.resetRound();
    boro.resetRound();
    game.shownHealth = [MATCH.maxHealth, MATCH.maxHealth];
    game.secondsLeft = MATCH.roundSeconds;
    game.phase = 'intro';
    game.phaseFrame = MATCH.introFrames;
    game.bannerText = `ROUND ${game.round}`;
    game.bannerSub = '';
    game.sfx.round();
    say(`Round ${game.round}. Rin versus Boro.`);
  }

  game.startMatch = () => {
    rin.wins = 0;
    boro.wins = 0;
    game.round = 1;
    startRound();
  };

  function endRound(winner, ko) {
    winner.wins += 1;
    game.phase = 'roundEnd';
    game.phaseFrame = MATCH.roundEndFrames;
    game.bannerText = ko ? 'K.O.' : 'TIME UP';
    game.bannerSub = `${winner.name} takes the round`;
    if (ko) game.sfx.ko();
    say(ko ? `Knockout. ${winner.name} wins the round.` : `Time up. ${winner.name} wins the round.`);
  }

  function spawnSparks(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      game.sparks.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 60, life: 14 + Math.random() * 8, color });
    }
  }

  function resolveHit(attacker, defender) {
    const box = attacker.hitbox();
    if (!box) return;
    if (defender.state === STATE.down || defender.state === STATE.ko) return;
    if (!boxesOverlap(box, defender.hurtbox())) return;
    const move = attacker.move;
    const result = defender.takeHit(move, attacker.facing, defender.blocking);
    attacker.hasHit = true;
    attacker.meter = Math.min(MATCH.maxMeter, attacker.meter + move.meterGain);
    game.hitstop = move.hitstop;
    const cx = (box.x + box.w / 2 + defender.x) / 2;
    const cy = defender.y - defender.height * 0.62;
    if (result === 'blocked') {
      spawnSparks(cx, cy, '#8cdcff', 7, 240);
      game.sfx.block();
    } else {
      spawnSparks(cx, cy, '#ffd23e', move.damage >= 8 ? 16 : 10, 330);
      spawnSparks(cx, cy, '#ffffff', 5, 200);
      game.shake = move.damage >= 8 ? 7 : 3;
      if (move.damage >= 8) game.sfx.kickHit();
      else game.sfx.jabHit();
    }
    if (result === 'ko' && game.phase === 'fight') endRound(attacker, true);
  }

  function separate() {
    const [a, b] = game.fighters;
    const gap = b.x - a.x;
    if (Math.abs(gap) < MIN_GAP && a.grounded && b.grounded) {
      const push = (MIN_GAP - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      a.x -= dir * push;
      b.x += dir * push;
    }
  }

  function cpuInput() {
    const mem = game.cpuMemory;
    const me = boro;
    const foe = rin;
    mem.decideIn -= 1;
    if (mem.decideIn <= 0) {
      mem.decideIn = 9 + Math.floor(Math.random() * 8);
      const dist = Math.abs(foe.x - me.x);
      const toward = foe.x > me.x ? 'right' : 'left';
      const away = foe.x > me.x ? 'left' : 'right';
      const next = { ...NEUTRAL };
      const roll = Math.random();
      if (foe.state === STATE.attack && dist < 150 && roll < 0.5) {
        next[away] = true; // block the incoming move
      } else if (dist > 130) {
        next[toward] = true;
        if (me.meter >= MATCH.specialCost && dist < 320 && roll < 0.25) next.dash = true;
        else if (roll < 0.08) next.up = true;
      } else if (dist > 55) {
        if (roll < 0.45) next.jab = true;
        else if (roll < 0.75) next.kick = true;
        else if (roll < 0.85) { next.down = true; next.jab = true; }
        else next[toward] = true;
      } else {
        if (roll < 0.6) next.jab = true;
        else next[away] = true;
      }
      mem.held = next;
    }
    const out = { ...mem.held };
    mem.held = { ...mem.held, jab: false, kick: false, dash: false };
    return out;
  }

  /** Advance the whole game one fixed step with both pads' snapshots. */
  game.step = (p1, p2) => {
    game.frame += 1;
    if (game.hitstop > 0) {
      game.hitstop -= 1;
      updateSparks();
      return;
    }
    const inFight = game.phase === 'fight';
    const canAct = inFight;
    const p2Input = game.cpu && inFight ? cpuInput() : p2;
    rin.update(STEP, p1, boro, canAct);
    boro.update(STEP, p2Input, rin, canAct);
    separate();

    if (inFight) {
      resolveHit(rin, boro);
      resolveHit(boro, rin);
      game.secondsLeft -= STEP;
      if (game.secondsLeft <= 0 && game.phase === 'fight') {
        const winner = rin.health === boro.health ? rin : rin.health > boro.health ? rin : boro;
        endRound(winner, false);
      }
    }

    for (let i = 0; i < 2; i += 1) {
      const f = game.fighters[i];
      if (game.shownHealth[i] > f.health) {
        game.shownHealth[i] = Math.max(f.health, game.shownHealth[i] - 0.4);
      } else {
        game.shownHealth[i] = f.health;
      }
    }

    if (game.phase === 'intro') {
      game.phaseFrame -= 1;
      if (game.phaseFrame === 28) {
        game.bannerText = 'FIGHT!';
        game.sfx.fight();
      }
      if (game.phaseFrame <= 0) {
        game.phase = 'fight';
        game.bannerText = '';
      }
    } else if (game.phase === 'roundEnd') {
      game.phaseFrame -= 1;
      if (game.phaseFrame <= 0) {
        const winner = rin.wins >= MATCH.roundsToWin ? rin : boro.wins >= MATCH.roundsToWin ? boro : null;
        if (winner) {
          game.phase = 'matchEnd';
          game.bannerText = `${winner.name.toUpperCase()} WINS`;
          game.bannerSub = 'Press ENTER for a rematch';
          say(`${winner.name} wins the match.`);
        } else {
          game.round += 1;
          startRound();
        }
      }
    }

    updateSparks();
    if (game.shake > 0) game.shake = Math.max(0, game.shake - 0.6);
  };

  function updateSparks() {
    for (const s of game.sparks) {
      s.x += s.vx * STEP;
      s.y += s.vy * STEP;
      s.vy += 900 * STEP;
      s.life -= 1;
    }
    game.sparks = game.sparks.filter((s) => s.life > 0);
  }

  return game;
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const game = createGame();
  game.statusEl = document.getElementById('status');

  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (shot) {
    stageShot(shot, game);
    const drawFrozen = () => {
      draw(ctx, game);
      requestAnimationFrame(drawFrozen);
    };
    drawFrozen();
    return;
  }

  const padOne = new Pad(PAD_ONE);
  const padTwo = new Pad(PAD_TWO);
  padOne.listen();
  padTwo.listen();

  let mouseJab = false;
  const startOrRematch = () => {
    game.sfx.ensure();
    if (game.phase === 'title' || game.phase === 'matchEnd') {
      game.sfx.select();
      game.startMatch();
    } else if (game.phase === 'fight') {
      mouseJab = true;
    }
  };
  canvas.addEventListener('pointerdown', startOrRematch);
  window.addEventListener('keydown', (event) => {
    game.sfx.ensure();
    if (event.code === 'Enter') startOrRematch();
    if (event.code === 'KeyC') {
      game.cpu = !game.cpu;
      if (game.statusEl) game.statusEl.textContent = game.cpu ? 'Boro is now controlled by the CPU.' : 'Boro is now controlled by player 2.';
    }
  });

  let last = performance.now();
  let acc = 0;
  const loop = (now) => {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      const p1 = padOne.read();
      if (mouseJab) {
        p1.jab = true;
        mouseJab = false;
      }
      game.step(p1, padTwo.read());
      acc -= STEP;
    }
    draw(ctx, game);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

if (typeof document !== 'undefined') boot();

export { VIEW };
