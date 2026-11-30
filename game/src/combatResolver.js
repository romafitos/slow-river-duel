// The fighting rules: how one fighter moves and attacks each frame, and what happens when a hitbox meets a hurtbox
// (hit, block with chip damage, armour, combo scaling, knockback, knockdown, KO). Pure simulation, no drawing.

import { moveFor } from './frameData.js';
import { hurtbox, hitbox, overlaps, contactPoint, separateBodies } from './hitDetection.js';

export const STAGE_HALF_WIDTH = 6.8;
const MAX_GAP = 8.6;
const SUPER_COST = 100;

export function createFighter(def, side) {
  return {
    def, side, x: side === 0 ? -1.9 : 1.9, y: 0, vx: 0, vy: 0, facing: side === 0 ? 1 : -1,
    hp: def.maxHp, meter: 0, state: 'idle', stateFrame: 0, attack: null, stun: 0,
    comboTaken: 0, comboDamage: 0, dashLeft: 0, flash: 0, armorFlash: 0, lastMoveName: '',
    stats: { hits: 0, maxCombo: 0, supers: 0, damage: 0, blocks: 0 },
  };
}

export function resetFighterForRound(f) {
  f.x = f.side === 0 ? -1.9 : 1.9; f.y = 0; f.vx = 0; f.vy = 0; f.facing = f.side === 0 ? 1 : -1;
  f.hp = f.def.maxHp; f.state = 'idle'; f.stateFrame = 0; f.attack = null; f.stun = 0;
  f.comboTaken = 0; f.comboDamage = 0; f.dashLeft = 0; f.flash = 0;
}

function setState(f, s) {
  if (f.state !== s) { f.state = s; f.stateFrame = 0; }
}

const grounded = (f) => f.y <= 0.0001;
const canAct = (f) => ['idle', 'walk', 'block', 'dash'].includes(f.state) || (f.state === 'jump');

function tryStartAttack(f, cmd, buffer, events) {
  if (!cmd.press) return false;
  let slot = cmd.press;
  const inAir = !grounded(f);
  if (inAir && !(slot === 'jab' || slot === 'kick')) return false;
  const move = moveFor(f.def.id, slot);
  const cost = move.cost;
  if (cost > 0 && f.meter < cost) return false;
  const free = canAct(f) && f.state !== 'jump' || (inAir && f.state === 'jump' && !f.attack);
  const cancel = f.attack && f.attack.connected && f.attack.frame >= f.attack.move.startup &&
    (move.tier > f.attack.move.tier || (move.tier === 1 && f.attack.move.tier === 1 && !f.attack.chained));
  if (!free && !cancel) return false;
  f.meter -= cost;
  if (slot === 'super') { f.stats.supers++; events.push({ type: 'super', side: f.side, name: move.name }); }
  f.attack = { move, slot, frame: 0, landed: 0, nextHit: move.startup, connected: false, air: inAir, chained: !!cancel && move.tier === 1 };
  f.lastMoveName = move.name;
  if (!inAir) setState(f, 'attack');
  buffer.consume();
  return true;
}

// Advance one fighter by one frame from its command.
export function stepFighter(f, cmd, opp, buffer, events) {
  f.stateFrame++;
  if (f.flash > 0) f.flash--;
  if (f.armorFlash > 0) f.armorFlash--;
  if (f.state === 'ko' || f.state === 'win') {
    physics(f, opp);
    return;
  }
  if (f.state === 'hitstun' || f.state === 'blockstun') {
    f.stun--;
    f.vx *= 0.86;
    if (f.stun <= 0 && grounded(f)) { setState(f, 'idle'); f.comboTaken = 0; f.comboDamage = 0; }
  } else if (f.state === 'knockdown') {
    f.vx *= 0.88;
    if (grounded(f) && f.stateFrame > 46) { setState(f, 'getup'); }
  } else if (f.state === 'getup') {
    f.comboTaken = 0; f.comboDamage = 0;
    if (f.stateFrame > 14) setState(f, 'idle');
  } else {
    if (grounded(f) && !f.attack) f.facing = opp.x >= f.x ? 1 : -1;
    const started = tryStartAttack(f, cmd, buffer, events);
    if (f.attack) {
      advanceAttack(f);
    } else if (!started) {
      moveFreely(f, cmd);
    }
  }
  physics(f, opp);
}

function advanceAttack(f) {
  const a = f.attack;
  const m = a.move;
  a.frame++;
  if (m.lunge && a.frame >= m.startup - 2 && a.frame < m.startup + m.active) f.vx = f.facing * m.lunge;
  else if (!a.air) f.vx *= 0.7;
  if (a.frame >= m.startup + m.active + m.recovery || (a.air && grounded(f) && a.frame > 3)) {
    f.attack = null;
    setState(f, grounded(f) ? 'idle' : 'jump');
  }
}

function moveFreely(f, cmd) {
  if (!grounded(f)) return;
  if (f.state === 'dash') {
    f.dashLeft--;
    if (f.dashLeft <= 0) setState(f, 'idle');
    return;
  }
  if (cmd.dash) {
    setState(f, 'dash'); f.dashLeft = 12; f.vx = cmd.dash * f.def.dash; return;
  }
  if (cmd.up) {
    setState(f, 'jump');
    f.vy = f.def.jumpV;
    f.vx = (cmd.right ? 1 : cmd.left ? -1 : 0) * f.def.walk * 1.5;
    return;
  }
  if (cmd.block) { setState(f, 'block'); f.vx = 0; return; }
  const dir = (cmd.right ? 1 : 0) - (cmd.left ? 1 : 0);
  if (dir) {
    setState(f, 'walk');
    const backing = dir !== f.facing;
    f.vx = dir * f.def.walk * (backing ? 0.75 : 1);
  } else {
    setState(f, 'idle');
    f.vx = 0;
  }
}

