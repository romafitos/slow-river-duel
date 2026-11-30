// One match: best of three rounds, a 60 second clock, intro and K.O. phases, hitstop and screen shake.
// It owns both fighters and their input buffers and advances everything one 60 Hz frame at a time.

import { createFighter, resetFighterForRound, stepFighter, resolveAttack, pushApart } from './combatResolver.js';
import { InputBuffer } from './inputBuffer.js';

export const ROUND_SECONDS = 60;
export const WINS_NEEDED = 2;
const INTRO_FRAMES = 100; // "ROUND n" then "FIGHT!"
const KO_FRAMES = 170; // slow K.O. beat before the next round or the result

export class Match {
  constructor(defA, defB, arenaId) {
    this.fighters = [createFighter(defA, 0), createFighter(defB, 1)];
    this.buffers = [new InputBuffer(), new InputBuffer()];
    this.arenaId = arenaId;
    this.wins = [0, 0];
    this.round = 1;
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.clock = ROUND_SECONDS * 60;
    this.hitstop = 0;
    this.shake = 0;
    this.events = [];
    this.lastCmds = [null, null];
    this.roundWinner = -1;
    this.matchWinner = -1;
    this.frame = 0;
    this.koKind = 'K.O.';
  }

  get timerSeconds() { return Math.ceil(this.clock / 60); }

  startRound() {
    for (const f of this.fighters) resetFighterForRound(f);
    this.phase = 'intro'; this.phaseFrame = 0; this.clock = ROUND_SECONDS * 60; this.roundWinner = -1;
  }

  rematch() {
    this.wins = [0, 0]; this.round = 1; this.matchWinner = -1;
    for (const f of this.fighters) { f.meter = 0; f.stats = { hits: 0, maxCombo: 0, supers: 0, damage: 0, blocks: 0 }; }
    this.startRound();
  }

  // raws: raw inputs for both players this frame. Fills this.events with what happened.
  step(raws) {
    this.events = [];
    this.frame++;
    this.phaseFrame++;
    if (this.shake > 0) this.shake *= 0.86;
    if (this.shake < 0.05) this.shake = 0;
    const [a, b] = this.fighters;
    if (this.phase === 'intro') {
      if (this.phaseFrame === 1) this.events.push({ type: 'roundStart', round: this.round });
      if (this.phaseFrame >= INTRO_FRAMES) { this.phase = 'fight'; this.phaseFrame = 0; this.events.push({ type: 'fight' }); }
      return;
    }
    if (this.phase === 'matchEnd') return;
    if (this.hitstop > 0) {
      // Hitstop freezes both fighters; the hit flash still fades so the struck fighter's colours come back quickly.
      this.hitstop--;
      for (const f of this.fighters) if (f.flash > 0) f.flash--;
      return;
    }
    const live = this.phase === 'fight';
    const cmds = [0, 1].map((i) => this.buffers[i].step(live ? raws[i] : { left: false, right: false, up: false, block: false, presses: [] }));
    this.lastCmds = cmds;
    stepFighter(a, cmds[0], b, this.buffers[0], this.events);
    stepFighter(b, cmds[1], a, this.buffers[1], this.events);
    pushApart(a, b);
    if (live) {
      const h1 = resolveAttack(a, b, cmds[1], this.events);
      const h2 = resolveAttack(b, a, cmds[0], this.events);
      const stop = Math.max(h1, h2);
      if (stop) this.hitstop = stop;
      for (const e of this.events) {
        if (e.type === 'hit') this.shake = Math.max(this.shake, (e.shake || 1) * 0.03 + (e.heavy ? 0.12 : 0.04));
        if (e.type === 'ko') this.shake = 0.6;
      }
      this.clock--;
      if (a.hp <= 0 || b.hp <= 0) this.endRound(a.hp <= 0 ? 1 : 0, 'K.O.');
      else if (this.clock <= 0) this.endRound(a.hp === b.hp ? (a.hp / a.def.maxHp >= b.hp / b.def.maxHp ? 0 : 1) : (a.hp / a.def.maxHp > b.hp / b.def.maxHp ? 0 : 1), 'TIME');
    } else if (this.phase === 'ko') {
      if (this.phaseFrame >= KO_FRAMES) this.afterKo();
    }
  }

  endRound(winner, kind) {
    this.phase = 'ko'; this.phaseFrame = 0; this.roundWinner = winner; this.koKind = kind;
    this.wins[winner]++;
    const w = this.fighters[winner];
    w.attack = null; w.state = 'win'; w.stateFrame = 0; w.vx = 0;
    const l = this.fighters[1 - winner];
    if (kind === 'TIME') { l.state = 'ko'; l.stateFrame = 0; }
    this.events.push({ type: 'roundEnd', winner, kind });
  }

  afterKo() {
    if (this.wins[this.roundWinner] >= WINS_NEEDED) {
      this.matchWinner = this.roundWinner;
      this.phase = 'matchEnd'; this.phaseFrame = 0;
      this.events.push({ type: 'matchEnd', winner: this.matchWinner });
    } else {
      this.round++;
      this.startRound();
    }
  }
}
