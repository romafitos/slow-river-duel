// Keyboard input for two players on one keyboard, turned into one command per 60 Hz frame.
// Attack presses are buffered for a few frames so a button hit slightly early still comes out,
// and a double tap of a direction becomes a dash. The CPU opponent fills the same command shape.

export const KEYMAP = {
  1: { left: 'KeyA', right: 'KeyD', up: 'KeyW', block: 'KeyS', jab: 'KeyF', heavy: 'KeyG', kick: 'KeyH', sweep: 'KeyV', special: 'KeyR', super: 'KeyT' },
  2: { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', block: 'ArrowDown', jab: 'KeyJ', heavy: 'KeyK', kick: 'KeyL', sweep: 'KeyM', special: 'KeyI', super: 'KeyO' },
};

export const KEY_LABELS = {
  1: 'Move A D · Jump W · Block S · Jab F · Heavy G · Kick H · Sweep V · Special R · Super T',
  2: 'Move ← → · Jump ↑ · Block ↓ · Jab J · Heavy K · Kick L · Sweep M · Special I · Super O',
};

const BUFFER_FRAMES = 6; // an attack pressed up to 6 frames early still comes out
const DASH_WINDOW = 12; // two taps of a direction within 12 frames make a dash
const ATTACKS = ['jab', 'heavy', 'kick', 'sweep', 'special', 'super'];

export function emptyCommand() {
  return { left: false, right: false, up: false, block: false, press: null, dash: 0 };
}

// Turns raw held/pressed flags into a command, keeping a short attack buffer and dash detector per player.
export class InputBuffer {
  constructor() {
    this.buffered = null;
    this.bufferAge = 0;
    this.lastTapDir = 0;
    this.lastTapAge = 99;
    this.prevLeft = false;
    this.prevRight = false;
  }

  // raw: { left, right, up, block, presses: [slot...] } for this frame. Returns a command.
  step(raw) {
    const cmd = emptyCommand();
    cmd.left = raw.left; cmd.right = raw.right; cmd.up = raw.up; cmd.block = raw.block;
    if (raw.presses && raw.presses.length) {
      this.buffered = raw.presses[raw.presses.length - 1];
      this.bufferAge = 0;
    } else if (this.buffered) {
      this.bufferAge++;
      if (this.bufferAge > BUFFER_FRAMES) this.buffered = null;
    }
    cmd.press = this.buffered;
    this.lastTapAge++;
    const tapL = raw.left && !this.prevLeft;
    const tapR = raw.right && !this.prevRight;
    const tap = tapL ? -1 : tapR ? 1 : 0;
    if (tap) {
      if (tap === this.lastTapDir && this.lastTapAge <= DASH_WINDOW) { cmd.dash = tap; this.lastTapAge = 99; }
      else { this.lastTapDir = tap; this.lastTapAge = 0; }
    }
    if (raw.dash) cmd.dash = raw.dash;
    this.prevLeft = raw.left; this.prevRight = raw.right;
    return cmd;
  }

  // Called by the fighter when a buffered attack was used, so it does not fire twice.
  consume() { this.buffered = null; }
}

// Live keyboard listener: which keys are held, which were pressed since the last frame.
export class KeyboardReader {
  constructor(target) {
    this.held = new Set();
    this.pressed = new Set();
    target.addEventListener('keydown', (e) => {
      if (!this.held.has(e.code)) this.pressed.add(e.code);
      this.held.add(e.code);
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    });
    target.addEventListener('keyup', (e) => { this.held.delete(e.code); });
    target.addEventListener('blur', () => { this.held.clear(); });
  }

  rawFor(player) {
    const k = KEYMAP[player];
    const presses = ATTACKS.filter((a) => this.pressed.has(k[a]));
    return { left: this.held.has(k.left), right: this.held.has(k.right), up: this.held.has(k.up), block: this.held.has(k.block), presses };
  }

  wasPressed(code) { return this.pressed.has(code); }

  endFrame() { this.pressed.clear(); }
}
