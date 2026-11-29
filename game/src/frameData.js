/* Frame data: every move of both fighters, in one table each.
   startup = frames before the hit can land.
   active  = frames the hitbox is live.
   recovery = frames after the hitbox ends before the fighter is free.
   range   = how far ahead of the fighter the hitbox reaches.
   height  = how tall the hitbox is, measured up from the ground.
   lift    = vertical size of the hitbox bottom offset, for high or low hits.
   hitstun / blockstun = frames the defender is stuck after the hit.
   knock   = push applied to the defender on hit.
   stop    = hitstop frames, the freeze that sells the impact.
   lunge   = forward speed while the move is winding up and active.
   meter   = momentum needed to use the move, 0 for normal moves. */

export const MOVES = {
  heron: {
    light: {
      id: 'light', name: 'BEAK JAB', startup: 4, active: 3, recovery: 8,
      damage: 5, range: 78, height: 56, lift: 96, hitstun: 10,
      blockstun: 7, knock: 2.5, stop: 3, lunge: 1.2, meter: 0,
    },
    heavy: {
      id: 'heavy', name: 'PECK LUNGE', startup: 10, active: 4, recovery: 16,
      damage: 10, range: 158, height: 60, lift: 92, hitstun: 16,
      blockstun: 11, knock: 5.5, stop: 5, lunge: 7.5, meter: 0,
    },
    sweep: {
      id: 'sweep', name: 'WING SWEEP', startup: 8, active: 4, recovery: 14,
      damage: 8, range: 112, height: 74, lift: 40, hitstun: 14,
      blockstun: 10, knock: 4.5, stop: 4, lunge: 2.0, meter: 0,
    },
    special: {
      id: 'special', name: 'DIVING PECK', startup: 12, active: 6, recovery: 20,
      damage: 16, range: 178, height: 84, lift: 70, hitstun: 22,
      blockstun: 15, knock: 8, stop: 7, lunge: 11, meter: 100,
    },
  },
  tortoise: {
    light: {
      id: 'light', name: 'SHELL BASH', startup: 6, active: 3, recovery: 10,
      damage: 9, range: 80, height: 62, lift: 52, hitstun: 13,
      blockstun: 9, knock: 3.5, stop: 4, lunge: 1.0, meter: 0,
    },
    heavy: {
      id: 'heavy', name: 'GROUND STOMP', startup: 12, active: 4, recovery: 16,
      damage: 13, range: 110, height: 70, lift: 8, hitstun: 18,
      blockstun: 12, knock: 6.5, stop: 6, lunge: 1.6, meter: 0,
    },
    sweep: {
      id: 'sweep', name: 'TAIL SWEEP', startup: 9, active: 4, recovery: 15,
      damage: 9, range: 116, height: 44, lift: 12, hitstun: 15,
      blockstun: 10, knock: 5, stop: 4, lunge: 1.4, meter: 0,
    },
    special: {
      id: 'special', name: 'SHELL SPIN', startup: 10, active: 10, recovery: 22,
      damage: 18, range: 132, height: 92, lift: 10, hitstun: 24,
      blockstun: 16, knock: 9, stop: 8, lunge: 5.5, meter: 100,
    },
  },
};

export function moveTotalFrames(move) {
  return move.startup + move.active + move.recovery;
}

export function movePhase(move, frame) {
  if (frame < move.startup) return 'startup';
  if (frame < move.startup + move.active) return 'active';
  return 'recovery';
}

export function moveById(kind, id) {
  const table = MOVES[kind];
  if (!table) return null;
  return table[id] || null;
}

export function canAffordSpecial(fighter) {
  const move = MOVES[fighter.kind].special;
  return fighter.meter >= move.meter;
}
