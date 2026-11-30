// The heads-up display, drawn as DOM over the 3D view: health bars with portrait chips and names, the round timer,
// round pips, super meters, the combo counter, move-name callouts, floating damage numbers, the ROUND/FIGHT/K.O.
// banners and the end-of-match stats card. Sized to stay readable when the screen is shrunk to a thumbnail.

import * as THREE from 'three';

const el = (tag, cls, parent, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
};

export class HudOverlay {
  constructor(root) {
    this.root = root;
    root.innerHTML = '';
    const top = el('div', 'hud-top', root);
    this.sides = [0, 1].map((i) => {
      const box = el('div', `hud-side side${i}`, top);
      const chip = el('div', 'chip', box);
      const col = el('div', 'hud-col', box);
      const nameRow = el('div', 'name-row', col);
      const name = el('span', 'fname', nameRow);
      const pips = el('span', 'pips', nameRow);
      const bar = el('div', 'hp', col);
      const trail = el('div', 'hp-trail', bar);
      const fill = el('div', 'hp-fill', bar);
      const hpText = el('div', 'hp-text', bar);
      const meterRow = el('div', 'meter-row', col);
      const meter = el('div', 'meter', meterRow);
      const meterFill = el('div', 'meter-fill', meter);
      const meterText = el('span', 'meter-text', meterRow);
      return { box, chip, name, pips, fill, trail, hpText, meterFill, meterText, trailPct: 100, shownHp: -1 };
    });
    const mid = el('div', 'timer-box', top);
    this.timer = el('div', 'timer', mid);
    this.roundLabel = el('div', 'round-label', mid);
    this.combos = [0, 1].map((i) => {
      const c = el('div', `combo combo${i}`, root);
      const n = el('div', 'combo-n', c);
      const w = el('div', 'combo-word', c, 'HITS');
      const d = el('div', 'combo-dmg', c);
      return { c, n, w, d, age: 99, count: 0, dmg: 0 };
    });
    this.callouts = [0, 1].map((i) => ({ e: el('div', `callout callout${i}`, root), age: 99 }));
    this.banner = el('div', 'banner', root);
    this.bannerSub = el('div', 'banner-sub', root);
    this.numbers = el('div', 'numbers', root);
    this.floaters = [];
    this.stats = el('div', 'stats-card', root);
    this.controls = el('div', 'controls-strip', root);
    this.v = new THREE.Vector3();
  }

  setup(match, modeLabel) {
    match.fighters.forEach((f, i) => {
      const s = this.sides[i];
      s.chip.textContent = f.def.portrait;
      s.chip.style.background = `radial-gradient(circle at 35% 30%, ${f.def.css.main}, ${f.def.css.accent})`;
      s.name.textContent = `${i === 0 ? 'P1' : modeLabel === 'cpu' ? 'CPU' : 'P2'} · ${f.def.name}`;
      s.fill.style.background = `linear-gradient(180deg, #fff6 0%, ${f.def.css.main} 30%, ${f.def.css.accent} 100%)`;
    });
  }

  onEvents(match, events, camera) {
    for (const e of events) {
      if (e.type === 'hit' || e.type === 'block') {
        this.floaters.push({ x: e.x, y: e.y + 0.4, text: e.type === 'block' ? `-${e.dmg} CHIP` : `-${e.dmg}`, age: 0, kind: e.type, big: e.heavy });
        const c = this.callouts[e.side];
        c.e.textContent = e.type === 'block' ? `${e.move} — BLOCKED` : e.armored ? `${e.move} — ARMOUR!` : e.move;
        c.age = 0;
        if (e.type === 'hit') {
          const k = this.combos[e.side];
          if (e.combo >= 2) { k.count = e.combo; k.dmg = match.fighters[1 - e.side].comboDamage; k.age = 0; }
        }
      }
      if (e.type === 'super') { const c = this.callouts[e.side]; c.e.textContent = `SUPER — ${e.name}`; c.age = -20; }
    }
    this.floaters = this.floaters.slice(-12);
  }

