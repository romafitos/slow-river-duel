/* Rendering. One frame is: stage, range arcs for any swinging move,
   both fighters, particles, floating damage numbers, then the HUD and
   whichever screen sits on top. Screen shake offsets the whole world
   a few pixels and decays, so a heavy hit lands visually without
   blurring the screenshot. */

import { VIEW_W, VIEW_H, GROUND_Y } from './config.js';
import { drawStage } from './stage.js';
import { drawFighter } from './sprites.js';
import { attackBox } from './hitboxes.js';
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

  drawStage(ctx, game.frame);

  if (game.screen === 'fight' || game.screen === 'end') {
    drawRangeArcs(ctx, game);
    drawGroundRuler(ctx, game);
    drawFighter(ctx, game.p2, game.frame);
    drawFighter(ctx, game.p1, game.frame);
    game.particles.draw(ctx);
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
    kind: 'heron', x: 390, y: 418, facing: 1,
    state: 'idle', stateFrame: game.frame, move: null, moveFrame: 0,
    hitFlash: 0, walkPhase: game.frame, lastMoveName: '',
  };
  const ghost2 = {
    kind: 'tortoise', x: 890, y: 418, facing: -1,
    state: 'idle', stateFrame: game.frame, move: null, moveFrame: 0,
    hitFlash: 0, walkPhase: game.frame, lastMoveName: '',
  };
  drawFighter(ctx, ghost1, game.frame);
  drawFighter(ctx, ghost2, game.frame);
}

function drawRangeArcs(ctx, game) {
  drawOneArc(ctx, game.p1);
  drawOneArc(ctx, game.p2);
}

function drawOneArc(ctx, fighter) {
  if (!fighter.move) return;
  if (fighter.state !== 'attack') return;
  const phase = movePhase(fighter.move, fighter.moveFrame);
  if (phase === 'recovery') return;
  const box = attackBox(fighter);
  if (!box) return;
  const hot = phase === 'active';
  const cx = fighter.x;
  const cy = fighter.y - 60;
  const reach = fighter.move.range + 40;
  const sweep = hot ? 1.15 : 0.7;
  const base = fighter.facing === 1 ? -0.5 : Math.PI - 0.65;
  ctx.save();
  ctx.globalAlpha = hot ? 0.5 : 0.22;
  ctx.fillStyle = fighter.kind === 'heron' ? '#ffd23d' : '#ff8a3d';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, reach, base, base + sweep * fighter.facing, fighter.facing === -1);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = hot ? 0.95 : 0.45;
  ctx.strokeStyle = fighter.kind === 'heron' ? '#ffe066' : '#ffb37d';
  ctx.lineWidth = hot ? 5 : 3;
  ctx.beginPath();
  ctx.arc(cx, cy, reach, base, base + sweep * fighter.facing, fighter.facing === -1);
  ctx.stroke();
  ctx.globalAlpha = hot ? 0.85 : 0.4;
  ctx.strokeStyle = '#fff6e8';
  ctx.lineWidth = 2;
  ctx.strokeRect(box.x, box.y, box.w, box.h);
  ctx.restore();
}

function drawGroundRuler(ctx, game) {
  const p1 = game.p1;
  const p2 = game.p2;
  const left = Math.min(p1.x, p2.x);
  const right = Math.max(p1.x, p2.x);
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 246, 232, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(left, GROUND_Y + 26);
  ctx.lineTo(right, GROUND_Y + 26);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255, 246, 232, 0.6)';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  const mid = (left + right) * 0.5;
  ctx.fillText('GAP ' + Math.max(0, Math.round(right - left)) + ' px', mid, GROUND_Y + 48);
  ctx.restore();
  ctx.textAlign = 'left';
}
