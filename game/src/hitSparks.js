// Impact effects in 3D: a star flash, an expanding shock ring and flying shards on a hit; a blue hexagon guard and
// small sparks on a block; and the reach arc, a crescent that sweeps out to the exact edge of an attack's hitbox.
// Everything advances per simulation tick, so a screenshot scene always renders the same frame.

import * as THREE from 'three';
import { hitbox } from './hitDetection.js';

function starShape(points, outer, inner) {
  const s = new THREE.Shape();
  for (let i = 0; i <= points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = (i / (points * 2)) * Math.PI * 2;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(s);
}

const additive = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

export class HitSparks {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    this.starGeo = starShape(9, 1, 0.32);
    this.ringGeo = new THREE.RingGeometry(0.8, 1, 32);
    this.hexGeo = new THREE.RingGeometry(0.75, 1, 6);
    this.shardGeo = new THREE.TetrahedronGeometry(0.09, 0);
    this.arcs = [];
    this.scale = 1; // overall spark size; kept compact so the flash marks the contact point without hiding faces
  }

  add(mesh, life, update) {
    this.scene.add(mesh);
    this.items.push({ mesh, life, age: 0, update });
  }

  hit(x, y, color, big, rng) {
    const z = 0.9;
    const k = this.scale;
    const size = (big ? 0.34 : 0.26) * k;
    const core = new THREE.Mesh(this.starGeo, additive(0xffffff));
    core.position.set(x, y, z + 0.02);
    core.rotation.z = rng() * Math.PI;
    this.add(core, big ? 10 : 7, (m, t) => { m.scale.setScalar(size * (0.5 + 0.6 * t)); m.material.opacity = 1 - t; });
    const star = new THREE.Mesh(this.starGeo, additive(color));
    star.position.set(x, y, z);
    star.rotation.z = rng() * Math.PI;
    this.add(star, big ? 16 : 10, (m, t) => { m.scale.setScalar(size * (0.9 + t * 1.3)); m.material.opacity = 1 - t; m.rotation.z += 0.03; });
    const ring = new THREE.Mesh(this.ringGeo, additive(color));
    ring.position.set(x, y, z - 0.02);
    this.add(ring, 18, (m, t) => { m.scale.setScalar(k * (0.2 + t * (big ? 0.7 : 0.5))); m.material.opacity = 0.9 * (1 - t); });
    const n = big ? 16 : 9;
    for (let i = 0; i < n; i++) {
      const s = new THREE.Mesh(this.shardGeo, additive(i % 3 ? color : 0xffffff));
      const a = rng() * Math.PI * 2;
      const sp = (0.03 + rng() * (big ? 0.06 : 0.04)) * k;
      const v = { x: Math.cos(a) * sp, y: Math.sin(a) * sp + 0.03, z: (rng() - 0.5) * 0.08 };
      s.position.set(x, y, z);
      s.scale.set(0.7 * k, (2 + rng() * 2) * k, 0.7 * k);
      s.rotation.z = a - Math.PI / 2;
      this.add(s, 18 + Math.floor(rng() * 10), (m, t) => { m.position.x += v.x; m.position.y += v.y; m.position.z += v.z; v.y -= 0.006; m.material.opacity = 1 - t; });
    }
  }

  block(x, y, facing) {
    const hex = new THREE.Mesh(this.hexGeo, additive(0x5ad0ff));
    hex.position.set(x, y, 0.9);
    hex.rotation.z = Math.PI / 6;
    this.add(hex, 16, (m, t) => { m.scale.setScalar(0.42 + t * 0.32); m.material.opacity = 1 - t; });
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.75, 6), additive(0x2a7aff, 0.4));
    inner.position.set(x, y, 0.88);
    inner.rotation.z = Math.PI / 6;
    this.add(inner, 12, (m, t) => { m.scale.setScalar(0.42 + t * 0.32); m.material.opacity = 0.4 * (1 - t); });
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Mesh(this.shardGeo, additive(0xbff0ff));
      const a = (i / 8) * Math.PI - Math.PI / 2;
      const v = { x: -facing * Math.cos(a) * 0.09, y: Math.sin(a) * 0.09 };
      s.position.set(x, y, 0.9);
      this.add(s, 14, (m, t) => { m.position.x += v.x; m.position.y += v.y; m.material.opacity = 1 - t; });
    }
  }

  // Per-fighter crescent showing the attack's reach while it is about to hit or hitting.
  updateArc(f, color) {
    let arc = this.arcs[f.side];
    if (!arc) {
      arc = new THREE.Mesh(new THREE.RingGeometry(0.62, 1, 28, 1, -Math.PI * 0.42, Math.PI * 0.84), additive(color, 0.6));
      this.scene.add(arc);
      this.arcs[f.side] = arc;
    }
    const a = f.attack;
    const hb = hitbox(f);
    if (!a || (!hb && !(a.frame >= a.move.startup - 3 && a.frame < a.move.startup))) { arc.visible = false; return; }
    const m = a.move;
    const cy = f.y + (m.lo + m.hi) / 2;
    const span = Math.abs(m.reach - m.from);
    arc.visible = true;
    arc.position.set(f.x + f.facing * m.from, cy, 0.7);
    arc.scale.set(f.facing * span, Math.max(0.5, (m.hi - m.lo) * 0.9 + 0.3), 1);
    arc.material.opacity = hb ? 0.24 : 0.12;
  }

  tick() {
    for (const it of this.items) {
      it.age++;
      it.update(it.mesh, Math.min(1, it.age / it.life));
    }
    const dead = this.items.filter((it) => it.age >= it.life);
    for (const it of dead) { this.scene.remove(it.mesh); it.mesh.material.dispose(); }
    this.items = this.items.filter((it) => it.age < it.life);
  }

  // Drop every effect older than maxAge ticks (screenshot scenes keep only the latest impact).
  clearOlderThan(maxAge) {
    for (const it of this.items) if (it.age > maxAge) it.age = it.life;
    for (const it of this.items.filter((x) => x.age >= x.life)) { this.scene.remove(it.mesh); it.mesh.material.dispose(); }
    this.items = this.items.filter((it) => it.age < it.life);
  }
}
