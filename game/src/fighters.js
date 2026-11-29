/* Fighter state machine, part two: the per-frame update.
   Input is the raw frame input for this fighter: left, right, jump,
   block, light, heavy, special, each true while held, plus pressed
   edges for the attack buttons. */

import {
  GROUND_Y, STAGE_LEFT, STAGE_RIGHT, GRAVITY, WALK_HERON,
  WALK_TORTOISE, JUMP_VEL, MAX_HP,
} from './config.js';
import { moveById, moveTotalFrames, movePhase } from './frameData.js';

/* Body sizes track the drawn sprites (old size x FIGHTER_SCALE), so
   hurtboxes, pushboxes and attack reach match the pictures. */
export const BODY = {
  heron: { width: 84, height: 277, walk: WALK_HERON, weight: 1.0 },
  tortoise: { width: 203, height: 146, walk: WALK_TORTOISE, weight: 1.7 },
};

export function createFighter(kind, x, facing) {
  return {
    kind, x, y: GROUND_Y, vx: 0, vy: 0, facing,
    hp: MAX_HP, meter: 0, wins: 0,
    state: 'idle', stateFrame: 0,
    move: null, moveFrame: 0, moveHitDone: false,
    onGround: true, blocking: false, blockFlash: 0,
    hitFlash: 0, walkPhase: 0,
    koPose: 0, winPose: 0, lastMoveName: '',
    hitStunFrames: 0, blockStunFrames: 0,
    prevX: x, _wasAir: true,
  };
}

export function resetFighterForRound(fighter, x, facing) {
  fighter.x = x;
  fighter.y = GROUND_Y;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.hp = MAX_HP;
  fighter.meter = 0;
  fighter.state = 'idle';
  fighter.stateFrame = 0;
  fighter.move = null;
  fighter.moveFrame = 0;
  fighter.moveHitDone = false;
  fighter.onGround = true;
  fighter.blocking = false;
  fighter.blockFlash = 0;
  fighter.hitFlash = 0;
  fighter.koPose = 0;
  fighter.winPose = 0;
  fighter.lastMoveName = '';
  fighter.hitStunFrames = 0;
  fighter.blockStunFrames = 0;
  fighter.prevX = x;
  fighter._wasAir = true;
}

export function faceOpponent(fighter, foe) {
  if (fighter.state === 'attack' || fighter.state === 'hit' || fighter.state === 'ko') return;
  fighter.facing = foe.x >= fighter.x ? 1 : -1;
}

export function startMove(fighter, moveId) {
  const move = moveById(fighter.kind, moveId);
  if (!move) return false;
  if (moveId === 'special' && fighter.meter < move.meter) return false;
  if (moveId === 'special') fighter.meter = 0;
  fighter.move = move;
  fighter.moveFrame = 0;
  fighter.moveHitDone = false;
  fighter.state = 'attack';
  fighter.stateFrame = 0;
  fighter.lastMoveName = move.name;
  return true;
}

export function putInHitstun(fighter, frames, knock, direction) {
  fighter.state = 'hit';
  fighter.stateFrame = 0;
  fighter.move = null;
  fighter.hitFlash = frames;
  fighter.vx = knock * direction;
  fighter.hitStunFrames = frames;
}

export function putInBlockstun(fighter, frames, knock, direction) {
  fighter.state = 'blockstun';
  fighter.stateFrame = 0;
  fighter.move = null;
  fighter.blockFlash = frames;
  fighter.vx = knock * direction * 0.5;
  fighter.blockStunFrames = frames;
}

export function knockOut(fighter) {
  fighter.state = 'ko';
  fighter.stateFrame = 0;
  fighter.move = null;
  fighter.hp = 0;
  fighter.vx = 0;
  fighter.vy = 0;
}

export function celebrate(fighter) {
  fighter.state = 'win';
  fighter.stateFrame = 0;
  fighter.move = null;
  fighter.vx = 0;
}

export function updateFighter(fighter, input, foe) {
  fighter.stateFrame += 1;
  if (fighter.hitFlash > 0) fighter.hitFlash -= 1;
  if (fighter.blockFlash > 0) fighter.blockFlash -= 1;

  if (fighter.state === 'ko' || fighter.state === 'win') {
    fighter.vx *= 0.8;
    fighter.x += fighter.vx;
    clampToStage(fighter);
    return;
  }

  if (fighter.state === 'hit') {
    fighter.x += fighter.vx;
    fighter.vx *= 0.86;
    clampToStage(fighter);
    if (fighter.stateFrame >= fighter.hitStunFrames) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
      fighter.vx = 0;
    }
    applyGravity(fighter);
    return;
  }

  if (fighter.state === 'blockstun') {
    fighter.x += fighter.vx;
    fighter.vx *= 0.86;
    clampToStage(fighter);
    if (fighter.stateFrame >= fighter.blockStunFrames) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
      fighter.vx = 0;
    }
    applyGravity(fighter);
    return;
  }

  if (fighter.state === 'attack' && fighter.move) {
    fighter.moveFrame += 1;
    const phase = movePhase(fighter.move, fighter.moveFrame);
    if (phase !== 'recovery') {
      fighter.x += fighter.facing * fighter.move.lunge * 0.55;
    }
    if (fighter.moveFrame >= moveTotalFrames(fighter.move)) {
      fighter.move = null;
      fighter.state = 'idle';
      fighter.stateFrame = 0;
    }
    clampToStage(fighter);
    applyGravity(fighter);
    return;
  }

  const body = BODY[fighter.kind];
  const wantBack = input.block && fighter.onGround;
  fighter.blocking = wantBack;
  if (wantBack) {
    fighter.state = 'block';
    fighter.vx = 0;
  } else if (!fighter.onGround) {
    fighter.state = 'jump';
  } else if (input.left || input.right) {
    fighter.state = 'walk';
    fighter.walkPhase += 1;
    const dir = input.left ? -1 : 1;
    fighter.x += dir * body.walk;
  } else {
    fighter.state = 'idle';
    fighter.vx = 0;
  }

  if (input.jumpPressed && fighter.onGround && !wantBack) {
    fighter.vy = JUMP_VEL;
    fighter.onGround = false;
    fighter.state = 'jump';
  }

  if (fighter.onGround && !wantBack) {
    if (input.specialPressed) startMove(fighter, 'special');
    else if (input.heavyPressed) startMove(fighter, 'heavy');
    else if (input.lightPressed) startMove(fighter, 'light');
    else if (input.sweepPressed) startMove(fighter, 'sweep');
  }

  clampToStage(fighter);
  applyGravity(fighter);
}

function applyGravity(fighter) {
  if (!fighter.onGround) {
    fighter.vy += GRAVITY;
    fighter.y += fighter.vy;
    if (fighter.y >= GROUND_Y) {
      fighter.y = GROUND_Y;
      fighter.vy = 0;
      fighter.onGround = true;
      if (fighter.state === 'jump') {
        fighter.state = 'idle';
        fighter.stateFrame = 0;
      }
    }
  }
}

function clampToStage(fighter) {
  const half = BODY[fighter.kind].width * 0.5;
  if (fighter.x < STAGE_LEFT + half) fighter.x = STAGE_LEFT + half;
  if (fighter.x > STAGE_RIGHT - half) fighter.x = STAGE_RIGHT - half;
}

export function fighterIsAttacking(fighter) {
  return fighter.state === 'attack' && fighter.move !== null;
}

export function fighterInActiveFrames(fighter) {
  if (!fighterIsAttacking(fighter)) return false;
  return movePhase(fighter.move, fighter.moveFrame) === 'active';
}
