/* Scripted shots. Each shot is a real match played by scripted inputs
   for a fixed number of frames from a fixed seed: the game simulates
   honestly, the screenshot is the frame it lands on. Picking a frame
   or a seed is allowed; editing the picture afterwards is not. The
   four shots are: the cover clash, the fighter select, the tortoise
   super, and the knockout that ends the match. */

import { ROUND_FRAMES } from './rounds.js';
import { blankInput } from './input.js';

function walkToward(input) {
  input.right = true;
  return input;
}

function holdBlock(input) {
  input.block = true;
  return input;
}

export const SHOT_DEFS = {
  clash: {
    frames: 22,
    setup(game) {
      game.screen = 'fight';
      game.rounds.round = 1;
      game.rounds.phase = 'fight';
      game.rounds.phaseFrame = 0;
      game.rounds.timerFrames = 42 * 60;
      game.rounds.banner = '';
      game.rounds.bannerSub = '';
      /* Aim fix (r1 iter2): p1 starts 115 units further back than
         the old 440, so on the first active frame the lunge has
         carried the beak tip to just LEFT of the starburst instead
         of 95 units past it: beak tip -> starburst -> shell edge
         reads as one strike line. Verified by headless sweep:
         startX 325 gives tip (699,309), contact (725,394) on the
         1280x720 frame; the blocked hit still lands on the first
         active frame (moveFrame 10, hitstop freezes it there). */
      game.p1.x = 325;
      game.p1.y = 578;
      game.p1.facing = 1;
      game.p1.hp = 100;
      game.p1.meter = 60;
      game.p2.x = 760;
      game.p2.y = 578;
      game.p2.facing = -1;
      game.p2.hp = 78;
      game.p2.meter = 100;
    },
    script(frame) {
      const p1 = blankInput();
      const p2 = blankInput();
      if (frame < 10) walkToward(p1);
      if (frame === 10) {
        p1.heavy = true;
        p1.heavyPressed = true;
      }
      if (frame >= 5) holdBlock(p2);
      return { p1, p2 };
    },
  },

  select: {
    frames: 30,
    setup(game) {
      game.screen = 'select';
      /* Two players is the headline of this game: the select shot
         shows the 2 PLAYERS setup, VS CPU only as the small print. */
      game.mode = '2p';
      game.p1Pick = 'heron';
      game.p2Pick = 'tortoise';
    },
    script() {
      return { p1: blankInput(), p2: blankInput() };
    },
  },

  momentum: {
    frames: 18,
    setup(game) {
      game.screen = 'fight';
      game.rounds.round = 2;
      game.rounds.phase = 'fight';
      game.rounds.phaseFrame = 0;
      game.rounds.timerFrames = 31 * 60;
      game.rounds.banner = '';
      game.rounds.bannerSub = '';
      game.p1.x = 780;
      game.p1.y = 578;
      game.p1.facing = -1;
      game.p1.hp = 52;
      game.p1.meter = 100;
      game.p2.x = 620;
      game.p2.y = 578;
      game.p2.facing = 1;
      game.p2.hp = 88;
      game.p2.meter = 100;
    },
    script(frame) {
      const p1 = blankInput();
      const p2 = blankInput();
      if (frame === 3) {
        p2.special = true;
        p2.specialPressed = true;
      }
      return { p1, p2 };
    },
  },

  ko: {
    frames: 190,
    setup(game) {
      game.screen = 'fight';
      game.rounds.round = 3;
      game.rounds.phase = 'fight';
      game.rounds.phaseFrame = 0;
      game.rounds.timerFrames = 50 * 60;
      game.rounds.banner = '';
      game.rounds.bannerSub = '';
      game.p1.wins = 1;
      game.p2.wins = 0;
      game.p1.x = 560;
      game.p1.y = 578;
      game.p1.facing = 1;
      game.p1.hp = 100;
      game.p1.meter = 100;
      game.p2.x = 700;
      game.p2.y = 578;
      game.p2.facing = -1;
      game.p2.hp = 6;
      game.p2.meter = 20;
    },
    script(frame) {
      const p1 = blankInput();
      const p2 = blankInput();
      if (frame < 9) walkToward(p1);
      if (frame === 9) {
        p1.heavy = true;
        p1.heavyPressed = true;
      }
      return { p1, p2 };
    },
  },
};

export const SHOT_NAMES = ['clash', 'select', 'momentum', 'ko'];

export function shotFileName(name, index) {
  return index + '-' + name + '.jpg';
}

export function describeShot(name) {
  const def = SHOT_DEFS[name];
  if (!def) return null;
  return { name, frames: def.frames };
}
