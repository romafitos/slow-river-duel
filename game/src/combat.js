/* Hit resolution. Called once per frame for each fighter that is in
   its active frames: if the attack box meets the other fighter's
   hurtbox, the hit lands, is blocked, or whiffs. A hit pays momentum
   to the attacker, freezes both fighters for the move's hitstop, shakes
   the screen on heavy hits, and bursts sparks at the contact point.
   A blocked hit costs only chip damage and leaves the defender in
   blockstun, holding the shell up. */

import {
  MAX_HP, METER_MAX, METER_ON_HIT, METER_ON_BLOCKED,
  METER_ON_TAKING_HIT, CHIP_DAMAGE,
} from './config.js';
import { hurtBox, attackBox, boxesOverlap, resolvePush } from './hitboxes.js';
import { fighterInActiveFrames, putInHitstun, putInBlockstun, knockOut } from './fighters.js';

export function addMeter(fighter, amount) {
  fighter.meter = Math.max(0, Math.min(METER_MAX, fighter.meter + amount));
}

export function resolveCombat(game) {
  const p1 = game.p1;
  const p2 = game.p2;
  resolvePush(p1, p2);
  tryStrike(game, p1, p2);
  tryStrike(game, p2, p1);
}

function tryStrike(game, attacker, defender) {
  if (!fighterInActiveFrames(attacker)) return;
  if (attacker.moveHitDone) return;
  const hit = attackBox(attacker);
  if (!hit) return;
  const hurt = hurtBox(defender);
  if (!boxesOverlap(hit, hurt)) return;
  attacker.moveHitDone = true;
  const move = attacker.move;
  const contactX = defender.x - defender.facing * 10;
  const contactY = Math.max(hit.y + 10, defender.y - 90);
  const direction = attacker.facing;
  const defenderBlocking = defender.blocking
    && defender.state !== 'hit'
    && defender.state !== 'ko'
    && defender.facing === -direction;

  if (defenderBlocking) {
    defender.hp = Math.max(1, defender.hp - CHIP_DAMAGE);
    putInBlockstun(defender, move.blockstun, move.knock, direction);
    addMeter(attacker, METER_ON_BLOCKED);
    addMeter(defender, METER_ON_TAKING_HIT * 0.5);
    game.particles.blockBurst(contactX, contactY, game.rng);
    /* No floating BLOCK label: the block shield ring drawn on the
       defender's body (render.js) is the block indicator. */
    game.sounds.block();
    game.hitstop = Math.max(game.hitstop, 2);
  } else {
    defender.hp = Math.max(0, defender.hp - move.damage);
    putInHitstun(defender, move.hitstun, move.knock, direction);
    addMeter(attacker, METER_ON_HIT);
    addMeter(defender, METER_ON_TAKING_HIT);
    game.particles.hitBurst(contactX, contactY, move.damage, game.rng);
    game.floaters.push({ x: contactX, y: contactY - 52, text: String(move.damage), life: 40, color: '#ffe066' });
    game.sounds.hit(move.damage);
    game.hitstop = Math.max(game.hitstop, move.stop);
    if (move.damage >= 12) game.shake = Math.max(game.shake, 7);
    else game.shake = Math.max(game.shake, 3);
  }

  if (defender.hp <= 0 && defender.state !== 'ko') {
    knockOut(defender);
    game.shake = 12;
    game.hitstop = Math.max(game.hitstop, 10);
    game.particles.koBurst(defender.x, defender.y - 70, game.rng);
    game.sounds.ko();
  }
}

export function clampHp(fighter) {
  if (fighter.hp < 0) fighter.hp = 0;
  if (fighter.hp > MAX_HP) fighter.hp = MAX_HP;
}
