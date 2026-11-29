/* CPU opponent. The brain runs once a frame and returns exactly one
   frame of raw input, the same shape a keyboard produces, so the CPU
   plays by the same rules as a human: it cannot teleport, it cannot
   read the future, and every reaction it makes is delayed by a fixed
   number of frames, the way a person needs time to see and answer.
   Difficulty is one number: the reaction delay in frames. */

import { gapBetween } from './hitboxes.js';
import { BODY } from './fighters.js';

export function makeBrain(options) {
  const delay = options && options.reactionFrames ? options.reactionFrames : 12;
  const aggression = options && options.aggression !== undefined ? options.aggression : 0.55;
  const memory = [];
  let mood = 'approach';
  let moodTimer = 0;
  let attackCooldown = 0;

  return function think(me, foe, rng) {
    const snap = {
      myX: me.x, foeX: foe.x, foeState: foe.state,
      foeMove: foe.move ? foe.move.id : null,
      foeFacing: foe.facing, myHp: me.hp, foeHp: foe.hp,
      myMeter: me.meter, gap: gapBetween(me, foe),
    };
    memory.push(snap);
    if (memory.length > delay + 2) memory.shift();
    const seen = memory[0] || snap;

    const input = {
      left: false, right: false, jump: false, block: false,
      light: false, heavy: false, special: false, sweep: false,
      lightPressed: false, heavyPressed: false,
      specialPressed: false, sweepPressed: false, jumpPressed: false,
    };

    if (attackCooldown > 0) attackCooldown -= 1;
    moodTimer -= 1;
    if (moodTimer <= 0) {
      moodTimer = 45 + Math.floor(rng() * 60);
      const roll = rng();
      if (seen.gap > 260) mood = 'approach';
      else if (roll < 0.62) mood = 'pressure';
      else if (roll < 0.8) mood = 'bait';
      else mood = 'retreat';
    }

    const foeAttacking = seen.foeState === 'attack';
    const inRange = seen.gap < 130;
    const toward = seen.foeX > seen.myX ? 'right' : 'left';
    const away = toward === 'right' ? 'left' : 'right';

    if (foeAttacking && inRange && rng() < 0.45) {
      input.block = true;
      return input;
    }

    if (mood === 'retreat') {
      input[away] = true;
      if (rng() < 0.08) input.jumpPressed = true;
      return input;
    }

    if (mood === 'bait') {
      if (seen.gap > 150) input[toward] = true;
      else input[away] = true;
      return input;
    }

    if (seen.gap > 200) {
      input[toward] = true;
      if (rng() < 0.05) input.jumpPressed = true;
      return input;
    }

    if (inRange && attackCooldown <= 0 && me.state !== 'attack') {
      attackCooldown = 26 + Math.floor(rng() * 26);
      const roll = rng();
      if (me.meter >= 100 && roll < 0.3) {
        input.specialPressed = true;
        input.special = true;
      } else if (roll < aggression) {
        input.heavyPressed = true;
        input.heavy = true;
      } else if (roll < 0.85) {
        input.lightPressed = true;
        input.light = true;
      } else {
        input.sweepPressed = true;
        input.sweep = true;
      }
      return input;
    }

    if (seen.gap > 130) input[toward] = true;
    return input;
  };
}
