// Entry point: sets up the renderer, switches between fighter select and the fight, runs the fixed 60 Hz simulation
// loop, and routes simulation events to sparks, HUD and sound. ?shot=<name>&seed=<n> hands over to shotDirector.js.

import * as THREE from 'three';
import { buildArena } from './arenaBuilder.js';
import { lightArena } from './lighting.js';
import { buildFighterModel, poseFighter } from './fighterRig.js';
import { HitSparks } from './hitSparks.js';
import { CameraDirector } from './cameraDirector.js';
import { HudOverlay } from './hudOverlay.js';
import { TrainingOverlay } from './trainingOverlay.js';
import { SelectScreen, LINEUP_X } from './selectScreen.js';
import { KeyboardReader } from './inputBuffer.js';
import { CpuOpponent } from './cpuOpponent.js';
import { Match } from './roundFlow.js';
import { SoundSynth } from './soundSynth.js';
import { seededRandom } from './seededRandom.js';
import { ROSTER } from './fighterRoster.js';
import { runShot } from './shotDirector.js';

const STEP_MS = 1000 / 60;
// After a knockout the camera drops low and pushes in so the winner and the fallen fighter fill the frame.
const KO_FRAMING = { zoom: 1.4, minDist: 4.2, height: -0.9, lookLift: -0.45 };
const idleRaw = () => ({ left: false, right: false, up: false, block: false, presses: [] });

export class FightApp {
  constructor() {
    this.canvas = document.getElementById('view');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 200);
    this.director = new CameraDirector(this.camera);
    this.hud = new HudOverlay(document.getElementById('hud'));
    this.fdPanel = document.getElementById('framedata');
    this.sound = new SoundSynth();
    this.rng = seededRandom(1);
    this.tick = 0;
    this.mode = 'select';
    this.paused = false;
    this.shotFraming = null; // screenshot scenes may set a tighter camera framing
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.width = w; this.height = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  loadArena(id, seed = 7) {
    this.scene = new THREE.Scene();
    this.arena = buildArena(id, seededRandom(seed));
    this.scene.add(this.arena.group);
    lightArena(this.scene, this.arena, this.renderer);
    this.sparks = new HitSparks(this.scene);
    this.training = new TrainingOverlay(this.scene, this.fdPanel);
    this.training.setEnabled(false);
  }

  showSelect() {
    this.mode = 'select';
    this.loadArena('dojo');
    this.lineup = ROSTER.map((def, i) => {
      const m = buildFighterModel(def);
      this.scene.add(m.root);
      return m;
    });
    this.hud.hide(true);
    if (!this.select) this.select = new SelectScreen(document.getElementById('select'), (cfg) => this.startFight(cfg));
    this.select.show(true);
  }

  poseLineup() {
    this.lineup.forEach((m, i) => {
      const picked = this.select.cursor[0] === i || this.select.cursor[1] === i;
      const fake = { x: LINEUP_X[i], y: 0, facing: 1, side: i % 2, state: 'idle', stateFrame: 30 + this.tick, attack: null, flash: 0, armorFlash: 0, meter: picked ? 100 : 0 };
      poseFighter(m, fake, this.tick + i * 13);
      m.body.rotation.y = -Math.PI / 2 + 0.75;
    });
    this.camera.position.set(0, 1.25, 11.6);
    this.camera.lookAt(0, 0.85, 0);
  }

  startFight(cfg, seed = 1) {
    this.cfg = cfg;
    this.mode = 'fight';
    this.select && this.select.show(false);
    this.loadArena(cfg.arena);
    this.match = new Match(cfg.p1, cfg.p2, cfg.arena);
    this.models = this.match.fighters.map((f) => { const m = buildFighterModel(f.def); this.scene.add(m.root); return m; });
    this.rng = seededRandom(seed);
    this.cpu = cfg.mode === 'cpu' ? new CpuOpponent(this.rng, 2) : null;
    this.training.setEnabled(cfg.mode === 'training');
    if (cfg.mode === 'training') { this.match.phase = 'fight'; this.match.phaseFrame = 40; }
    this.hud.hide(false);
    this.hud.setup(this.match, cfg.mode);
    this.director.update(this.match.fighters, 0, 0, true);
  }

