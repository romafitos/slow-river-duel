/* Keyboard and mouse input. Two players share one keyboard on two
   different key rows, and the menu is driven by mouse or keys.
   Each frame the game asks for the current frame input: held keys plus
   pressed-this-frame edges for the attack buttons, so a tap is never
   lost between frames. */

import { KEYS_P1, KEYS_P2 } from './config.js';

const BUTTONS = ['light', 'heavy', 'special', 'sweep', 'jump'];

export function emptyFrameInput() {
  return {
    left: false, right: false, jump: false, block: false,
    light: false, heavy: false, special: false, sweep: false,
    lightPressed: false, heavyPressed: false, specialPressed: false,
    sweepPressed: false, jumpPressed: false,
  };
}

export function blankInput() {
  return emptyFrameInput();
}

export class KeyboardInput {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.clicked = false;
    this.anyKey = false;
    this.lastKey = '';
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      this.held.add(event.code);
      this.pressed.add(event.code);
      this.anyKey = true;
      this.lastKey = event.code;
      if (event.code === 'ArrowUp' || event.code === 'ArrowDown'
        || event.code === 'Space') {
        event.preventDefault();
      }
    };
    this.onKeyUp = (event) => {
      this.held.delete(event.code);
    };
    this.onMouseMove = (event) => {
      const rect = event.target.getBoundingClientRect();
      const scaleX = event.target.width / rect.width;
      const scaleY = event.target.height / rect.height;
      this.mouseX = (event.clientX - rect.left) * scaleX;
      this.mouseY = (event.clientY - rect.top) * scaleY;
    };
    this.onMouseDown = (event) => {
      const rect = event.target.getBoundingClientRect();
      const scaleX = event.target.width / rect.width;
      const scaleY = event.target.height / rect.height;
      this.mouseX = (event.clientX - rect.left) * scaleX;
      this.mouseY = (event.clientY - rect.top) * scaleY;
      this.clicked = true;
    };
  }

  attach(canvas) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  frameFor(keys) {
    const out = emptyFrameInput();
    const held = this.held;
    const pressed = this.pressed;
    out.left = held.has(keys.left);
    out.right = held.has(keys.right);
    out.jump = held.has(keys.jump);
    out.block = held.has(keys.block);
    out.light = held.has(keys.light);
    out.heavy = held.has(keys.heavy);
    out.special = held.has(keys.special);
    out.sweep = held.has(keys.sweep);
    out.lightPressed = pressed.has(keys.light);
    out.heavyPressed = pressed.has(keys.heavy);
    out.specialPressed = pressed.has(keys.special);
    out.sweepPressed = pressed.has(keys.sweep);
    out.jumpPressed = pressed.has(keys.jump);
    return out;
  }

  playerOne() {
    return this.frameFor(KEYS_P1);
  }

  playerTwo() {
    return this.frameFor(KEYS_P2);
  }

  endFrame() {
    this.pressed.clear();
    this.clicked = false;
    this.anyKey = false;
  }

  consumeClick() {
    const was = this.clicked;
    this.clicked = false;
    return was;
  }
}
