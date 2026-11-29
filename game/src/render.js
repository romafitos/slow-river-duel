/* Rendering. One frame is: stage, thin swing arcs for any swinging
   move with a starburst at the contact point, both fighters, block
   shields, particles, floating damage numbers, then the HUD and
   whichever screen sits on top. During a fight the camera zooms 1.3x
   into the action band and follows the fighters' midpoint, so the
   pair fills the frame instead of floating in empty sky. No debug
   overlays: no range fans, no hitbox boxes, no ground ruler, no
   footer hint inside the canvas. */

import { VIEW_W, VIEW_H, GROUND_Y, CAM_ZOOM, CAM_CY, FIGHTER_SCALE } from './config.js';
import { drawStage } from './stage.js';
import { drawFighter } from './sprites.js';
import { attackBox, hurtBox, boxesOverlap } from './hitboxes.js';
import { drawHud, drawTitle, drawSelect, drawMatchEnd } from './hud.js';
import { movePhase } from './frameData.js';

export function drawGame(ctx, game) {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const shake = game.shake;
  if (shake > 0.3) {
    const sx = Math.sin(game.frame * 1.7) * shake * 0.5;
    const sy = Math.cos(game.frame * 2.3) * shake * 0.35;
    ctx.translate(sx, sy);
  }

  /* Camera: full frame on menus, zoomed + following on fight/end.
     The zoomed window is 985 world units wide; the centre clamps so
     the stage edges stay in view when a fighter is pushed to a wall. */
  const zoomed = game.screen === 'fight' || game.screen === 'end';
  let camX = 640;
  if (zoomed) {
    const mid = (game.p1.x + game.p2.x) * 0.5;
    const half = VIEW_W * 0.5 / CAM_ZOOM;
    camX = Math.max(70 + half, Math.min(1210 - half, mid));
    ctx.translate(VIEW_W * 0.5, CAM_CY);
    ctx.scale(CAM_ZOOM, CAM_ZOOM);
    ctx.translate(-camX, -CAM_CY);
  }

  drawStage(ctx, game.frame);

  if (game.screen === 'fight' || game.screen === 'end') {
    drawAttackArcs(ctx, game);
    drawFighter(ctx, game.p2, game.frame);
    drawFighter(ctx, game.p1, game.frame);
    drawBlockShield(ctx, game.p1);
    drawBlockShield(ctx, game.p2);
    game.particles.draw(ctx);
    drawFloaters(ctx, game);
  } else if (game.screen === 'select') {
    game.particles.draw(ctx);
  }

  ctx.restore();

  if (game.screen === 'title') {
    drawTitle(ctx, game);
  } else if (game.screen === 'select') {
    drawSelect(ctx, game);
    drawSelectFighters(ctx, game);
  } else if (game.screen === 'fight') {
    drawHud(ctx, game);
  } else if (game.screen === 'end') {
    drawHud(ctx, game);
    drawMatchEnd(ctx, game);
  }
}

function drawSelectFighters(ctx, game) {
  const ghost1 = {
    kind: 'heron', x: 390, y: 432, facing: 1,
    state: 'idle', stateFrame: game.frame, move: null, moveFrame: 0,
    hitFlash: 0, walkPhase: game.frame, lastMoveName: '',
  };
  const ghost2 = {
    kind: 'tortoise', x: 890, y: 432, facing: -1,
    state: 'idle', stateFrame: game.frame, move: null, moveFrame: 0,
    hitFlash: 0, walkPhase: game.frame, lastMoveName: '',
  };
  drawFighter(ctx, ghost1, game.frame, 0.85);
  drawFighter(ctx, ghost2, game.frame, 0.85);
}

/* Thin swing arcs that follow the weapon's path, never a solid fan.
   The arc runs from the beak tip (heron) or shell edge (tortoise) to
   the contact point on the defender, and on active frames a starburst
   bursts exactly where beak meets shell. */
function drawAttackArcs(ctx, game) {
  drawOneArc(ctx, game.p1, game.p2);
  drawOneArc(ctx, game.p2, game.p1);
}

function drawOneArc(ctx, attacker, defender) {
  if (!attacker.move) return;
  if (attacker.state !== 'attack') return;
  const phase = movePhase(attacker.move, attacker.moveFrame);
  if (phase === 'recovery') return;
  const box = attackBox(attacker);
  if (!box) return;
  const hot = phase === 'active';
  const origin = attackOrigin(attacker, phase);
  const contact = contactPoint(attacker, defender, box);
  const midX = (origin.x + contact.x) * 0.5;
  const midY = Math.min(origin.y, contact.y) - 36;

  ctx.save();
  ctx.globalAlpha = hot ? 0.9 : 0.35;
  ctx.strokeStyle = attacker.kind === 'heron' ? '#ffe066' : '#ffb37d';
  ctx.lineWidth = hot ? 4 : 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(origin.x, origin.y);
  ctx.quadraticCurveTo(midX, midY, contact.x, contact.y);
  ctx.stroke();
  if (hot) {
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = '#fff6e8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y);
    ctx.quadraticCurveTo(midX, midY, contact.x, contact.y);
    ctx.stroke();
    drawStarburst(ctx, contact.x, contact.y);
  }
  ctx.restore();
}

function attackOrigin(attacker, phase) {
  const s = FIGHTER_SCALE;
  if (attacker.kind === 'heron') {
    const pull = phase === 'active' ? 34 : phase === 'startup' ? -26 : -10;
    const dip = phase === 'active' ? 6 : 0;
    return {
      x: attacker.x + attacker.facing * (26 + pull + 56) * s,
      y: attacker.y - (196 + dip) * s,
    };
  }
  return {
    x: attacker.x + attacker.facing * 78 * s,
    y: attacker.y - 52 * s,
  };
}

function contactPoint(attacker, defender, box) {
  const hurt = hurtBox(defender);
  const reachX = attacker.facing === 1 ? box.x + box.w : box.x;
  let cx = reachX;
  if (boxesOverlap(box, hurt)) {
    cx = attacker.facing === 1 ? hurt.x : hurt.x + hurt.w;
    cx = Math.max(box.x, Math.min(box.x + box.w, cx));
  }
  return { x: cx, y: box.y + box.h * 0.5 };
}

function drawStarburst(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#ffe066';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i += 1) {
    const a = i * Math.PI * 0.25 + 0.4;
    const len = i % 2 === 0 ? 26 : 16;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff6e8';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 224, 102, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/* Block is a shield ring anchored on the body, not a floating label:
   a cyan ellipse hugging the shell (or the heron's raised wing side),
   so the head stays visible above it. */
function drawBlockShield(ctx, fighter) {
  if (fighter.state !== 'block' && fighter.state !== 'blockstun') return;
  if (fighter.state === 'blockstun' && fighter.blockFlash <= 0) return;
  const s = FIGHTER_SCALE;
  const ring = fighter.kind === 'heron'
    ? { cx: 0, cy: -112, rx: 44, ry: 66 }
    : { cx: 0, cy: -52, rx: 92, ry: 62 };
  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.scale(fighter.facing * s, s);
  ctx.fillStyle = 'rgba(143, 216, 255, 0.16)';
  ctx.strokeStyle = '#8fd8ff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(ring.cx, ring.cy, ring.rx, ring.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 246, 232, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(ring.cx, ring.cy, ring.rx - 6, ring.ry - 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawFloaters(ctx, game) {
  ctx.save();
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 30));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - (40 - f.life) * 0.4);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}
