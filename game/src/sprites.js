/* Procedural sprites, part two: the tortoise, the knockout poses,
   and the shared draw entry used by the renderer. */

import { PALETTE, FIGHTER_SCALE } from './config.js';
import { movePhase } from './frameData.js';

export function drawFighter(ctx, fighter, frame, scale) {
  const s = scale === undefined ? FIGHTER_SCALE : scale;
  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  /* A knocked-out fighter falls away from the winner, so the loser
     stays visible beside the winner instead of under their feet. */
  if (fighter.state === 'ko') ctx.translate(-fighter.facing * 90, 0);
  drawShadow(ctx, fighter);
  ctx.scale(fighter.facing * s, s);
  if (fighter.state === 'ko') {
    if (fighter.kind === 'heron') drawHeronKo(ctx, fighter);
    else drawTortoiseKo(ctx, fighter);
  } else if (fighter.kind === 'heron') {
    drawHeron(ctx, fighter, frame);
  } else {
    drawTortoise(ctx, fighter, frame);
  }
  ctx.restore();
}

function drawShadow(ctx, fighter) {
  const width = fighter.kind === 'heron' ? 46 : 86;
  ctx.fillStyle = 'rgba(20, 10, 25, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, width, 9, 0, 0, Math.PI * 2);
  ctx.fill();
}

function poseOf(fighter) {
  if (fighter.state === 'attack' && fighter.move) return movePhase(fighter.move, fighter.moveFrame);
  if (fighter.state === 'block' || fighter.state === 'blockstun') return 'block';
  if (fighter.state === 'hit') return 'hit';
  if (fighter.state === 'jump') return 'jump';
  if (fighter.state === 'walk') return 'walk';
  if (fighter.state === 'win') return 'win';
  return 'idle';
}

