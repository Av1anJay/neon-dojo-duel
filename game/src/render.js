// All drawing: the dojo stage, two articulated fighters with distinct silhouettes
// (Rin, slim with a headband; Boro, broad with a mohawk), health and meter bars,
// round pips, banners and hit sparks. Fighters are drawn from posed limbs, so a
// jab, a kick, a block and a knockdown each read at a glance in a screenshot.

import { FLOOR_Y, MATCH, VIEW } from './config.js';
import { STATE } from './fighter.js';
import { movePhase } from './moves.js';

export const PALETTES = {
  rin: {
    gi: '#17b8a6',
    giDark: '#0d7a6e',
    skin: '#f2c79b',
    hair: '#20222e',
    accent: '#e8443a',
    pants: '#e8e4da',
  },
  boro: {
    gi: '#f07818',
    giDark: '#b45309',
    skin: '#c98a5a',
    hair: '#3b2314',
    accent: '#ffd23e',
    pants: '#2e3448',
  },
};

function stage(ctx, frame) {
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#141a38');
  sky.addColorStop(0.55, '#3a2a5e');
  sky.addColorStop(1, '#8a3b5e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, FLOOR_Y);

  // Moon and drifting clouds.
  ctx.fillStyle = '#f5eeda';
  ctx.beginPath();
  ctx.arc(798, 84, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20,26,56,0.55)';
  const drift = (frame * 0.12) % 1100;
  for (const [cx, cy, w] of [[140, 70, 150], [430, 44, 190], [650, 110, 130]]) {
    const x = ((cx + drift) % 1100) - 70;
    ctx.beginPath();
    ctx.ellipse(x, cy, w / 2, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Torii gate silhouette and hanging lanterns.
  ctx.fillStyle = '#1d1430';
  ctx.fillRect(120, 150, 720, 16);
  ctx.fillRect(150, 196, 660, 10);
  ctx.fillRect(190, 150, 18, 312);
  ctx.fillRect(752, 150, 18, 312);
  for (const lx of [250, 480, 710]) {
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.ellipse(lx, 226, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,180,80,0.18)';
    ctx.beginPath();
    ctx.arc(lx, 226, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1430';
    ctx.fillRect(lx - 2, 206, 4, 6);
  }

  // Wooden floor with perspective seams.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW.height);
  floor.addColorStop(0, '#5a3d2b');
  floor.addColorStop(1, '#33241a');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 12; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 80, FLOOR_Y);
    ctx.lineTo(i * 80 - 30, VIEW.height);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,217,138,0.5)';
  ctx.fillRect(0, FLOOR_Y - 2, VIEW.width, 3);
}

function limb(ctx, x, y, len, angle, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
  ctx.stroke();
  return { x: x + Math.cos(angle) * len, y: y + Math.sin(angle) * len };
}

function drawFighter(ctx, f, frame) {
  const p = f.palette;
  const dir = f.facing;
  const bulk = f.bulky ? 1.22 : 0.94;
  const flash = f.state === STATE.hitstun && f.stateFrame > 6;

  // Shadow on the floor (stays grounded even mid-jump).
  const airH = Math.max(0, FLOOR_Y - f.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, FLOOR_Y + 8, Math.max(14, 34 - airH * 0.08), 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(dir * 1.32, 1.32);

  if (f.state === STATE.ko || f.state === STATE.down) {
    // Lying flat: body along the floor, head at one end.
    ctx.fillStyle = flash ? '#ffffff' : p.gi;
    ctx.fillRect(-34 * bulk, -16, 62 * bulk, 14);
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(38 * bulk, -10, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.hair;
    ctx.fillRect(30 * bulk, -20, 14, 7);
    limb(ctx, -30, -8, 26, Math.PI * 0.95, 7, p.pants);
    limb(ctx, -28, -6, 24, Math.PI * 1.08, 7, p.pants);
    ctx.restore();
    return;
  }

  const crouch = f.state === STATE.crouch;
  const hipY = crouch ? -38 : -58;
  const shoulderY = hipY - (crouch ? 26 : 34);
  const headY = shoulderY - 16;
  const bob = f.state === STATE.idle ? Math.sin(frame * 0.12) * 2 : 0;

  // Legs: stance, walk cycle, jump tuck, or the kicking leg.
  const kicking = f.state === STATE.attack && f.moveName === 'kick' && movePhase(f.move, f.moveFrame) !== 'recovery';
  const sweeping = f.state === STATE.attack && f.moveName === 'sweep' && movePhase(f.move, f.moveFrame) === 'active';
  const legColor = flash ? '#ffffff' : p.pants;
  if (kicking) {
    limb(ctx, 0, hipY + bob, 40, -0.25, 9 * bulk, legColor);
    limb(ctx, 0, hipY + bob, 34, Math.PI / 2 + 0.2, 9 * bulk, legColor);
  } else if (sweeping) {
    limb(ctx, 0, hipY + bob, 42, 0.12, 9 * bulk, legColor);
    limb(ctx, 0, hipY + bob, 30, Math.PI / 2 + 0.5, 9 * bulk, legColor);
  } else if (!f.grounded) {
    limb(ctx, 0, hipY + bob, 32, Math.PI / 2 - 0.5, 9 * bulk, legColor);
    limb(ctx, 0, hipY + bob, 32, Math.PI / 2 + 0.55, 9 * bulk, legColor);
  } else if (f.state === STATE.walk) {
    const swing = Math.sin(f.walkCycle * 0.45) * 0.5;
    limb(ctx, 0, hipY + bob, 56, Math.PI / 2 + swing, 9 * bulk, legColor);
    limb(ctx, 0, hipY + bob, 56, Math.PI / 2 - swing, 9 * bulk, legColor);
  } else if (crouch) {
    limb(ctx, 0, hipY + bob, 34, Math.PI / 2 - 0.7, 9 * bulk, legColor);
    limb(ctx, 0, hipY + bob, 34, Math.PI / 2 + 0.75, 9 * bulk, legColor);
  } else {
    limb(ctx, 0, hipY + bob, 57, Math.PI / 2 - 0.28, 9 * bulk, legColor);
    limb(ctx, 0, hipY + bob, 57, Math.PI / 2 + 0.3, 9 * bulk, legColor);
  }

  // Torso and belt.
  ctx.fillStyle = flash ? '#ffffff' : p.gi;
  ctx.beginPath();
  ctx.moveTo(-13 * bulk, hipY + bob);
  ctx.lineTo(13 * bulk, hipY + bob);
  ctx.lineTo(10 * bulk, shoulderY + bob);
  ctx.lineTo(-10 * bulk, shoulderY + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.giDark;
  ctx.fillRect(-13 * bulk, hipY - 4 + bob, 26 * bulk, 6);

  // Arms by state: guard, jab extension, block cross, dash lead.
  const armColor = flash ? '#ffffff' : p.skin;
  const attacking = f.state === STATE.attack;
  const phase = attacking ? movePhase(f.move, f.moveFrame) : null;
  const punching = attacking && (f.moveName === 'jab' || f.moveName === 'jumpJab' || f.moveName === 'dash');
  if (f.blocking || f.state === STATE.blockstun) {
    limb(ctx, 6, shoulderY + 4 + bob, 26, 0.5, 8 * bulk, armColor);
    limb(ctx, 6, shoulderY + 10 + bob, 26, -0.35, 8 * bulk, armColor);
    ctx.strokeStyle = 'rgba(140,220,255,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(16, shoulderY + 16 + bob, 30, -1.1, 1.1);
    ctx.stroke();
  } else if (punching && phase === 'active') {
    limb(ctx, 8, shoulderY + 4 + bob, 38, 0.05, 8 * bulk, armColor);
    limb(ctx, -6, shoulderY + 6 + bob, 22, 0.9, 8 * bulk, armColor);
  } else if (punching && phase === 'startup') {
    limb(ctx, 8, shoulderY + 4 + bob, 20, 0.7, 8 * bulk, armColor);
    limb(ctx, -6, shoulderY + 6 + bob, 22, 0.9, 8 * bulk, armColor);
  } else if (f.state === STATE.hitstun) {
    limb(ctx, 4, shoulderY + 4 + bob, 24, -0.7, 8 * bulk, armColor);
    limb(ctx, -6, shoulderY + 6 + bob, 24, 2.2, 8 * bulk, armColor);
  } else {
    const guardBob = Math.sin(frame * 0.12 + 1) * 2;
    limb(ctx, 8, shoulderY + 4 + bob, 24, 0.55 + guardBob * 0.02, 8 * bulk, armColor);
    limb(ctx, -6, shoulderY + 6 + bob, 24, 0.95, 8 * bulk, armColor);
  }

  // Head, hair and each fighter's signature.
  ctx.fillStyle = flash ? '#ffffff' : p.skin;
  ctx.beginPath();
  ctx.arc(3, headY + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.hair;
  if (f.bulky) {
    // Mohawk.
    ctx.fillRect(-3, headY - 17 + bob, 13, 8);
    ctx.fillRect(-1, headY - 21 + bob, 8, 5);
  } else {
    ctx.beginPath();
    ctx.arc(3, headY - 3 + bob, 11, Math.PI, Math.PI * 2);
    ctx.fill();
    // Headband with trailing tails.
    ctx.fillStyle = p.accent;
    ctx.fillRect(-8, headY - 7 + bob, 22, 5);
    const tail = Math.sin(frame * 0.2) * 3;
    limb(ctx, -8, headY - 5 + bob, 16, Math.PI + 0.35 + tail * 0.03, 4, p.accent);
    limb(ctx, -8, headY - 4 + bob, 13, Math.PI + 0.6 - tail * 0.03, 4, p.accent);
  }
  // Eye.
  ctx.fillStyle = '#14161f';
  ctx.fillRect(9, headY - 1 + bob, 3, 3);

  ctx.restore();
}

function healthBar(ctx, f, shownHealth, side) {
  const w = 372;
  const h = 20;
  const x = side === 0 ? 28 : VIEW.width - 28 - w;
  const y = 26;
  const frac = Math.max(0, f.health / MATCH.maxHealth);
  const ghost = Math.max(frac, shownHealth / MATCH.maxHealth);
  ctx.save();
  ctx.translate(x, y);
  if (side === 1) ctx.transform(-1, 0, 0, 1, w, 0);
  ctx.transform(1, 0, -0.18, 1, 0, 0);
  ctx.fillStyle = 'rgba(10,12,24,0.8)';
  ctx.fillRect(-3, -3, w + 6, h + 6);
  ctx.fillStyle = '#3a3f55';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#f2f0e6';
  ctx.fillRect(0, 0, w * ghost, h);
  ctx.fillStyle = frac > 0.3 ? '#ffd23e' : '#e8443a';
  ctx.fillRect(0, 0, w * frac, h);
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = side === 0 ? 'left' : 'right';
  ctx.fillText(f.name.toUpperCase(), side === 0 ? 30 : VIEW.width - 30, y + h + 22);

  // Round pips.
  for (let i = 0; i < MATCH.roundsToWin; i += 1) {
    const px = side === 0 ? 34 + i * 20 : VIEW.width - 34 - i * 20;
    ctx.fillStyle = i < f.wins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(px, y + h + 36, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Meter bar along the bottom edge.
  const mw = 300;
  const mx = side === 0 ? 28 : VIEW.width - 28 - mw;
  const my = VIEW.height - 30;
  ctx.fillStyle = 'rgba(10,12,24,0.8)';
  ctx.fillRect(mx - 2, my - 2, mw + 4, 14);
  ctx.fillStyle = '#3a3f55';
  ctx.fillRect(mx, my, mw, 10);
  const ready = f.meter >= MATCH.specialCost;
  ctx.fillStyle = ready ? '#5ee1ff' : '#2e7fa8';
  const fill = (f.meter / MATCH.maxMeter) * mw;
  ctx.fillRect(side === 0 ? mx : mx + mw - fill, my, fill, 10);
  if (ready) {
    ctx.fillStyle = '#5ee1ff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = side === 0 ? 'left' : 'right';
    ctx.fillText('SPECIAL READY', side === 0 ? mx : mx + mw, my - 6);
  }
}

function banner(ctx, text, sub, color = '#ffd23e') {
  ctx.textAlign = 'center';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(10,12,24,0.85)';
  ctx.strokeText(text, VIEW.width / 2, 240);
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW.width / 2, 240);
  if (sub) {
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, VIEW.width / 2, 286);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, VIEW.width / 2, 286);
  }
}

function titleScreen(ctx, frame) {
  ctx.fillStyle = 'rgba(8,10,22,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(10,12,24,0.9)';
  ctx.strokeText('NEON DOJO DUEL', VIEW.width / 2, 150);
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('NEON DOJO DUEL', VIEW.width / 2, 150);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Two fighters. One keyboard. Best of three rounds.', VIEW.width / 2, 190);

  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    ['RIN (P1)', 'A / D move · W jump · S crouch · F jab · G kick · H dash strike'],
    ['BORO (P2)', '← / → move · ↑ jump · ↓ crouch · K jab · L kick · ; dash strike'],
    ['BLOCK', 'Hold away from your opponent. Crouch + jab sweeps. Dash strike costs half meter.'],
    ['SOLO', 'Press C to hand Boro to the CPU. Press ENTER or click to fight.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 250 + i * 34;
    ctx.fillStyle = '#5ee1ff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(head, 150, y);
    ctx.fillStyle = '#e8e4da';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(body, 300, y);
  });

  if (Math.floor(frame / 30) % 2 === 0) {
    ctx.textAlign = 'center';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23e';
    ctx.fillText('PRESS ENTER TO FIGHT', VIEW.width / 2, 440);
  }
}

/** Draw the whole frame from the game state main.js owns. */
export function draw(ctx, game) {
  const { fighters, shownHealth, phase, bannerText, bannerSub, sparks, frame, shake, secondsLeft, round } = game;
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }
  stage(ctx, frame);
  drawFighter(ctx, fighters[0], frame);
  drawFighter(ctx, fighters[1], frame);

  for (const s of sparks) {
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + s.vx * 0.03, s.y + s.vy * 0.03);
    ctx.stroke();
  }
  ctx.restore();

  healthBar(ctx, fighters[0], shownHealth[0], 0);
  healthBar(ctx, fighters[1], shownHealth[1], 1);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(String(Math.max(0, Math.ceil(secondsLeft))), VIEW.width / 2, 58);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#c9c4b8';
  ctx.fillText(`ROUND ${round}`, VIEW.width / 2, 78);

  if (phase === 'title') titleScreen(ctx, frame);
  else if (bannerText) banner(ctx, bannerText, bannerSub, phase === 'roundEnd' && bannerText === 'K.O.' ? '#e8443a' : '#ffd23e');
}
