// The CPU opponent. It presses the same buttons a player would (it returns the raw input shape the keyboard gives),
// and it sees the human only through a delay of a few frames, so its reactions can be beaten by mixing up.

import { moveFor } from './frameData.js';

export class CpuOpponent {
  constructor(rng, level = 2) {
    this.rng = rng;
    this.delay = [16, 11, 7][Math.max(0, Math.min(2, level - 1))];
    this.history = [];
    this.plan = null;
    this.planLeft = 0;
    this.blockBias = 0.25 + level * 0.12;
  }

  // self, opp: fighters. Returns { left, right, up, block, presses }.
  think(self, opp) {
    this.history.push({ x: opp.x, y: opp.y, attacking: !!opp.attack && opp.attack.frame < opp.attack.move.startup + opp.attack.move.active, reach: opp.attack ? opp.attack.move.reach : 0, state: opp.state });
    if (this.history.length > this.delay) this.history.shift();
    const seen = this.history[0];
    const raw = { left: false, right: false, up: false, block: false, presses: [] };
    const toward = seen.x >= self.x ? 1 : -1;
    const dist = Math.abs(seen.x - self.x);
    const hold = (dir) => { if (dir > 0) raw.right = true; else raw.left = true; };

    if (this.planLeft > 0) {
      this.planLeft--;
      if (this.plan === 'approach') hold(toward);
      else if (this.plan === 'retreat') hold(-toward);
      else if (this.plan === 'block') raw.block = true;
      else if (this.plan === 'jumpIn') { raw.up = this.planLeft > 8; hold(toward); if (this.planLeft === 6) raw.presses.push('kick'); }
      return raw;
    }
    // Threat: the opponent's attack is coming and could reach.
    if (seen.attacking && dist < seen.reach + 0.6 && this.rng() < this.blockBias) {
      this.plan = 'block'; this.planLeft = 10 + Math.floor(this.rng() * 8); raw.block = true; return raw;
    }
    if (seen.state === 'knockdown' || seen.state === 'getup') {
      this.plan = 'approach'; this.planLeft = 8; hold(toward); return raw;
    }
    if (self.state === 'attack' && self.attack && self.attack.connected) {
      // Chain on hit, like a player would: jab -> kick -> heavy -> special/super.
      const next = { jab: 'kick', kick: 'heavy', sweep: 'heavy', heavy: self.meter >= 100 ? 'super' : self.meter >= 25 ? 'special' : null }[self.attack.slot];
      if (next) raw.presses.push(next);
      return raw;
    }
    const id = self.def.id;
    const choices = ['jab', 'kick', 'heavy', 'sweep'].map((s) => ({ s, m: moveFor(id, s) })).filter((c) => dist < c.m.reach + 0.15 && dist > c.m.from);
    const r = this.rng();
    if (self.meter >= 100 && dist < moveFor(id, 'super').reach + 0.6 && r < 0.3) { raw.presses.push('super'); return raw; }
    if (choices.length && r < 0.55) {
      const pick = choices[Math.floor(this.rng() * choices.length)];
      raw.presses.push(pick.s);
      return raw;
    }
    if (self.meter >= 25 && dist < 3.2 && r < 0.62) { raw.presses.push('special'); return raw; }
    if (dist > 2.6) {
      if (r < 0.75) { this.plan = 'approach'; this.planLeft = 6 + Math.floor(this.rng() * 14); }
      else if (r < 0.85) { raw.dash = toward; }
      else { this.plan = 'jumpIn'; this.planLeft = 18; }
    } else if (r < 0.72) {
      this.plan = 'retreat'; this.planLeft = 6 + Math.floor(this.rng() * 8);
    } else {
      this.plan = 'block'; this.planLeft = 8;
    }
    return raw;
  }
}
