// Side-view camera, slightly raised, that keeps both fighters large in frame: it centres on their midpoint, pulls back
// as they separate, and adds a decaying screen shake on heavy hits and knockouts.

import * as THREE from 'three';

export class CameraDirector {
  constructor(camera) {
    this.camera = camera;
    this.pos = new THREE.Vector3(0, 2.4, 9);
    this.look = new THREE.Vector3(0, 1.4, 0);
    this.zoom = 1;
  }

  // snap = true jumps straight to the target (used by screenshot scenes and round starts).
  update(fighters, shake, tick, snap = false) {
    const [a, b] = fighters;
    const mid = (a.x + b.x) / 2;
    const gap = Math.abs(a.x - b.x);
    const tall = Math.max(a.def.body.height, b.def.body.height);
    const dist = Math.max(7.6, gap * 0.95 + 4.6 + tall * 0.8) / this.zoom;
    const target = new THREE.Vector3(mid, 1.15 + tall * 0.42 + dist * 0.07, dist);
    const look = new THREE.Vector3(mid, 0.55 + tall * 0.34 + Math.max(a.y, b.y) * 0.3, 0);
    const k = snap ? 1 : 0.12;
    this.pos.lerp(target, k);
    this.look.lerp(look, k);
    this.camera.position.copy(this.pos);
    if (shake > 0) {
      this.camera.position.x += Math.sin(tick * 2.7) * shake * 0.5;
      this.camera.position.y += Math.cos(tick * 3.3) * shake * 0.35;
    }
    this.camera.lookAt(this.look);
  }
}
