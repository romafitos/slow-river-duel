/* Boot and game loop. The game runs on a fixed step of one sixtieth
   of a second, whatever the display refreshes at, so a recorded
   sequence of inputs always replays the same match. Screens flow
   title to select to fight to match end, and back to fight on
   rematch. With ?shot=<name>&seed=<n> in the address, the game
   instead plays one scripted scene from the shots file and freezes
   on its final frame, which is how the screenshots are taken. */

import { VIEW_W, VIEW_H, GROUND_Y } from './config.js';
import { makeRng } from './random.js';
import { createFighter, updateFighter, faceOpponent } from './fighters.js';
import { resolveCombat } from './combat.js';
import { makeBrain } from './aiOpponent.js';
import { KeyboardInput, blankInput } from './input.js';
import { createRoundState, startRound, updateRounds } from './rounds.js';
import { ParticleSystem } from './particles.js';
import { SoundSynth } from './soundSynth.js';
import { drawGame } from './render.js';
import { SHOT_DEFS } from './shots.js';

export const STEP_MS = 1000 / 60;

export function createGame(seed) {
  const rng = makeRng(seed || 20261129);
  const game = {
    frame: 0,
    seed: seed || 20261129,
    rng,
    screen: 'title',
    mode: 'cpu',
    p1: createFighter('heron', 460, 1),
    p2: createFighter('tortoise', 820, -1),
    particles: new ParticleSystem(),
    floaters: [],
    rounds: createRoundState(),
    hitstop: 0,
    shake: 0,
    sounds: new SoundSynth(),
    ai: makeBrain({ reactionFrames: 12, aggression: 0.55 }),
    aiRng: makeRng((seed || 20261129) + 77),
    p1Pick: null,
    p2Pick: null,
    frozen: false,
    shotName: null,
  };
  return game;
}

export function startFight(game) {
  const p1Kind = game.p1Pick || 'heron';
  let p2Kind;
  if (game.mode === 'cpu') {
    p2Kind = p1Kind === 'heron' ? 'tortoise' : 'heron';
  } else {
    p2Kind = game.p2Pick || (p1Kind === 'heron' ? 'tortoise' : 'heron');
  }
  game.p1 = createFighter(p1Kind, 460, 1);
  game.p2 = createFighter(p2Kind, 820, -1);
  game.rounds = createRoundState();
  game.particles.clear();
  game.floaters.length = 0;
  game.hitstop = 0;
  game.shake = 0;
  game.screen = 'fight';
  startRound(game);
  game.sounds.roundStart();
}

export function rematch(game) {
  game.p1.wins = 0;
  game.p2.wins = 0;
  game.rounds = createRoundState();
  game.particles.clear();
  game.floaters.length = 0;
  game.screen = 'fight';
  startRound(game);
}

export function stepGame(game, input1, input2) {
  game.frame += 1;
  if (game.hitstop > 0) {
    game.hitstop -= 1;
    game.particles.update();
    updateFloaters(game);
    return;
  }
  if (game.screen !== 'fight') {
    game.particles.update();
    updateFloaters(game);
    return;
  }
  const live = game.rounds.phase === 'fight';
  const eff1 = live ? input1 : blankInput();
  const eff2 = live ? input2 : blankInput();
  faceOpponent(game.p1, game.p2);
  faceOpponent(game.p2, game.p1);
  updateFighter(game.p1, eff1, game.p2);
  updateFighter(game.p2, eff2, game.p1);
  if (live) resolveCombat(game);
  updateRounds(game);
  spawnRiverRipples(game);
  if (game.rounds.phase === 'matchEnd' && game.screen === 'fight') {
    game.screen = 'end';
  }
  if (game.shake > 0) game.shake = Math.max(0, game.shake - 0.55);
  game.particles.update();
  updateFloaters(game);
}

function updateFloaters(game) {
  for (let i = game.floaters.length - 1; i >= 0; i -= 1) {
    const f = game.floaters[i];
    f.life -= 1;
    if (f.life <= 0) game.floaters.splice(i, 1);
  }
}

/* The river answers movement: a fighter sliding, walking or lunging
   on the ground stirs a ripple on the water at their feet, and
   landing from a jump splashes twice. Seeded through the game rng,
   so scripted shots stay reproducible. */
