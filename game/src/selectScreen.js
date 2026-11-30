// Fighter select: the four fighters stand lit in a row on the dojo floor, each with a card (name, style line,
// reach/speed/power bars), P1 and P2 cursors, an arena picker for the three stages, mode buttons and both control sets.

import { ROSTER } from './fighterRoster.js';
import { ARENAS } from './arenaBuilder.js';
import { KEY_LABELS } from './inputBuffer.js';

export const LINEUP_X = [-5.5, -1.84, 1.84, 5.5];

export class SelectScreen {
  constructor(root, onStart) {
    this.root = root;
    this.onStart = onStart;
    this.cursor = [0, 1];
    this.locked = [false, false];
    this.arena = 0;
    this.mode = '2p';
    this.build();
  }

  build() {
    const r = this.root;
    r.innerHTML = '';
    r.insertAdjacentHTML('beforeend', `<div class="sel-title">LANTERN DOJO<small>CHOOSE YOUR FIGHTER · BEST OF 3 · 60 S ROUNDS</small></div>`);
    this.cards = ROSTER.map((f, i) => {
      const c = document.createElement('div');
      c.className = 'card';
      c.style.left = `${12.5 + i * 25}%`;
      c.style.setProperty('--main', f.css.main);
      c.style.setProperty('--accent', f.css.accent);
      const bar = (label, v) => `<div class="stat"><span>${label}</span><div class="sbar">${'<i></i>'.repeat(v)}${'<i class="off"></i>'.repeat(5 - v)}</div></div>`;
      c.innerHTML = `<div class="cursors"></div><div class="c-name">${f.name}</div><div class="c-title">${f.title}</div>` +
        bar('REACH', f.stats.reach) + bar('SPEED', f.stats.speed) + bar('POWER', f.stats.power) + `<div class="c-style">${f.style}</div>`;
      c.addEventListener('click', (e) => { const p = e.button === 0 && !e.shiftKey && !this.locked[0] ? 0 : 1; this.cursor[p] = i; this.locked[p] = true; this.refresh(); });
      r.appendChild(c);
      return c;
    });
    const strip = document.createElement('div');
    strip.className = 'arena-strip';
    strip.innerHTML = `<div class="as-label">ARENA<small>Q / E</small></div>` + ARENAS.map((a, i) => `<div class="arena-tile" data-i="${i}" style="background:${a.css}"><b>${a.name}</b><span>${a.note}</span></div>`).join('') +
      `<div class="mode-box"><button class="mode" data-m="2p">2 PLAYERS</button><button class="mode" data-m="cpu">VS CPU</button><button class="mode" data-m="training">TRAINING</button><button class="start">START — ENTER</button></div>`;
    r.appendChild(strip);
    strip.querySelectorAll('.arena-tile').forEach((t) => t.addEventListener('click', () => { this.arena = Number(t.dataset.i); this.refresh(); }));
    strip.querySelectorAll('.mode').forEach((b) => b.addEventListener('click', () => { this.mode = b.dataset.m; this.refresh(); }));
    strip.querySelector('.start').addEventListener('click', () => this.start());
    r.insertAdjacentHTML('beforeend', `<div class="keys k1"><b>P1</b> ${KEY_LABELS[1]} · confirm F</div><div class="keys k2"><b>P2</b> ${KEY_LABELS[2]} · confirm J</div>`);
    this.strip = strip;
    this.refresh();
  }

  refresh() {
    this.cards.forEach((c, i) => {
      const cur = c.querySelector('.cursors');
      cur.innerHTML = (this.cursor[0] === i ? `<b class="p1${this.locked[0] ? ' lock' : ''}">P1</b>` : '') + (this.cursor[1] === i ? `<b class="p2${this.locked[1] ? ' lock' : ''}">${this.mode === 'cpu' ? 'CPU' : 'P2'}</b>` : '');
      c.classList.toggle('sel1', this.cursor[0] === i);
      c.classList.toggle('sel2', this.cursor[1] === i);
    });
    this.strip.querySelectorAll('.arena-tile').forEach((t, i) => t.classList.toggle('on', i === this.arena));
    this.strip.querySelectorAll('.mode').forEach((b) => b.classList.toggle('on', b.dataset.m === this.mode));
  }

  handleKeys(kb) {
    const n = ROSTER.length;
    if (kb.wasPressed('KeyA')) { this.cursor[0] = (this.cursor[0] + n - 1) % n; this.locked[0] = false; }
    if (kb.wasPressed('KeyD')) { this.cursor[0] = (this.cursor[0] + 1) % n; this.locked[0] = false; }
    if (kb.wasPressed('ArrowLeft')) { this.cursor[1] = (this.cursor[1] + n - 1) % n; this.locked[1] = false; }
    if (kb.wasPressed('ArrowRight')) { this.cursor[1] = (this.cursor[1] + 1) % n; this.locked[1] = false; }
    if (kb.wasPressed('KeyF')) this.locked[0] = true;
    if (kb.wasPressed('KeyJ')) this.locked[1] = true;
    if (kb.wasPressed('KeyQ')) this.arena = (this.arena + ARENAS.length - 1) % ARENAS.length;
    if (kb.wasPressed('KeyE')) this.arena = (this.arena + 1) % ARENAS.length;
    if (kb.wasPressed('Tab')) { const m = ['2p', 'cpu', 'training']; this.mode = m[(m.indexOf(this.mode) + 1) % m.length]; }
    if (kb.wasPressed('Enter') || (this.locked[0] && this.locked[1] && (kb.wasPressed('KeyF') || kb.wasPressed('KeyJ')))) { this.start(); return; }
    this.refresh();
  }

  start() {
    this.onStart({ p1: ROSTER[this.cursor[0]], p2: ROSTER[this.cursor[1]], arena: ARENAS[this.arena].id, mode: this.mode });
  }

  show(v) { this.root.style.display = v ? 'block' : 'none'; }
}
