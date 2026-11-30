// Deterministic screenshot scenes (?shot=<name>&seed=<n>). Each one runs the real simulation for a fixed number of
// frames with scripted or CPU inputs and then renders a single frame, so the same URL always gives the same picture.
// When a scene is ready it sets window.__shotReady = true for the capture script.

import { fighterById } from './fighterRoster.js';
import { CpuOpponent } from './cpuOpponent.js';
import { seededRandom } from './seededRandom.js';

const none = () => ({ left: false, right: false, up: false, block: false, presses: [] });
const press = (slot, extra = {}) => Object.assign(none(), { presses: [slot] }, extra);

function finish(app) {
  app.renderNow(true);
  app.renderNow(true);
  window.__shotReady = true;
}

const SCENES = {
  // Cover: heron's chain jab, jab, kick, heavy landing on rhino in the night dojo.
  clash(app) {
    app.startFight({ p1: fighterById('heron'), p2: fighterById('rhino'), arena: 'dojo', mode: '2p' });
    app.shotFraming = { zoom: 1.2, height: -1.25, lookLift: 0.3, orbit: 1.3 }; // low three-quarter view, lanterns in frame
    app.sparks.scale = 0.35; // compact flash on the beak tip so both heads stay readable
    const m = app.match;
    m.phase = 'fight'; m.phaseFrame = 40;
    m.clock = 41 * 60 + 20;
    const [a, b] = m.fighters;
    a.x = -1.3; b.x = 0.25;
    a.hp = 760; b.hp = 690; a.meter = 58; b.meter = 30;
    m.wins = [1, 0]; m.round = 2;
    const chain = ['jab', 'jab', 'kick', 'heavy'];
    let step = 0;
    let wait = 0;
    let done = -1;
    for (let f = 0; f < 240; f++) {
      let raw = none();
      if (step < chain.length && wait <= 0) { raw = press(chain[step]); wait = 3; }
      wait--;
      const ev = app.stepSim([raw, none()]);
      for (const e of ev) {
        if (e.type === 'hit' && e.side === 0) {
          step++;
          wait = 0;
          if (e.move === 'Spear Beak') done = f;
        }
      }
      if (done >= 0 && f >= done + 5) break;
      app.renderNow(true, false); // HUD and camera follow every frame; only the final frame is drawn
    }
    app.hud.floaters = app.hud.floaters.slice(-1); // one damage number: the Spear Beak that just landed
    app.sparks.clearOlderThan(6); // no leftover shards from the earlier jabs lying on the floor
    finish(app);
  },

  select(app) {
    app.showSelect();
    const s = app.select;
    s.cursor = [0, 1]; s.locked = [true, false]; s.arena = 0; s.mode = '2p';
    s.refresh();
    for (let i = 0; i < 40; i++) { app.tick += 1; app.renderNow(false, false); }
    finish(app);
  },

  // Training: fox's snap kick meets macaque's guard on the riverbank, boxes and frame data on.
  training(app) {
    app.startFight({ p1: fighterById('fox'), p2: fighterById('macaque'), arena: 'river', mode: 'training' });
    const m = app.match;
    const [a, b] = m.fighters;
    a.x = -1.5; b.x = 1.3;
    let blocked = -1;
    for (let f = 0; f < 200; f++) {
      let r1 = none();
      let r2 = none();
      if (f === 2) r2 = press('sweep');
      if (f > 30) r2.block = true;
      if (f >= 34 && f < 50) r1.right = true;
      if (f === 52) r1 = press('kick');
      const ev = app.stepSim([r1, r2]);
      if (ev.some((e) => e.type === 'block')) blocked = f;
      app.renderNow(true, false); // keep HUD timers in step without drawing
      if (blocked >= 0 && f >= blocked + 2) break;
    }
    finish(app);
  },

  // K.O.: a full CPU vs CPU match on the snow bridge (seeded), shown just after the final round's knockout.
  ko(app, seed) {
    app.startFight({ p1: fighterById('fox'), p2: fighterById('rhino'), arena: 'bridge', mode: '2p' });
    const m = app.match;
    const rng = seededRandom(seed);
    const cpus = [new CpuOpponent(rng, 3), new CpuOpponent(rng, 2)];
    for (let f = 0; f < 30000; f++) {
      app.stepSim([cpus[0].think(m.fighters[0], m.fighters[1]), cpus[1].think(m.fighters[1], m.fighters[0])]);
      if (m.round === 3 && m.phase === 'ko' && m.phaseFrame >= 84) break;
      if (m.phase === 'matchEnd') break;
      if (f % 4 === 0) app.renderNow(true, false); // HUD ages a little
    }
    app.hud.floaters = []; // the K.O. card reads clean: no leftover damage numbers over the names
    for (const k of app.hud.combos) k.age = 99;
    finish(app);
  },
};

export function runShot(app, name, seed) {
  document.body.classList.add('shot');
  const scene = SCENES[name] || SCENES.clash;
  scene(app, seed);
}