function drawHeron(ctx, fighter, frame) {
  const pose = poseOf(fighter);
  const bob = Math.sin(frame * 0.08) * 3;
  const legSwing = Math.sin(fighter.walkPhase * 0.45) * 14;
  let lean = 0;
  let neckPull = 0;
  let wingOut = 0;
  if (pose === 'startup') { lean = -0.16; neckPull = -26; }
  if (pose === 'active') { lean = 0.22; neckPull = 34; wingOut = 1; }
  if (pose === 'recovery') { lean = 0.08; neckPull = -10; }
  if (pose === 'hit') { lean = -0.28; neckPull = -18; }
  if (pose === 'block') { lean = -0.1; wingOut = 0.6; }
  if (pose === 'win') { lean = -0.12; wingOut = 1; }

  ctx.rotate(lean);
  ctx.fillStyle = PALETTE.heronLeg;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const frontFoot = pose === 'walk' ? legSwing : 0;
  const backFoot = pose === 'walk' ? -legSwing : 0;
  ctx.beginPath();
  ctx.moveTo(-6, -78);
  ctx.lineTo(-10 + backFoot, -2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(8, -78);
  ctx.lineTo(12 + frontFoot, -2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.heronLeg;
  ctx.beginPath();
  ctx.ellipse(-10 + backFoot, -2, 12, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(12 + frontFoot, -2, 12, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.heronBody;
  ctx.beginPath();
  ctx.ellipse(0, -118 + bob * 0.3, 26, 46, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.heronAccent;
  ctx.beginPath();
  ctx.ellipse(0, -104 + bob * 0.3, 26, 16, 0.08, 0, Math.PI);
  ctx.fill();

  drawHeronWing(ctx, pose, wingOut, bob);

  const neckBaseX = 10;
  const neckBaseY = -152 + bob * 0.4;
  const headX = 26 + neckPull;
  const headY = -196 + bob * 0.6 - (pose === 'active' ? 6 : 0) - (pose === 'win' ? 12 : 0);
  ctx.strokeStyle = PALETTE.heronNeck;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(neckBaseX, neckBaseY);
  ctx.quadraticCurveTo(neckBaseX + 16 + neckPull * 0.4, -178, headX, headY);
  ctx.stroke();

  ctx.fillStyle = PALETTE.heronBody;
  ctx.beginPath();
  ctx.arc(headX, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.heronBeak;
  ctx.beginPath();
  ctx.moveTo(headX + 10, headY - 4);
  ctx.lineTo(headX + 44 + (pose === 'active' ? 12 : 0), headY + 2);
  ctx.lineTo(headX + 10, headY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d1420';
  ctx.beginPath();
  ctx.arc(headX + 4, headY - 4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.heronAccent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(headX - 10, headY - 8);
  ctx.quadraticCurveTo(headX - 22, headY - 16, headX - 30, headY - 12);
  ctx.stroke();

  if (fighter.hitFlash > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, -120, 30, 50, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHeronWing(ctx, pose, wingOut, bob) {
  ctx.fillStyle = PALETTE.heronWing;
  ctx.save();
  ctx.translate(-4, -128 + bob * 0.3);
  if (pose === 'block') ctx.rotate(-1.1);
  else if (wingOut > 0.5) ctx.rotate(-0.9);
  else ctx.rotate(0.25);
  ctx.beginPath();
  ctx.ellipse(wingOut > 0.5 ? -6 : 0, 0, 30, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.heronAccent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-24, -4);
  ctx.lineTo(22, 2);
  ctx.stroke();
  ctx.restore();
}

function drawTortoise(ctx, fighter, frame) {
  const pose = poseOf(fighter);
  const bob = Math.sin(frame * 0.07) * 2;
  const legSwing = Math.sin(fighter.walkPhase * 0.4) * 6;
  const spinning = fighter.move && fighter.move.id === 'special' && pose !== 'recovery';
  let headOut = 26;
  let shellTilt = 0;
  if (pose === 'startup') { headOut = 8; shellTilt = -0.06; }
  if (pose === 'active') { headOut = 44; shellTilt = 0.1; }
  if (pose === 'recovery') { headOut = 14; }
  if (pose === 'hit') { headOut = 4; shellTilt = -0.12; }
  if (pose === 'block') { headOut = -6; }
  if (pose === 'win') { headOut = 34; shellTilt = -0.08; }

  ctx.fillStyle = PALETTE.tortoiseSkin;
  const legs = [[-52, 4], [-18, -4], [18, 4], [52, -4]];
  legs.forEach(function (leg, i) {
    const swing = pose === 'walk' ? (i % 2 === 0 ? legSwing : -legSwing) : 0;
    ctx.beginPath();
    ctx.ellipse(leg[0] + swing, -12 + leg[1], 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.save();
  ctx.rotate(shellTilt);
  ctx.fillStyle = PALETTE.tortoiseShell;
  ctx.beginPath();
  ctx.ellipse(0, -52 + bob * 0.4, 78, 52, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.tortoiseShellDark;
  ctx.beginPath();
  ctx.ellipse(0, -52 + bob * 0.4, 78, 52, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  /* Bright rim light around the whole shell silhouette, so the dark
     green dome never melts into the brown ground and grass. */
  ctx.strokeStyle = PALETTE.tortoiseRim;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, -52 + bob * 0.4, 78, 52, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.tortoiseShellLight;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-52, -52 + bob * 0.4);
  ctx.lineTo(52, -52 + bob * 0.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -104 + bob * 0.4);
  ctx.lineTo(0, -52 + bob * 0.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-26, -96 + bob * 0.4);
  ctx.lineTo(-26, -58 + bob * 0.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(26, -96 + bob * 0.4);
  ctx.lineTo(26, -58 + bob * 0.4);
  ctx.stroke();
  if (spinning) {
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.9)';
    ctx.lineWidth = 4;
    const spinAngle = frame * 0.5;
    for (let s = 0; s < 3; s += 1) {
      const a = spinAngle + s * 2.1;
      ctx.beginPath();
      ctx.arc(0, -52, 92, a, a + 1.1);
      ctx.stroke();
    }
  }
  ctx.restore();

  if (headOut > 0) {
    ctx.fillStyle = PALETTE.tortoiseSkin;
    ctx.beginPath();
    ctx.ellipse(66 + headOut * 0.4, -62 + bob * 0.4, 20, 15, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1420';
    ctx.beginPath();
    ctx.arc(76 + headOut * 0.4, -68 + bob * 0.4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.tortoiseSkin;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(52, -58);
    ctx.lineTo(66 + headOut * 0.4, -62);
    ctx.stroke();
  }

  ctx.fillStyle = PALETTE.tortoiseBelly;
  ctx.beginPath();
  ctx.ellipse(-62, -30, 10, 16, -0.3, 0, Math.PI * 2);
  ctx.fill();

  if (fighter.hitFlash > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, -52, 78, 52, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
  }
}

function drawHeronKo(ctx, fighter) {
  ctx.fillStyle = PALETTE.heronBody;
  ctx.beginPath();
  ctx.ellipse(0, -16, 62, 20, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.heronNeck;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(48, -18);
  ctx.quadraticCurveTo(78, -26, 96, -8);
  ctx.stroke();
  ctx.fillStyle = PALETTE.heronBody;
  ctx.beginPath();
  ctx.arc(100, -8, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.heronBeak;
  ctx.beginPath();
  ctx.moveTo(108, -12);
  ctx.lineTo(138, -6);
  ctx.lineTo(108, -2);
  ctx.closePath();
  ctx.fill();
  drawXEye(ctx, 100, -8);
  ctx.strokeStyle = PALETTE.heronLeg;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-30, -20);
  ctx.lineTo(-44, -58);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-14, -22);
  ctx.lineTo(-16, -64);
  ctx.stroke();
  drawDizzyStars(ctx, 100, -40, fighter.stateFrame);
}

/* Knocked-out tortoise, flipped on its back: pale belly up, dark
   shell flat on the ground, legs kicking the air, X eye, dizzy
   stars. A pale sand patch under it lifts it off the brown ground,
   so the loser reads at a glance instead of as a dark blob. */
function drawTortoiseKo(ctx, fighter) {
  ctx.fillStyle = '#d9c49a';
  ctx.beginPath();
  ctx.ellipse(0, -4, 112, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.tortoiseShellDark;
  ctx.beginPath();
  ctx.ellipse(0, -12, 80, 24, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.tortoiseBelly;
  ctx.beginPath();
  ctx.ellipse(0, -20, 68, 20, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b98d54';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-34, -34);
  ctx.lineTo(34, -34);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.lineTo(0, -16);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.tortoiseRim;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, -20, 68, 20, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = PALETTE.tortoiseSkin;
  const legs = [[-56, -30], [-20, -38], [20, -38], [56, -30]];
  legs.forEach(function (leg) {
    ctx.beginPath();
    ctx.ellipse(leg[0], leg[1], 12, 9, 0.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = PALETTE.tortoiseSkin;
  ctx.beginPath();
  ctx.ellipse(84, -26, 19, 13, 0.3, 0, Math.PI * 2);
  ctx.fill();
  drawXEye(ctx, 90, -30);
  drawDizzyStars(ctx, 0, -72, fighter.stateFrame);
  drawDizzyStars(ctx, 84, -58, fighter.stateFrame + 20);
}

function drawXEye(ctx, x, y) {
  ctx.strokeStyle = '#1d1420';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 5, y - 5);
  ctx.lineTo(x + 5, y + 5);
  ctx.moveTo(x + 5, y - 5);
  ctx.lineTo(x - 5, y + 5);
  ctx.stroke();
}

function drawDizzyStars(ctx, x, y, frame) {
  ctx.fillStyle = '#ffe066';
  for (let i = 0; i < 5; i += 1) {
    const angle = frame * 0.08 + i * 1.26;
    const sx = x + Math.cos(angle) * 26;
    const sy = y + Math.sin(angle) * 10;
    ctx.beginPath();
    ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
