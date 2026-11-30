// Axis-aligned boxes in the side plane (x across the stage, y up) for hurtboxes and hitboxes, and their overlap test.

export function hurtbox(f) {
  const h = f.def.hurt;
  let height = h.h;
  let width = h.w;
  if (f.state === 'knockdown') { height = 0.5; width = h.w * 1.8; }
  else if (f.attack && f.attack.move.pose === 'sweep') height = h.h * 0.62;
  else if (f.state === 'jump') height = h.h * 0.8;
  return { x0: f.x - width / 2, x1: f.x + width / 2, y0: f.y, y1: f.y + height };
}

// The live hitbox of a fighter's attack, or null outside its active frames.
export function hitbox(f) {
  const a = f.attack;
  if (!a) return null;
  const m = a.move;
  if (a.frame < m.startup || a.frame >= m.startup + m.active) return null;
  const near = f.x + f.facing * m.from;
  const far = f.x + f.facing * m.reach;
  return { x0: Math.min(near, far), x1: Math.max(near, far), y0: f.y + m.lo, y1: f.y + m.hi };
}

export function overlaps(a, b) {
  return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
}

// Where a hit lands, for the spark: the centre of the overlap of the two boxes.
export function contactPoint(hit, hurt) {
  const x0 = Math.max(hit.x0, hurt.x0), x1 = Math.min(hit.x1, hurt.x1);
  const y0 = Math.max(hit.y0, hurt.y0), y1 = Math.min(hit.y1, hurt.y1);
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}

// Push two grounded bodies apart so they never stand inside each other (a jumper may pass over).
export function separateBodies(a, b) {
  const wa = a.def.hurt.w * 0.45, wb = b.def.hurt.w * 0.45;
  const gap = Math.abs(a.x - b.x);
  const min = wa + wb;
  if (gap >= min) return;
  if (a.y > 1.0 || b.y > 1.0) return;
  const push = (min - gap) / 2;
  const dir = a.x < b.x || (a.x === b.x && a.side === 0) ? -1 : 1;
  a.x += dir * push;
  b.x -= dir * push;
}