  // One simulation frame with the given raw inputs, then all the per-frame effects.
  stepSim(raws) {
    const m = this.match;
    this.tick++;
    m.step(raws);
    for (const e of m.events) {
      if (e.type === 'hit') this.sparks.hit(e.x, e.y, m.fighters[e.side].def.colors.trim, e.heavy || e.combo >= 3, this.rng);
      if (e.type === 'block') this.sparks.block(e.x, e.y, m.fighters[e.side].facing);
    }
    this.sparks.tick();
    m.fighters.forEach((f, i) => this.sparks.updateArc(f, f.def.colors.trim));
    this.hud.onEvents(m, m.events, this.camera);
    if (this.cfg.mode === 'training') this.keepTrainingAlive();
    this.arena.animate(this.tick);
    return m.events;
  }

  keepTrainingAlive() {
    const m = this.match;
    m.clock = 99 * 60;
    for (const f of m.fighters) {
      if (f.state === 'ko') { f.state = 'idle'; f.hp = f.def.maxHp; }
      if (f.comboTaken === 0 && f.hp < f.def.maxHp * 0.3) f.hp = f.def.maxHp;
      f.meter = Math.max(f.meter, 50);
    }
    if (m.phase !== 'fight') { m.phase = 'fight'; m.phaseFrame = 40; m.wins = [0, 0]; }
  }

  // draw = false poses fighters, moves the camera and updates the HUD but skips the WebGL draw, so a screenshot
  // scene can run its frames quickly and only draw the last one.
  renderNow(snap = false, draw = true) {
    if (this.mode === 'select') { this.poseLineup(); this.arena.animate(this.tick); }
    else {
      this.match.fighters.forEach((f, i) => poseFighter(this.models[i], f, this.tick));
      const m = this.match;
      const ending = (m.phase === 'ko' || m.phase === 'matchEnd') && (m.phase === 'matchEnd' || m.phaseFrame > 24);
      if (ending) {
        // Lean the K.O. close-up towards the fallen fighter, whose body lies away from the winner.
        const w = m.phase === 'matchEnd' ? m.matchWinner : m.roundWinner;
        const dir = Math.sign(m.fighters[1 - w].x - m.fighters[w].x) || 1;
        this.director.setFraming({ ...KO_FRAMING, pan: dir * 1.0 });
      } else this.director.setFraming(this.shotFraming);
      this.director.update(this.match.fighters, this.match.shake, this.tick, snap);
      this.training.update(this.match);
      this.hud.render(this.match, this.camera, this.width, this.height, { training: this.cfg.mode === 'training' });
    }
    if (draw === true) this.renderer.render(this.scene, this.camera);
  }

  readInputs() {
    const kb = this.kb;
    const raws = [kb.rawFor(1), this.cpu ? this.cpu.think(this.match.fighters[1], this.match.fighters[0]) : kb.rawFor(2)];
    if (this.cfg.mode === 'training') raws[1] = { ...idleRaw(), block: kb.held.has('ArrowDown') || this.match.fighters[1].comboTaken > 0 };
    return raws;
  }

  play() {
    this.kb = new KeyboardReader(window);
    const wake = () => this.sound.wake();
    window.addEventListener('keydown', wake);
    window.addEventListener('pointerdown', wake);
    window.addEventListener('pointerdown', () => { if (this.mode === 'fight' && this.match.phase === 'matchEnd') this.rematch(); });
    this.showSelect();
    let last = performance.now();
    let acc = 0;
    const frame = (now) => {
      acc += Math.min(100, now - last);
      last = now;
      while (acc >= STEP_MS) {
        acc -= STEP_MS;
        this.update();
        this.kb.endFrame();
      }
      this.renderNow();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  update() {
    if (this.mode === 'select') { this.tick++; this.select.handleKeys(this.kb); return; }
    const kb = this.kb;
    if (kb.wasPressed('Escape')) { this.showSelect(); return; }
    if (kb.wasPressed('KeyP')) this.paused = !this.paused;
    if (this.paused) return;
    if (this.match.phase === 'matchEnd' && kb.wasPressed('Enter')) { this.rematch(); return; }
    const events = this.stepSim(this.readInputs());
    this.sound.play(events);
  }

  rematch() {
    this.match.rematch();
    this.hud.setup(this.match, this.cfg.mode);
  }
}

const app = new FightApp();
window.__app = app;
const params = new URLSearchParams(location.search);
if (params.get('shot')) runShot(app, params.get('shot'), Number(params.get('seed') || 1));
else app.play();