function physics(f, opp) {
  f.x += f.vx;
  if (!grounded(f) || f.vy > 0) {
    f.y += f.vy;
    f.vy -= f.def.gravity;
    if (f.y <= 0) {
      f.y = 0; f.vy = 0;
      if (f.state === 'jump') setState(f, 'idle');
    }
  } else if (f.state === 'dash') f.vx *= 0.9;
  f.x = Math.max(-STAGE_HALF_WIDTH, Math.min(STAGE_HALF_WIDTH, f.x));
  if (Math.abs(f.x - opp.x) > MAX_GAP) f.x = opp.x + Math.sign(f.x - opp.x) * MAX_GAP;
}

// Is the defender guarding this attack? Blocking needs to be grounded, facing the attacker and holding block.
function isGuarding(def, atk, defCmd) {
  if (!grounded(def)) return false;
  if (def.state === 'blockstun') return true;
  const facingAttacker = (atk.x - def.x) * def.facing > 0;
  if (!facingAttacker) return false;
  if (def.state === 'block') return true;
  return defCmd.block && ['idle', 'walk'].includes(def.state);
}

// Resolve atk's active hitbox against def. Returns a hitstop length (0 when nothing connected).
export function resolveAttack(atk, def, defCmd, events) {
  const a = atk.attack;
  if (!a) return 0;
  const m = a.move;
  if (a.landed >= m.hits || a.frame < a.nextHit) return 0;
  if (def.state === 'knockdown' || def.state === 'getup' || def.state === 'ko') return 0;
  const hb = hitbox(atk);
  if (!hb) return 0;
  const hurt = hurtbox(def);
  if (!overlaps(hb, hurt)) return 0;
  const p = contactPoint(hb, hurt);
  // Sparks burst on the defender's front surface (the side the blow comes from), not in the middle of the body.
  p.x = atk.facing > 0 ? Math.max(hb.x0, hurt.x0) + 0.12 : Math.min(hb.x1, hurt.x1) - 0.12;
  const perHit = m.dmg / m.hits;
  a.landed++;
  a.nextHit = a.frame + Math.max(2, Math.floor(m.active / m.hits));
  a.connected = true;
  const last = a.landed >= m.hits;
  if (isGuarding(def, atk, defCmd)) {
    const chip = Math.round(perHit * m.chip);
    def.hp = Math.max(1, def.hp - chip);
    def.attack = null;
    def.state = 'blockstun'; def.stateFrame = 0; def.stun = m.blockstun;
    def.vx = atk.facing * m.push * 0.8 / def.def.weight;
    def.meter = Math.min(SUPER_COST, def.meter + 4);
    atk.meter = Math.min(SUPER_COST, atk.meter + 3);
    def.stats.blocks++;
    events.push({ type: 'block', side: atk.side, x: p.x, y: p.y, dmg: chip, move: m.name });
    return 5;
  }
  const scale = Math.max(0.35, 1 - 0.12 * def.comboTaken);
  const dmg = Math.max(1, Math.round(perHit * scale));
  def.hp = Math.max(0, def.hp - dmg);
  def.flash = 5;
  atk.meter = Math.min(SUPER_COST, atk.meter + m.meter / m.hits);
  def.meter = Math.min(SUPER_COST, def.meter + 5);
  atk.stats.hits++;
  atk.stats.damage += dmg;
  const armored = def.attack && def.attack.move.armor && def.attack.frame < def.attack.move.startup + def.attack.move.active && m.tier < 5;
  def.comboTaken++;
  def.comboDamage += dmg;
  atk.stats.maxCombo = Math.max(atk.stats.maxCombo, def.comboTaken);
  events.push({ type: 'hit', side: atk.side, x: p.x, y: p.y, dmg, move: m.name, combo: def.comboTaken, heavy: m.dmg >= 85, armored, slot: a.slot, shake: m.shake });
  if (def.hp <= 0) {
    def.attack = null;
    def.state = 'ko'; def.stateFrame = 0;
    def.vx = atk.facing * 0.14; def.vy = 0.2; def.y = Math.max(def.y, 0.01);
    events.push({ type: 'ko', side: atk.side, x: p.x, y: p.y });
    return 22;
  }
  if (armored) { def.armorFlash = 10; return 6; }
  def.attack = null;
  def.vx = atk.facing * m.push / def.def.weight;
  if (last && m.knockdown) {
    def.state = 'knockdown'; def.stateFrame = 0; def.vy = 0.14; def.y = Math.max(def.y, 0.01);
  } else {
    def.state = 'hitstun'; def.stateFrame = 0; def.stun = m.hitstun;
    if (m.launch || !grounded(def)) { def.vy = Math.max(def.vy, m.launch || 0.08); def.y = Math.max(def.y, 0.01); }
  }
  return Math.round(4 + Math.min(10, perHit / 12));
}

export function pushApart(a, b) {
  separateBodies(a, b);
  a.x = Math.max(-STAGE_HALF_WIDTH, Math.min(STAGE_HALF_WIDTH, a.x));
  b.x = Math.max(-STAGE_HALF_WIDTH, Math.min(STAGE_HALF_WIDTH, b.x));
}
