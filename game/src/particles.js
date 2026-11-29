/* Particles: hit sparks, block flashes, feathers, leaves and dust.
   A burst is spawned at the contact point the moment a hit lands, so
   the still frame of a screenshot keeps the spark frozen mid-burst.
   Particles carry their own life and fade out; the system is seeded
   through the game's rng, which keeps scripted shots reproducible. */

import { PALETTE } from './config.js';

export class ParticleSystem {
  constructor() {
    this.items = [];
  }

  clear() {
    this.items.length = 0;
  }

  spark(x, y, count, rng, big) {
    for (let i = 0; i < count; i += 1) {
      const angle = rng() * Math.PI * 2;
      const speed = 2 + rng() * (big ? 9 : 5);
      this.items.push({
        kind: 'spark',
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        life: 14 + Math.floor(rng() * 12),
        maxLife: 26,
        size: big ? 3.4 : 2.2,
        hot: rng() < 0.4,
      });
    }
  }

  hitBurst(x, y, damage, rng) {
    this.spark(x, y, damage >= 12 ? 26 : 16, rng, damage >= 12);
    for (let i = 0; i < 5; i += 1) {
      this.items.push({
        kind: 'feather',
        x: x + (rng() - 0.5) * 30,
        y: y + (rng() - 0.5) * 20,
        vx: (rng() - 0.5) * 2.5,
        vy: -0.5 - rng() * 1.5,
        life: 50 + Math.floor(rng() * 30),
        maxLife: 80,
        size: 4 + rng() * 3,
        hot: false,
      });
    }
  }

  blockBurst(x, y, rng) {
    for (let i = 0; i < 12; i += 1) {
      const angle = -Math.PI * 0.5 + (rng() - 0.5) * 1.8;
      const speed = 2 + rng() * 4;
      this.items.push({
        kind: 'block',
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 12 + Math.floor(rng() * 8),
        maxLife: 20,
        size: 2.4,
        hot: false,
      });
    }
    this.items.push({
      kind: 'ring', x, y, vx: 0, vy: 0,
      life: 16, maxLife: 16, size: 10, hot: false,
    });
  }

  koBurst(x, y, rng) {
    this.spark(x, y, 40, rng, true);
    for (let i = 0; i < 8; i += 1) {
      this.items.push({
        kind: 'leaf',
        x: x + (rng() - 0.5) * 60,
        y: y + (rng() - 0.5) * 30,
        vx: (rng() - 0.5) * 4,
        vy: -1 - rng() * 2,
        life: 60 + Math.floor(rng() * 40),
        maxLife: 100,
        size: 5 + rng() * 4,
        hot: false,
      });
    }
  }

  dust(x, y, rng) {
    for (let i = 0; i < 4; i += 1) {
      this.items.push({
        kind: 'dust',
        x: x + (rng() - 0.5) * 24,
        y: y - rng() * 4,
        vx: (rng() - 0.5) * 1.2,
        vy: -0.4 - rng() * 0.6,
        life: 22 + Math.floor(rng() * 10),
        maxLife: 32,
        size: 5 + rng() * 5,
        hot: false,
      });
    }
  }

  /* River ripple: a flat expanding ring on the water where a fighter's
     feet are, so the river reads as a mechanic — moving stirs the
     current — not as wallpaper. */
  ripple(x, y, rng) {
    this.items.push({
      kind: 'ripple',
      x, y,
      vx: 0, vy: 0,
      life: 26, maxLife: 26,
      size: 6 + rng() * 4,
      hot: false,
    });
  }

  update() {
    for (let i = this.items.length - 1; i >= 0; i -= 1) {
      const p = this.items[i];
      p.life -= 1;
      if (p.life <= 0) {
        this.items.splice(i, 1);
        continue;
      }
      if (p.kind === 'feather' || p.kind === 'leaf') {
        p.vy += 0.03;
        p.vx *= 0.985;
        p.x += p.vx + Math.sin(p.life * 0.2) * 0.6;
        p.y += p.vy;
      } else if (p.kind === 'ring') {
        p.size += 3.2;
      } else if (p.kind === 'ripple') {
        p.size += 1.6;
      } else if (p.kind === 'dust') {
        p.x += p.vx;
        p.y += p.vy;
        p.size += 0.35;
      } else {
        p.vy += 0.22;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.96;
      }
    }
  }

  draw(ctx) {
    for (const p of this.items) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      if (p.kind === 'spark') {
        ctx.strokeStyle = p.hot ? PALETTE.sparkHot : PALETTE.spark;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
        ctx.stroke();
      } else if (p.kind === 'block') {
        ctx.fillStyle = PALETTE.blockFlash;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.strokeStyle = PALETTE.blockFlash;
        ctx.globalAlpha = alpha * 0.9;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'feather') {
        ctx.fillStyle = '#f2f0e8';
        ctx.globalAlpha = alpha * 0.9;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size, p.size * 0.45, p.life * 0.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'leaf') {
        ctx.fillStyle = '#7fae62';
        ctx.globalAlpha = alpha * 0.9;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size, p.size * 0.5, p.life * 0.08, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'dust') {
        ctx.fillStyle = '#cbb59a';
        ctx.globalAlpha = alpha * 0.35;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ripple') {
        ctx.strokeStyle = '#ffeec2';
        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size * 2.4, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
}
