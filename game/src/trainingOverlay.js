// Training mode overlay: hurtboxes (green) and live hitboxes (red) drawn in the scene, plus a frame-data panel that
// shows the last move's startup / active / recovery as a frame strip, its damage, reach and advantage on block.

import * as THREE from 'three';
import { hurtbox, hitbox } from './hitDetection.js';
import { blockAdvantage } from './frameData.js';

function rectLine(color) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(15), 3));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true, fog: false }));
  line.renderOrder = 10;
  const fillMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, depthTest: false, fog: false }));
  fillMesh.renderOrder = 9;
  return { line, fillMesh };
}

function setRect(r, b, z) {
  const p = r.line.geometry.attributes.position;
  const pts = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1], [b.x0, b.y0]];
  pts.forEach(([x, y], i) => p.setXYZ(i, x, y, z));
  p.needsUpdate = true;
  r.fillMesh.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, z);
  r.fillMesh.scale.set(Math.max(0.01, b.x1 - b.x0), Math.max(0.01, b.y1 - b.y0), 1);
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
      `<div class="fd-row"><span>DMG <b>${m.dmg}</b></span><span>REACH <b>${m.reach.toFixed(2)}m</b></span><span>ON BLOCK <b class="${adv >= 0 ? 'plus' : 'minus'}">${adv >= 0 ? '+' : ''}${adv}</b></span></div></div>`;
  }
}
