// Frame data for every move of every fighter, in 60 Hz frames and metres.
// startup/active/recovery decide speed and punishability; reach is the hitbox's far edge from the fighter's centre;
// lo/hi are the hitbox height band; hitstun/blockstun decide who acts first afterwards (frame advantage).
// tier lets a move that hit cancel into any move of a higher tier, which is how combos chain.

const M = (o) => Object.assign({
  startup: 6, active: 3, recovery: 10, dmg: 40, from: 0.2, reach: 1.0, lo: 1.0, hi: 1.6,
  hitstun: 14, blockstun: 9, push: 0.08, launch: 0, knockdown: false, chip: 0.12, meter: 8,
  lunge: 0, armor: false, hits: 1, cost: 0, tier: 1, pose: 'jab', shake: 0, airOk: false,
}, o);

export const MOVE_SLOTS = ['jab', 'heavy', 'kick', 'sweep', 'special', 'super'];

export const FRAME_DATA = {
  heron: {
    jab: M({ name: 'Needle Peck', startup: 5, active: 3, recovery: 9, dmg: 38, from: 0.3, reach: 1.55, lo: 1.9, hi: 2.4, hitstun: 13, blockstun: 8, pose: 'beak' }),
    heavy: M({ name: 'Spear Beak', startup: 11, active: 4, recovery: 18, dmg: 95, from: 0.3, reach: 2.35, lo: 1.8, hi: 2.45, hitstun: 22, blockstun: 13, push: 0.16, tier: 3, pose: 'beakHeavy', shake: 5, meter: 14 }),
    kick: M({ name: 'Stilt Kick', startup: 8, active: 3, recovery: 13, dmg: 62, from: 0.2, reach: 1.9, lo: 0.9, hi: 1.5, hitstun: 17, blockstun: 10, push: 0.1, tier: 2, pose: 'kickHigh' }),
    sweep: M({ name: 'Reed Sweep', startup: 9, active: 4, recovery: 18, dmg: 55, from: 0.2, reach: 1.95, lo: 0, hi: 0.5, hitstun: 20, blockstun: 9, knockdown: true, tier: 2, pose: 'sweep' }),
    special: M({ name: 'Lance Dive', startup: 12, active: 8, recovery: 22, dmg: 110, from: 0.2, reach: 1.6, lo: 1.2, hi: 2.2, hitstun: 24, blockstun: 14, push: 0.2, lunge: 0.26, knockdown: true, tier: 4, pose: 'lunge', shake: 6, meter: 0, cost: 25 }),
    super: M({ name: 'Thousand Feathers', startup: 8, active: 18, recovery: 26, dmg: 260, from: 0.1, reach: 2.1, lo: 0.6, hi: 2.5, hitstun: 40, blockstun: 18, push: 0.22, lunge: 0.12, hits: 5, knockdown: true, tier: 5, pose: 'super', shake: 10, meter: 0, cost: 100 }),
  },
  rhino: {
    jab: M({ name: 'Iron Palm', startup: 7, active: 3, recovery: 11, dmg: 52, from: 0.4, reach: 1.45, lo: 1.1, hi: 1.8, hitstun: 14, blockstun: 9, push: 0.1, pose: 'jab' }),
    heavy: M({ name: 'Boulder Fist', startup: 15, active: 4, recovery: 22, dmg: 140, from: 0.4, reach: 1.75, lo: 0.9, hi: 1.9, hitstun: 26, blockstun: 16, push: 0.24, armor: true, tier: 3, pose: 'heavy', shake: 9, meter: 16 }),
    kick: M({ name: 'Stomp', startup: 12, active: 4, recovery: 16, dmg: 80, from: 0.3, reach: 1.5, lo: 0.0, hi: 0.9, hitstun: 18, blockstun: 11, push: 0.12, tier: 2, pose: 'kickLow', shake: 4 }),
    sweep: M({ name: 'Tail Quake', startup: 13, active: 5, recovery: 20, dmg: 70, from: 0.0, reach: 1.7, lo: 0, hi: 0.45, hitstun: 20, blockstun: 10, knockdown: true, tier: 2, pose: 'sweep', shake: 4 }),
    special: M({ name: 'Horn Charge', startup: 14, active: 14, recovery: 24, dmg: 150, from: 0.3, reach: 1.6, lo: 0.8, hi: 2.0, hitstun: 28, blockstun: 16, push: 0.3, lunge: 0.22, armor: true, knockdown: true, tier: 4, pose: 'charge', shake: 10, meter: 0, cost: 25 }),
    super: M({ name: 'Landslide', startup: 12, active: 14, recovery: 30, dmg: 320, from: 0.1, reach: 2.0, lo: 0.0, hi: 2.3, hitstun: 44, blockstun: 22, push: 0.34, lunge: 0.16, armor: true, hits: 3, knockdown: true, tier: 5, pose: 'super', shake: 14, meter: 0, cost: 100 }),
  },
  fox: {
    jab: M({ name: 'Flick Paw', startup: 4, active: 2, recovery: 7, dmg: 32, from: 0.3, reach: 1.1, lo: 1.1, hi: 1.6, hitstun: 13, blockstun: 8, pose: 'jab' }),
    heavy: M({ name: 'Ember Uppercut', startup: 9, active: 4, recovery: 16, dmg: 85, from: 0.3, reach: 1.25, lo: 0.9, hi: 2.1, hitstun: 22, blockstun: 12, launch: 0.2, tier: 3, pose: 'uppercut', shake: 5, meter: 14 }),
    kick: M({ name: 'Snap Kick', startup: 6, active: 3, recovery: 10, dmg: 50, from: 0.2, reach: 1.4, lo: 0.7, hi: 1.3, hitstun: 16, blockstun: 9, tier: 2, pose: 'kickHigh' }),
    sweep: M({ name: 'Brush Sweep', startup: 7, active: 4, recovery: 14, dmg: 48, from: 0.1, reach: 1.55, lo: 0, hi: 0.45, hitstun: 20, blockstun: 8, knockdown: true, tier: 2, pose: 'sweep' }),
    special: M({ name: 'Tail Flurry', startup: 8, active: 16, recovery: 16, dmg: 105, from: 0.1, reach: 1.35, lo: 0.4, hi: 1.7, hitstun: 18, blockstun: 10, lunge: 0.1, hits: 4, tier: 4, pose: 'spin', shake: 4, meter: 0, cost: 25 }),
    super: M({ name: 'Wildfire Run', startup: 6, active: 20, recovery: 24, dmg: 240, from: 0.0, reach: 1.6, lo: 0.2, hi: 2.0, hitstun: 40, blockstun: 18, push: 0.2, lunge: 0.2, hits: 6, knockdown: true, tier: 5, pose: 'super', shake: 10, meter: 0, cost: 100 }),
  },
  macaque: {
    jab: M({ name: 'Long Slap', startup: 6, active: 3, recovery: 9, dmg: 36, from: 0.3, reach: 1.5, lo: 1.0, hi: 1.5, hitstun: 13, blockstun: 8, pose: 'jab' }),
    heavy: M({ name: 'Plum Hammer', startup: 12, active: 4, recovery: 17, dmg: 100, from: 0.3, reach: 1.8, lo: 0.6, hi: 2.2, hitstun: 22, blockstun: 13, push: 0.16, tier: 3, pose: 'heavy', shake: 6, meter: 14 }),
    kick: M({ name: 'Swing Kick', startup: 8, active: 4, recovery: 12, dmg: 56, from: 0.2, reach: 1.3, lo: 0.6, hi: 1.4, hitstun: 16, blockstun: 9, tier: 2, pose: 'kickHigh', airOk: true }),
    sweep: M({ name: 'Knuckle Drag', startup: 8, active: 4, recovery: 16, dmg: 50, from: 0.2, reach: 1.7, lo: 0, hi: 0.45, hitstun: 20, blockstun: 9, knockdown: true, tier: 2, pose: 'sweep' }),
    special: M({ name: 'Canopy Drop', startup: 16, active: 10, recovery: 18, dmg: 120, from: 0.0, reach: 1.4, lo: 0.0, hi: 2.4, hitstun: 24, blockstun: 14, push: 0.14, lunge: 0.16, launch: 0, knockdown: true, tier: 4, pose: 'dive', shake: 7, meter: 0, cost: 25 }),
    super: M({ name: 'Monsoon Swing', startup: 9, active: 18, recovery: 26, dmg: 270, from: 0.0, reach: 2.0, lo: 0.3, hi: 2.4, hitstun: 42, blockstun: 18, push: 0.24, lunge: 0.12, hits: 4, knockdown: true, tier: 5, pose: 'super', shake: 11, meter: 0, cost: 100 }),
  },
};

export function moveFor(fighterId, slot) {
  const table = FRAME_DATA[fighterId] || FRAME_DATA.heron;
  return table[slot] || table.jab;
}

export function totalFrames(move) {
  return move.startup + move.active + move.recovery;
}

// Frame advantage on block: positive means the defender recovers later, negative means the attacker can be punished.
export function blockAdvantage(move) {
  return move.blockstun - move.recovery;
}
