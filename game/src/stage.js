/* The stage: a riverbank at dusk. A flat arena on purpose — nothing
   on the ground competes with the fighters. The sun sits low, the
   river catches its light in slow moving bands, reeds frame the two
   edges, and a few birds cross the sky. Everything is drawn from
   code, and every moving part is a function of the frame number, so
   the same frame always paints the same picture. */

import { VIEW_W, VIEW_H, GROUND_Y, PALETTE } from './config.js';

export function drawStage(ctx, frame) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.45, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);

  /* The sun sits small and high on the right, clear of the fighters,
     so it never sits behind a head and washes it out. */
  const glow = ctx.createRadialGradient(1120, 165, 10, 1120, 165, 190);
  glow.addColorStop(0, PALETTE.sunGlow);
  glow.addColorStop(1, 'rgba(255, 180, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(930, 0, 350, 355);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(1120, 165, 40, 0, Math.PI * 2);
  ctx.fill();

  drawBirds(ctx, frame);

  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 420);
  ctx.quadraticCurveTo(220, 330, 480, 410);
  ctx.quadraticCurveTo(760, 480, 1040, 400);
  ctx.quadraticCurveTo(1180, 370, VIEW_W, 420);
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(300, 400, 640, 460);
  ctx.quadraticCurveTo(980, 510, VIEW_W, 450);
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  const river = ctx.createLinearGradient(0, 470, 0, GROUND_Y);
  river.addColorStop(0, PALETTE.riverLight);
  river.addColorStop(0.5, PALETTE.river);
  river.addColorStop(1, PALETTE.riverDark);
  ctx.fillStyle = river;
  ctx.fillRect(0, 478, VIEW_W, GROUND_Y - 478);

  ctx.strokeStyle = 'rgba(255, 230, 170, 0.55)';
  ctx.lineWidth = 2;
  for (let band = 0; band < 4; band += 1) {
    const y = 492 + band * 18;
    const drift = Math.sin(frame * 0.02 + band * 1.7) * 26;
    ctx.beginPath();
    for (let x = -40; x <= VIEW_W + 40; x += 40) {
      const wave = Math.sin(x * 0.02 + frame * 0.03 + band) * 3;
      const px = x + drift * 0.12;
      if (x === -40) ctx.moveTo(px, y + wave);
      else ctx.lineTo(px, y + wave);
    }
    ctx.stroke();
  }

  const ground = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  ground.addColorStop(0, PALETTE.groundTop);
  ground.addColorStop(1, PALETTE.ground);
  ctx.fillStyle = ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
  ctx.fillStyle = PALETTE.grassDark;
  for (let x = 24; x < VIEW_W; x += 46) {
    const sway = Math.sin(frame * 0.03 + x * 0.11) * 3;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 10);
    ctx.lineTo(x + 4 + sway, GROUND_Y - 8);
    ctx.lineTo(x + 9, GROUND_Y + 10);
    ctx.closePath();
    ctx.fill();
  }

  drawReeds(ctx, 30, frame);
  drawReeds(ctx, VIEW_W - 30, frame + 40);
}

function drawBirds(ctx, frame) {
  ctx.strokeStyle = 'rgba(40, 20, 50, 0.75)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    const bx = ((frame * 0.35 + i * 420) % 1500) - 110;
    const by = 90 + i * 42 + Math.sin(frame * 0.05 + i * 2) * 8;
    const flap = Math.sin(frame * 0.3 + i * 1.3) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 12, by + flap);
    ctx.quadraticCurveTo(bx, by - 4, bx, by);
    ctx.quadraticCurveTo(bx, by - 4, bx + 12, by + flap);
    ctx.stroke();
  }
}

function drawReeds(ctx, baseX, frame) {
  ctx.strokeStyle = PALETTE.reed;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i += 1) {
    const x = baseX + (i - 2) * 13;
    const lean = Math.sin(frame * 0.025 + i * 1.1) * 6;
    const top = GROUND_Y - 52 - (i % 3) * 16;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 6);
    ctx.quadraticCurveTo(x + lean * 0.5, (GROUND_Y + top) * 0.5, x + lean, top);
    ctx.stroke();
    if (i % 2 === 0) {
      ctx.fillStyle = '#8a6b3a';
      ctx.beginPath();
      ctx.ellipse(x + lean, top - 6, 4, 11, lean * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