  render(match, camera, width, height, opts = {}) {
    match.fighters.forEach((f, i) => {
      const s = this.sides[i];
      const pct = Math.max(0, (f.hp / f.def.maxHp) * 100);
      if (s.trailPct < pct) s.trailPct = pct;
      if (match.hitstop === 0) s.trailPct = Math.max(pct, s.trailPct - 0.6);
      s.fill.style.width = `${pct}%`;
      s.trail.style.width = `${s.trailPct}%`;
      s.hpText.textContent = `${Math.ceil(f.hp)}`;
      s.pips.innerHTML = '';
      for (let r = 0; r < 2; r++) el('i', r < match.wins[i] ? 'pip won' : 'pip', s.pips);
      const m = Math.floor(f.meter);
      s.meterFill.style.width = `${m}%`;
      s.meterFill.classList.toggle('full', m >= 100);
      s.meterText.textContent = m >= 100 ? 'SUPER READY' : `SUPER ${m}%`;
      const k = this.combos[i];
      k.age++;
      const show = k.age < 70 && k.count >= 2;
      k.c.style.opacity = show ? '1' : '0';
      k.n.textContent = `${k.count}`;
      k.d.textContent = `${k.dmg} DMG`;
      const c = this.callouts[i];
      c.age++;
      c.e.style.opacity = c.age < 55 ? '1' : '0';
    });
    this.timer.textContent = opts.training ? '∞' : String(Math.max(0, match.timerSeconds)).padStart(2, '0');
    this.roundLabel.textContent = opts.training ? 'TRAINING' : `ROUND ${match.round}`;
    let text = '', sub = '';
    if (match.phase === 'intro') { text = match.phaseFrame < 62 ? `ROUND ${match.round}` : 'FIGHT!'; sub = match.phaseFrame < 62 ? (match.wins[0] === 1 && match.wins[1] === 1 ? 'FINAL ROUND' : 'BEST OF 3') : ''; }
    else if (match.phase === 'fight' && match.phaseFrame < 30) text = 'FIGHT!';
    else if (match.phase === 'ko') {
      const w = match.roundWinner;
      text = match.koKind === 'TIME' ? 'TIME!' : 'K.O.';
      sub = match.wins[w] >= 2 ? `${match.fighters[w].def.name} WINS THE MATCH ${match.wins[w]}–${match.wins[1 - w]}` : `${match.fighters[w].def.name} TAKES THE ROUND`;
    }
    else if (match.phase === 'matchEnd') { const w = match.matchWinner; text = 'K.O.'; sub = `${match.fighters[w].def.name} WINS THE MATCH ${match.wins[w]}–${match.wins[1 - w]}`; }
    this.banner.textContent = text;
    this.banner.className = `banner ${text === 'K.O.' || text === 'TIME!' ? 'ko' : ''} ${text ? 'on' : ''}`;
    this.bannerSub.textContent = sub;
    this.bannerSub.classList.toggle('match', sub.includes('MATCH'));
    this.bannerSub.style.opacity = sub ? '1' : '0';
    this.renderFloaters(camera, width, height);
    this.renderStats(match);
  }

  renderFloaters(camera, w, h) {
    this.numbers.innerHTML = '';
    for (const f of this.floaters) {
      f.age++;
      if (f.age > 48) continue;
      this.v.set(f.x, f.y + f.age * 0.012, 0.9).project(camera);
      const d = el('div', `dmg ${f.kind}${f.big ? ' big' : ''}`, this.numbers, f.text);
      d.style.left = `${((this.v.x + 1) / 2) * 100}%`;
      d.style.top = `${((1 - this.v.y) / 2) * 100}%`;
      d.style.opacity = String(Math.min(1, (48 - f.age) / 12));
    }
    this.floaters = this.floaters.filter((f) => f.age <= 48);
  }

  renderStats(match) {
    if (match.phase !== 'matchEnd' && !(match.phase === 'ko' && match.wins[match.roundWinner] >= 2 && match.phaseFrame > 40)) { this.stats.style.display = 'none'; return; }
    this.stats.style.display = 'block';
    const w = match.roundWinner;
    const rows = [['HITS', 'hits'], ['MAX COMBO', 'maxCombo'], ['SUPERS', 'supers'], ['DAMAGE', 'damage'], ['BLOCKS', 'blocks']];
    const [a, b] = match.fighters;
    this.stats.innerHTML = `<div class="st-head"><div class="st-title">${match.fighters[w].def.name} WINS ${match.wins[w]}–${match.wins[1 - w]}</div><div class="st-prompt">ENTER / CLICK — REMATCH<br>ESC — FIGHTER SELECT</div></div>` +
      `<table><tr><th></th>${rows.map(([label]) => `<th>${label}</th>`).join('')}</tr>` +
      [a, b].map((f) => `<tr><td class="who" style="color:${f.def.css.main}">${f.def.name}</td>${rows.map(([, k]) => `<td>${f.stats[k]}</td>`).join('')}</tr>`).join('') +
      `</table>`;
  }

  hide(v) { this.root.style.display = v ? 'none' : 'block'; }
}
