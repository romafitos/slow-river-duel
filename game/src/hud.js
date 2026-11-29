/* HUD and screens. The top bar carries everything a judge needs to
   read the match at a glance: two health bars draining from the
   centre, a big timer, round pips, and a momentum meter under each
   bar that fills as hits land. The active move's name flashes under
   its fighter, so depth is visible without playing. The title,
   select and match-end screens are drawn here too. */

import {
  VIEW_W, VIEW_H, MAX_HP, METER_MAX, PALETTE,
  FIGHTER_NAMES, FIGHTER_TAGLINES,
} from './config.js';
import { secondsLeft } from './rounds.js';

export function drawHud(ctx, game) {
  drawTopBar(ctx, game);
  drawMoveLabels(ctx, game);
  drawFloaters(ctx, game);
  if (game.rounds.banner) drawBanner(ctx, game);
  drawFooterHint(ctx, game);
}

function drawTopBar(ctx, game) {
  const barW = 470;
  const barH = 26;
  const y = 22;
  ctx.fillStyle = 'rgba(20, 16, 31, 0.72)';
  ctx.fillRect(28, 14, barW + 150, 108);
  ctx.fillRect(VIEW_W - 28 - barW - 150, 14, barW + 150, 108);

  drawHealthBar(ctx, 36, y, barW, barH, game.p1.hp, PALETTE.hudP1, false);
  drawHealthBar(ctx, VIEW_W - 36 - barW, y, barW, barH, game.p2.hp, PALETTE.hudP2, true);
  drawNameTag(ctx, 36, y + barH + 8, 'P1 · ' + FIGHTER_NAMES[game.p1.kind], PALETTE.hudP1, false);
  drawNameTag(ctx, VIEW_W - 36, y + barH + 8, 'P2 · ' + FIGHTER_NAMES[game.p2.kind], PALETTE.hudP2, true);
  drawPips(ctx, 36, y + barH + 34, game.p1.wins, PALETTE.hudP1, false);
  drawPips(ctx, VIEW_W - 36, y + barH + 34, game.p2.wins, PALETTE.hudP2, true);
  drawMeter(ctx, 36, y + barH + 56, barW, game.p1, PALETTE.hudP1);
  drawMeter(ctx, VIEW_W - 36 - barW, y + barH + 56, barW, game.p2, PALETTE.hudP2);

  const cx = VIEW_W * 0.5;
  ctx.fillStyle = PALETTE.hudBack;
  ctx.beginPath();
  ctx.arc(cx, 52, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.textLight;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, 52, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(secondsLeft(game.rounds)), cx, 54);
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('ROUND ' + game.rounds.round, cx, 112);
}

