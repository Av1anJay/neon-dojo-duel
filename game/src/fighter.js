// One fighter: position, health, meter and a small state machine. The fighter only
// moves itself and reports boxes; main.js resolves hits between the two fighters so
// hitstop, sparks and round flow live in one place.

import { FIGHTER_SIZE, FLOOR_Y, MATCH, PHYSICS, VIEW } from './config.js';
import { MOVES, movePhase, totalFrames } from './moves.js';

export const STATE = {
  idle: 'idle',
  walk: 'walk',
  jump: 'jump',
  crouch: 'crouch',
  attack: 'attack',
  hitstun: 'hitstun',
  blockstun: 'blockstun',
  down: 'down',
  ko: 'ko',
};

const DOWN_FRAMES = 42;

export class Fighter {
  constructor({ name, palette, x, facing, bulky = false }) {
    this.name = name;
    this.palette = palette;
    this.bulky = bulky;
    this.startX = x;
    this.facing = facing;
    this.wins = 0;
    this.resetRound();
  }

  resetRound() {
    this.x = this.startX;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.health = MATCH.maxHealth;
    this.meter = 0;
    this.state = STATE.idle;
    this.stateFrame = 0;
    this.move = null;
    this.moveFrame = 0;
    this.hasHit = false;
    this.blocking = false;
    this.walkCycle = 0;
  }

  get grounded() {
    return this.y >= FLOOR_Y;
  }

  get busy() {
    return (
      this.state === STATE.attack ||
      this.state === STATE.hitstun ||
      this.state === STATE.blockstun ||
      this.state === STATE.down ||
      this.state === STATE.ko
    );
  }

  get height() {
    if (this.state === STATE.down || this.state === STATE.ko) return FIGHTER_SIZE.downHeight;
    if (this.state === STATE.crouch) return FIGHTER_SIZE.crouchHeight;
    return FIGHTER_SIZE.standHeight;
  }

  /** The box that can be hit, in stage coordinates. */
  hurtbox() {
    const w = FIGHTER_SIZE.width;
    return { x: this.x - w / 2, y: this.y - this.height, w, h: this.height };
  }

  /** The box that hits, while a move is in its active frames; otherwise null. */
  hitbox() {
    if (this.state !== STATE.attack || this.hasHit) return null;
    if (movePhase(this.move, this.moveFrame) !== 'active') return null;
    const reach = this.move.range;
    const top = this.y - this.height * 0.78;
    const x = this.facing > 0 ? this.x + FIGHTER_SIZE.width / 2 - 6 : this.x - FIGHTER_SIZE.width / 2 + 6 - reach;
    return { x, y: top, w: reach, h: this.height * 0.55 };
  }

  startMove(name) {
    const move = MOVES[name];
    if (!move || this.busy) return false;
    if (move.meterCost && this.meter < move.meterCost) return false;
    if (move.meterCost) this.meter -= move.meterCost;
    this.state = STATE.attack;
    this.move = move;
    this.moveName = name;
    this.moveFrame = 0;
    this.hasHit = false;
    return true;
  }

  /**
   * Apply an incoming move. `blocking` is decided by the caller (holding away while
   * grounded). Returns 'hit', 'blocked' or 'ko'.
   */
  takeHit(move, attackerFacing, blocking) {
    if (this.state === STATE.ko) return 'hit';
    const push = move.pushback * attackerFacing;
    if (blocking && this.grounded) {
      this.health = Math.max(1, this.health - move.chip);
      this.state = STATE.blockstun;
      this.stateFrame = move.blockstun;
      this.vx = push * 0.6;
      this.meter = Math.min(MATCH.maxMeter, this.meter + 4);
      return 'blocked';
    }
    this.health = Math.max(0, this.health - move.damage);
    this.vx = push;
    this.meter = Math.min(MATCH.maxMeter, this.meter + 5);
    if (this.health <= 0) {
      this.state = STATE.ko;
      this.stateFrame = 0;
      this.vy = -420;
      this.vx = push * 1.6;
      return 'ko';
    }
    if (move.knockdown) {
      this.state = STATE.down;
      this.stateFrame = DOWN_FRAMES;
      this.vy = -260;
      return 'hit';
    }
    this.state = STATE.hitstun;
    this.stateFrame = move.hitstun;
    return 'hit';
  }

  /** Advance one fixed step. `input` is a pad snapshot; `foe` only sets facing. */
  update(dt, input, foe, canAct) {
    if (this.state !== STATE.ko && this.state !== STATE.down && this.grounded && !this.busy) {
      this.facing = foe.x >= this.x ? 1 : -1;
    }
    const awayHeld = this.facing > 0 ? input.left : input.right;
    this.blocking = canAct && this.grounded && awayHeld && this.state !== STATE.attack;

    if (canAct && !this.busy) this.act(input);
    this.physics(dt);
    this.timers();
  }

  act(input) {
    if (!this.grounded) {
      if (input.jab) this.startMove('jumpJab');
      return;
    }
    if (input.dash && this.startMove('dash')) return;
    if (input.down && input.jab && this.startMove('sweep')) return;
    if (input.jab && this.startMove('jab')) return;
    if (input.kick && this.startMove('kick')) return;
    if (input.up) {
      this.vy = -PHYSICS.jumpVelocity;
      this.state = STATE.jump;
      return;
    }
    if (input.down) {
      this.state = STATE.crouch;
      this.vx = 0;
      return;
    }
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir !== 0) {
      this.state = STATE.walk;
      this.vx = dir * PHYSICS.walkSpeed;
      this.walkCycle += 1;
    } else {
      this.state = STATE.idle;
      this.vx = 0;
    }
  }

  physics(dt) {
    if (this.state === STATE.attack && this.move?.dashSpeed) {
      const phase = movePhase(this.move, this.moveFrame);
      if (phase === 'active') this.vx = this.facing * this.move.dashSpeed;
      else if (phase === 'recovery') this.vx = 0;
    }
    if (!this.grounded || this.vy < 0) {
      this.vy += PHYSICS.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= FLOOR_Y) {
        this.y = FLOOR_Y;
        this.vy = 0;
        if (this.state === STATE.jump) this.state = STATE.idle;
      }
    }
    this.x += this.vx * dt;
    if (this.grounded && this.state !== STATE.walk && this.state !== STATE.attack) {
      const decel = PHYSICS.friction * dt;
      this.vx = Math.abs(this.vx) <= decel ? 0 : this.vx - Math.sign(this.vx) * decel;
    }
    const half = FIGHTER_SIZE.width / 2;
    this.x = Math.min(VIEW.width - half, Math.max(half, this.x));
  }

  timers() {
    if (this.state === STATE.attack) {
      this.moveFrame += 1;
      if (this.moveFrame >= totalFrames(this.move)) {
        this.state = this.grounded ? STATE.idle : STATE.jump;
        this.move = null;
        this.moveName = null;
      }
      return;
    }
    if (this.stateFrame > 0) {
      this.stateFrame -= 1;
      if (this.stateFrame === 0 && this.state !== STATE.ko) {
        this.state = this.grounded ? STATE.idle : STATE.jump;
      }
    }
  }
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
