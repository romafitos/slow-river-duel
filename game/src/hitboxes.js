/* Boxes: hurtbox (the body that can be hit), pushbox (the body that
   cannot overlap the other fighter) and attack box (live only on the
   active frames of a move). All boxes are plain rectangles, measured
   from the fighter's feet so the two very different bodies share the
   same maths. */

import { GROUND_Y } from './config.js';
import { BODY } from './fighters.js';

export function hurtBox(fighter) {
  const body = BODY[fighter.kind];
  const height = fighter.state === 'ko' ? body.height * 0.45 : body.height;
  const width = fighter.state === 'block' ? body.width * 0.9 : body.width;
  return {
    x: fighter.x - width * 0.5,
    y: fighter.y - height,
    w: width,
    h: height,
  };
}

export function pushBox(fighter) {
  const body = BODY[fighter.kind];
  const width = body.width * 0.72;
  return {
    x: fighter.x - width * 0.5,
    y: fighter.y - body.height * 0.9,
    w: width,
    h: body.height * 0.9,
  };
}

export function attackBox(fighter) {
  if (!fighter.move) return null;
  const move = fighter.move;
  const front = fighter.x + fighter.facing * (BODY[fighter.kind].width * 0.5);
  const reach = move.range;
  const top = fighter.y - move.lift - move.height;
  const left = fighter.facing === 1 ? front : front - reach;
  return {
    x: left,
    y: top,
    w: reach,
    h: move.height,
  };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function resolvePush(fighterA, fighterB) {
  const a = pushBox(fighterA);
  const b = pushBox(fighterB);
  if (!boxesOverlap(a, b)) return;
  const overlap = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  if (overlap <= 0) return;
  const half = overlap * 0.5 + 0.5;
  const aLeft = fighterA.x < fighterB.x;
  fighterA.x += aLeft ? -half : half;
  fighterB.x += aLeft ? half : -half;
}

export function gapBetween(fighterA, fighterB) {
  return Math.abs(fighterA.x - fighterB.x)
    - (BODY[fighterA.kind].width + BODY[fighterB.kind].width) * 0.5;
}
