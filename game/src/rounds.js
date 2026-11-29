/* Rounds: best of three, sixty seconds on the clock. Owns the timer,
   the round pips, the intro banners, the K.O. and time-up endings,
   and the pause between rounds. A round ends the moment a fighter's
   health reaches zero, or the clock reaches zero and the healthier
   fighter takes it. First to two round wins takes the match. */

import { ROUND_SECONDS, ROUNDS_TO_WIN, MAX_HP } from './config.js';
import { resetFighterForRound, celebrate } from './fighters.js';

export const ROUND_FRAMES = ROUND_SECONDS * 60;
export const INTRO_FRAMES = 110;
export const ROUND_END_FRAMES = 150;
export const MATCH_END_FRAMES = 400;

export function createRoundState() {
  return {
    round: 1,
    phase: 'intro',
    phaseFrame: 0,
    timerFrames: ROUND_FRAMES,
    banner: '',
    bannerSub: '',
    winner: null,
    matchWinner: null,
    reason: '',
  };
}

export function startRound(game) {
  const rounds = game.rounds;
  rounds.phase = 'intro';
  rounds.phaseFrame = 0;
  rounds.timerFrames = ROUND_FRAMES;
  rounds.banner = 'ROUND ' + rounds.round;
  rounds.bannerSub = 'Ready?';
  rounds.winner = null;
  rounds.reason = '';
  const leftX = 460;
  const rightX = 820;
  resetFighterForRound(game.p1, leftX, 1);
  resetFighterForRound(game.p2, rightX, -1);
  game.hitstop = 0;
  game.shake = 0;
  game.floaters.length = 0;
}

export function updateRounds(game) {
  const rounds = game.rounds;
  rounds.phaseFrame += 1;

  if (rounds.phase === 'intro') {
    if (rounds.phaseFrame === 55) {
      rounds.banner = 'FIGHT!';
      rounds.bannerSub = '';
    }
    if (rounds.phaseFrame >= INTRO_FRAMES) {
      rounds.phase = 'fight';
      rounds.phaseFrame = 0;
      rounds.banner = '';
    }
    return;
  }

  if (rounds.phase === 'fight') {
    if (rounds.timerFrames > 0) rounds.timerFrames -= 1;
    const p1down = game.p1.hp <= 0;
    const p2down = game.p2.hp <= 0;
    if (p1down || p2down) {
      const winner = p1down && p2down ? null : (p1down ? game.p2 : game.p1);
      endRound(game, winner, 'K.O.');
      return;
    }
    if (rounds.timerFrames <= 0) {
      let winner = null;
      if (game.p1.hp > game.p2.hp) winner = game.p1;
      else if (game.p2.hp > game.p1.hp) winner = game.p2;
      endRound(game, winner, 'TIME UP');
    }
    return;
  }

  if (rounds.phase === 'roundEnd') {
    if (rounds.phaseFrame >= ROUND_END_FRAMES) {
      if (game.p1.wins >= ROUNDS_TO_WIN || game.p2.wins >= ROUNDS_TO_WIN) {
        rounds.phase = 'matchEnd';
        rounds.phaseFrame = 0;
        rounds.matchWinner = game.p1.wins >= ROUNDS_TO_WIN ? game.p1 : game.p2;
        rounds.banner = '';
        rounds.bannerSub = '';
        celebrate(rounds.matchWinner);
      } else {
        rounds.round += 1;
        startRound(game);
      }
    }
    return;
  }
}

function endRound(game, winner, reason) {
  const rounds = game.rounds;
  rounds.phase = 'roundEnd';
  rounds.phaseFrame = 0;
  rounds.winner = winner;
  rounds.reason = reason;
  if (winner) {
    winner.wins += 1;
    rounds.banner = reason;
    rounds.bannerSub = winner.kind === 'heron' ? 'Heron takes the round' : 'Tortoise takes the round';
  } else {
    rounds.banner = reason;
    rounds.bannerSub = 'A draw — no one takes the round';
  }
}

export function secondsLeft(rounds) {
  return Math.ceil(rounds.timerFrames / 60);
}

export function matchIsOver(game) {
  return game.rounds.phase === 'matchEnd';
}