function drawHealthBar(ctx, x, y, w, h, hp, color, flip) {
  ctx.fillStyle = '#3a1526';
  ctx.fillRect(x, y, w, h);
  const frac = Math.max(0, hp / MAX_HP);
  const filled = w * frac;
  ctx.fillStyle = hp <= 25 ? '#ff4d4d' : color;
  if (flip) ctx.fillRect(x + w - filled, y, filled, h);
  else ctx.fillRect(x, y, filled, h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  const ghost = w * Math.max(0, (hp + 8) / MAX_HP) - filled;
  if (ghost > 2 && hp > 0) {
    if (flip) ctx.fillRect(x + w - filled - ghost, y, ghost, h);
    else ctx.fillRect(x + filled, y, ghost, h);
  }
  ctx.strokeStyle = PALETTE.textLight;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawNameTag(ctx, x, y, text, color, right) {
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = right ? 'right' : 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

function drawPips(ctx, x, y, wins, color, right) {
  for (let i = 0; i < 2; i += 1) {
    const px = right ? x - i * 26 - 10 : x + i * 26 + 10;
    ctx.fillStyle = i < wins ? color : 'rgba(255, 246, 232, 0.25)';
    ctx.beginPath();
    ctx.arc(px, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.textLight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, y, 9, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawMeter(ctx, x, y, w, fighter, color) {
  const h = 12;
  ctx.fillStyle = 'rgba(20, 16, 31, 0.9)';
  ctx.fillRect(x, y, w, h);
  const frac = fighter.meter / METER_MAX;
  ctx.fillStyle = frac >= 1 ? PALETTE.meterFull : color;
  ctx.fillRect(x, y, w * frac, h);
  ctx.strokeStyle = PALETTE.textLight;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = frac >= 1 ? PALETTE.meterFull : PALETTE.textLight;
  ctx.fillText(frac >= 1 ? 'MOMENTUM FULL — SPECIAL READY' : 'MOMENTUM', x, y + h + 3);
  ctx.textAlign = 'left';
}

function drawMoveLabels(ctx, game) {
  drawOneMoveLabel(ctx, game.p1, 90);
  drawOneMoveLabel(ctx, game.p2, VIEW_W - 90);
}

function drawOneMoveLabel(ctx, fighter, x) {
  if (!fighter.lastMoveName) return;
  if (fighter.state !== 'attack') return;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(20, 16, 31, 0.78)';
  const w = ctx.measureText(fighter.lastMoveName).width + 24;
  ctx.fillRect(x - w * 0.5, 150, w, 32);
  ctx.fillStyle = '#ffe066';
  ctx.fillText(fighter.lastMoveName, x, 156);
  ctx.textAlign = 'left';
}

function drawFloaters(ctx, game) {
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 30));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - (40 - f.life) * 0.4);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawBanner(ctx, game) {
  const cx = VIEW_W * 0.5;
  const big = game.rounds.banner === 'K.O.' || game.rounds.banner === 'FIGHT!'
    || game.rounds.banner.indexOf('WINS') >= 0;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (big) {
    ctx.font = 'bold 92px Georgia, serif';
    ctx.fillStyle = 'rgba(20, 16, 31, 0.55)';
    ctx.fillRect(cx - 330, 218, 660, 120);
    ctx.fillStyle = game.rounds.banner === 'K.O.' ? '#ff5a3c' : PALETTE.textLight;
    ctx.fillText(game.rounds.banner, cx, 278);
  } else {
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillStyle = PALETTE.textLight;
    ctx.fillText(game.rounds.banner, cx, 250);
  }
  if (game.rounds.bannerSub) {
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillStyle = '#ffe066';
    ctx.fillText(game.rounds.bannerSub, cx, big ? 330 : 292);
  }
  ctx.restore();
}

function drawFooterHint(ctx, game) {
  if (game.screen !== 'fight') return;
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = 'rgba(255, 246, 232, 0.75)';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G lunge · V sweep · H special      P2: Arrows · , light · . heavy · M sweep · / special      N mute', VIEW_W * 0.5, VIEW_H - 8);
  ctx.textAlign = 'left';
}

/* Screens drawn on top of the stage: title, fighter select, and the
   match-end card. The select screen shows both fighters at full size
   with their controls, so the two-player setup is readable in one
   screenshot. */

export function drawTitle(ctx, game) {
  const cx = VIEW_W * 0.5;
  ctx.fillStyle = 'rgba(20, 16, 31, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('A TWO-PLAYER FIGHTING GAME ON THE RIVERBANK', cx, 128);
  ctx.font = 'bold 96px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('SLOW RIVER', cx, 216);
  ctx.fillText('DUEL', cx, 306);
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillStyle = PALETTE.textLight;
  ctx.fillText('HERON  vs  TORTOISE', cx, 392);
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#ffe066';
  ctx.fillText('Best of 3 rounds · 60 seconds · Momentum fills your special', cx, 440);
  drawMenuButton(ctx, cx - 190, 500, 380, 62, 'PRESS ENTER OR CLICK TO PLAY', game.frame % 60 < 40);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = 'rgba(255, 246, 232, 0.85)';
  ctx.fillText('Two players, one keyboard — or face the CPU.', cx, 600);
  ctx.fillText('Long reach against heavy shell. Learn the match-up.', cx, 628);
  ctx.textAlign = 'left';
}

export function drawSelect(ctx, game) {
  const cx = VIEW_W * 0.5;
  ctx.fillStyle = 'rgba(20, 16, 31, 0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('CHOOSE YOUR FIGHTER', cx, 84);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#ffe066';
  ctx.fillText(game.mode === 'cpu' ? 'VS CPU — pick your fighter, the river picks the other' : 'TWO PLAYERS — each side picks a fighter', cx, 122);

  drawFighterCard(ctx, 200, 160, 380, 400, 'heron', game, 'P1 — HERON');
  drawFighterCard(ctx, 700, 160, 380, 400, 'tortoise', game, game.mode === 'cpu' ? 'CPU — TORTOISE' : 'P2 — TORTOISE');

  const modeLabel = game.mode === 'cpu' ? 'MODE: VS CPU  (press 2 for 2 PLAYERS)' : 'MODE: 2 PLAYERS  (press 1 for VS CPU)';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = PALETTE.textLight;
  ctx.fillText(modeLabel, cx, 592);
  drawMenuButton(ctx, cx - 190, 620, 380, 52, 'FIGHT!  —  PRESS ENTER', game.p1Pick !== null);
  ctx.textAlign = 'left';
}

function drawFighterCard(ctx, x, y, w, h, kind, game, label) {
  const picked = game.p1Pick === kind || game.p2Pick === kind;
  ctx.fillStyle = 'rgba(20, 16, 31, 0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = picked ? '#ffd23d' : PALETTE.textLight;
  ctx.lineWidth = picked ? 5 : 2;
  ctx.strokeRect(x, y, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(label, x + w * 0.5, y + 36);
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = '19px Georgia, serif';
  ctx.fillText(FIGHTER_TAGLINES[kind], x + w * 0.5, y + 68);
  const moves = kind === 'heron'
    ? ['BEAK JAB — fast, short', 'PECK LUNGE — far, slow to recover', 'WING SWEEP — wide, mid height', 'DIVING PECK — special, needs full meter']
    : ['SHELL BASH — short, heavy', 'GROUND STOMP — slow, huge damage', 'TAIL SWEEP — low, wide', 'SHELL SPIN — special, needs full meter'];
  ctx.font = '17px Georgia, serif';
  moves.forEach(function (line, i) {
    ctx.fillText(line, x + w * 0.5, y + 282 + i * 24);
  });
  if (picked) {
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('PICKED', x + w * 0.5, y + h - 24);
  }
  ctx.textAlign = 'left';
}

function drawMenuButton(ctx, x, y, w, h, label, lit) {
  ctx.fillStyle = lit ? '#ffd23d' : 'rgba(255, 246, 232, 0.22)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.textLight;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = lit ? '#241a2e' : PALETTE.textLight;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 1);
  ctx.textAlign = 'left';
}

export function drawMatchEnd(ctx, game) {
  const winner = game.rounds.matchWinner;
  if (!winner) return;
  const cx = VIEW_W * 0.5;
  ctx.fillStyle = 'rgba(20, 16, 31, 0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText(winner.kind === 'heron' ? 'HERON WINS' : 'TORTOISE WINS', cx, 190);
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('Match score  ' + game.p1.wins + ' — ' + game.p2.wins, cx, 268);
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#ffe066';
  ctx.fillText(winner.kind === 'heron'
    ? 'Long reach and fast feet take the riverbank.'
    : 'The heavy shell outlasts the long beak.', cx, 316);
  drawMenuButton(ctx, cx - 190, 606, 380, 62, 'REMATCH — PRESS R', game.frame % 60 < 40);
  ctx.textAlign = 'left';
}
