/* Slow River Duel: all tuning numbers in one place.
   Heron is tall, fast, long reach, light hits. Tortoise is short,
   wide, slow, heavy hits, armoured shell block. */

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 578;
export const STAGE_LEFT = 70;
export const STAGE_RIGHT = 1210;
export const GRAVITY = 0.9;
/* Fighters are drawn 1.35x their old size and the camera zooms 1.3x
   into the action band, so the pair fills the frame instead of
   floating in empty sky: total visual scale ~1.75x. BODY, move
   ranges and walk speeds are scaled by the same 1.35 so hitboxes
   still match the pictures. */
export const FIGHTER_SCALE = 1.35;
export const CAM_ZOOM = 1.3;
export const CAM_CY = 480;
export const WALK_HERON = 4.6;
export const WALK_TORTOISE = 3.5;
export const JUMP_VEL = -18;
export const MAX_HP = 100;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const METER_MAX = 100;
export const METER_ON_HIT = 11;
export const METER_ON_BLOCKED = 5;
export const METER_ON_TAKING_HIT = 4;
export const CHIP_DAMAGE = 1;

export const PALETTE = {
  skyTop: '#2b1d4e',
  skyMid: '#b34a6e',
  skyLow: '#ff9a5c',
  sun: '#ffd98a',
  sunGlow: '#ffcf7d',
  hillFar: '#6b3a63',
  hillNear: '#4a2b52',
  river: '#e8875a',
  riverLight: '#ffd9a0',
  riverDark: '#a34a52',
  grass: '#3f6b34',
  grassDark: '#2c4d26',
  reed: '#5d7a3a',
  ground: '#5a4632',
  groundTop: '#7a5c3e',
  heronBody: '#f2f0e8',
  heronWing: '#c9d4dd',
  heronNeck: '#e8e4d8',
  heronBeak: '#ff9e2c',
  heronLeg: '#e07840',
  heronAccent: '#2f6f8f',
  tortoiseShell: '#4d7a3d',
  tortoiseShellDark: '#33552a',
  tortoiseShellLight: '#7fae62',
  tortoiseRim: '#d8f0a8',
  tortoiseSkin: '#d9a066',
  tortoiseBelly: '#e8c88f',
  spark: '#ffe066',
  sparkHot: '#ff7b2c',
  blockFlash: '#8fd8ff',
  hudBack: '#14101f',
  hudP1: '#37b6c9',
  hudP2: '#ff8a3d',
  meterFull: '#ffd23d',
  textLight: '#fff6e8',
  textDark: '#241a2e',
};

export const KEYS_P1 = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  light: 'KeyF',
  heavy: 'KeyG',
  special: 'KeyH',
  sweep: 'KeyV',
};

export const KEYS_P2 = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  light: 'Comma',
  heavy: 'Period',
  special: 'Slash',
  sweep: 'KeyM',
};

export const FIGHTER_NAMES = {
  heron: 'HERON',
  tortoise: 'TORTOISE',
};

export const FIGHTER_TAGLINES = {
  heron: 'Long reach. Fast feet. Light beak.',
  tortoise: 'Heavy shell. Hard hits. Stands its ground.',
};
