// Training mode overlay: hurtboxes (green) and live hitboxes (red) drawn in the scene, plus a frame-data panel that
// shows the last move's startup / active / recovery as a frame strip, its damage, reach and advantage on block.

import * as THREE from 'three';
import { hurtbox, hitbox } from './hitDetection.js';
import { blockAdvantage } from './frameData.js';

// Each box is a bright translucent fill plus four thick edge bars (WebGL lines are always 1 px, too thin to read).
const EDGE = 0.06;
function rectLine(color) {
  const edgeMat = new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.95, fog: false });
  const line = new THREE.Group();
  const bars = [0, 1, 2, 3].map(() => { const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), edgeMat); b.renderOrder = 10; line.add(b); return b; });
  line.userData.bars = bars;
  const fillMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthTest: false, fog: false }));
  fillMesh.renderOrder = 9;
  return { line, fillMesh };
}

function setRect(r, b, z) {
  const [bottom, top, left, right] = r.line.userData.bars;
  const w = Math.max(0.01, b.x1 - b.x0), h = Math.max(0.01, b.y1 - b.y0);
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  bottom.position.set(cx, b.y0, z); bottom.scale.set(w + EDGE, EDGE, 1);
  top.position.set(cx, b.y1, z); top.scale.set(w + EDGE, EDGE, 1);
  left.position.set(b.x0, cy, z); left.scale.set(EDGE, h + EDGE, 1);
  right.position.set(b.x1, cy, z); right.scale.set(EDGE, h + EDGE, 1);
  r.fillMesh.position.set(cx, cy, z);
  r.fillMesh.scale.set(w, h, 1);
}

export class TrainingOverlay {
  constructor(scene, panelRoot) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.hurt = [rectLine(0x3cff7a), rectLine(0x3cff7a)];
    this.hit = [rectLine(0xff3355), rectLine(0xff3355)];
    for (const r of [...this.hurt, ...this.hit]) { this.group.add(r.line); this.group.add(r.fillMesh); }
    this.panel = panelRoot;
    this.lastMove = [null, null];
    this.lastFrame = [0, 0];
    this.enabled = false;
  }

  setEnabled(on) {
    this.enabled = !!on;
    this.group.visible = this.enabled;
    this.panel.style.display = this.enabled ? 'block' : 'none';
  }

  update(match) {
    if (!this.enabled) return;
    match.fighters.forEach((f, i) => {
      setRect(this.hurt[i], hurtbox(f), 1.0);
      const hb = hitbox(f);
      this.hit[i].line.visible = !!hb; this.hit[i].fillMesh.visible = !!hb;
      if (hb) setRect(this.hit[i], hb, 1.05);
      if (f.attack) { this.lastMove[i] = f.attack.move; this.lastFrame[i] = f.attack.frame; }
    });
    this.panel.innerHTML = [0, 1].map((i) => this.moveCard(match.fighters[i], this.lastMove[i], this.lastFrame[i])).join('') +
      '<div class="fd-legend"><b class="g">■</b> hurtbox &nbsp;<b class="r">■</b> hitbox &nbsp;·&nbsp; strip: <b class="su">startup</b> <b class="ac">active</b> <b class="re">recovery</b></div>';
  }

  moveCard(f, m, frame) {
    if (!m) return `<div class="fd-card"><div class="fd-name">${f.def.name}</div><div class="fd-row">— no move yet —</div></div>`;
    const total = m.startup + m.active + m.recovery;
    let strip = '';
    for (let k = 0; k < total; k++) {
      const cls = k < m.startup ? 'su' : k < m.startup + m.active ? 'ac' : 're';
      strip += `<i class="${cls}${k === frame ? ' now' : ''}"></i>`;
    }
    const adv = blockAdvantage(m);
    return `<div class="fd-card"><div class="fd-name">${f.def.name} · ${m.name}</div>` +
      `<div class="fd-strip">${strip}</div>` +
      `<div class="fd-row"><span>STARTUP <b>${m.startup}f</b></span><span>ACTIVE <b>${m.active}f</b></span><span>RECOVERY <b>${m.recovery}f</b></span></div>` +
      `<div class="fd-big"><span>REACH<b>${m.reach.toFixed(2)}m</b></span><span>ON BLOCK<b class="${adv >= 0 ? 'plus' : 'minus'}">${adv >= 0 ? '+' : ''}${adv}</b></span><span>DMG<b>${m.dmg}</b></span></div></div>`;
  }
}