function spawnRiverRipples(game) {
  if (game.screen !== 'fight') return;
  for (const f of [game.p1, game.p2]) {
    const dx = f.x - f.prevX;
    f.prevX = f.x;
    if (f.onGround && Math.abs(dx) > 0.3 && game.frame % 4 === 0) {
      game.particles.ripple(f.x - f.facing * 24, GROUND_Y - 8, game.rng);
    }
    if (f.onGround && f._wasAir) {
      game.particles.ripple(f.x - 20, GROUND_Y - 8, game.rng);
      game.particles.ripple(f.x + 20, GROUND_Y - 8, game.rng);
    }
    f._wasAir = !f.onGround;
  }
}

/* Boot and loop, part two: reading the keyboard and mouse per screen,
   running the fixed-step loop, and the scripted-shot runner. */

function readFightInputs(game, keyboard) {
  const in1 = keyboard.playerOne();
  let in2;
  if (game.mode === 'cpu') {
    in2 = game.ai(game.p2, game.p1, game.aiRng);
  } else {
    in2 = keyboard.playerTwo();
  }
  return { in1, in2 };
}

function pointIn(x, y, rx, ry, rw, rh) {
  return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
}

function handleScreenInput(game, keyboard) {
  const pressed = keyboard.pressed;
  const clicked = keyboard.consumeClick();
  game.sounds.unlock();

  if (pressed.has('KeyN')) {
    game.sounds.toggleMute();
  }

  if (game.screen === 'title') {
    const onButton = clicked && pointIn(keyboard.mouseX, keyboard.mouseY, 450, 500, 380, 62);
    if (pressed.has('Enter') || pressed.has('Space') || onButton) {
      game.screen = 'select';
      game.sounds.select();
    }
    return;
  }

  if (game.screen === 'select') {
    if (pressed.has('Digit1')) game.mode = 'cpu';
    if (pressed.has('Digit2')) game.mode = '2p';
    if (pressed.has('KeyF')) game.p1Pick = 'heron';
    if (pressed.has('KeyG')) game.p1Pick = 'tortoise';
    if (pressed.has('Comma')) game.p2Pick = 'heron';
    if (pressed.has('Period')) game.p2Pick = 'tortoise';
    if (clicked) {
      if (pointIn(keyboard.mouseX, keyboard.mouseY, 200, 160, 380, 400)) game.p1Pick = 'heron';
      if (pointIn(keyboard.mouseX, keyboard.mouseY, 700, 160, 380, 400)) {
        if (game.mode === '2p') game.p2Pick = 'tortoise';
        else game.p1Pick = 'tortoise';
      }
      if (pointIn(keyboard.mouseX, keyboard.mouseY, 450, 640, 380, 52) && game.p1Pick) {
        startFight(game);
        return;
      }
    }
    const ready = game.p1Pick && (game.mode === 'cpu' || game.p2Pick);
    if (pressed.has('Enter') && ready) {
      startFight(game);
    }
    return;
  }

  if (game.screen === 'end') {
    const onButton = clicked && pointIn(keyboard.mouseX, keyboard.mouseY, 450, 606, 380, 62);
    if (pressed.has('KeyR') || pressed.has('Enter') || onButton) {
      rematch(game);
    }
  }
}

export function runShot(game, name) {
  const def = SHOT_DEFS[name];
  if (!def) return false;
  game.shotName = name;
  game.rng = makeRng(game.seed);
  game.aiRng = makeRng(game.seed + 77);
  def.setup(game);
  for (let frame = 0; frame < def.frames; frame += 1) {
    const inputs = def.script(frame, game);
    stepGame(game, inputs.p1, inputs.p2);
  }
  game.frozen = true;
  return true;
}

export function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const seed = parseInt(params.get('seed') || '7', 10) || 7;
  const game = createGame(seed);
  const keyboard = new KeyboardInput();
  keyboard.attach(canvas);

  window.__slowRiver = {
    game, keyboard, stepGame, startFight, rematch, runShot, makeBrain,
    version: 'slow-river-duel-r1',
  };

  if (shotName && SHOT_DEFS[shotName]) {
    runShot(game, shotName);
    drawGame(ctx, game);
    return { game, keyboard };
  }

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(100, now - last);
    last = now;
    acc += elapsed;
    let guard = 0;
    while (acc >= STEP_MS && guard < 5) {
      acc -= STEP_MS;
      guard += 1;
      if (!game.frozen) {
        handleScreenInput(game, keyboard);
        if (game.screen === 'fight') {
          const inputs = readFightInputs(game, keyboard);
          stepGame(game, inputs.in1, inputs.in2);
        } else {
          stepGame(game, blankInput(), blankInput());
        }
        keyboard.endFrame();
      }
    }
    drawGame(ctx, game);
  }
  requestAnimationFrame(frame);
  return { game, keyboard };
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
}
