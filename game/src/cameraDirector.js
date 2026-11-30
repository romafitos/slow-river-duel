// Side-view camera, slightly raised, that keeps both fighters large in frame: it centres on their midpoint, pulls back
// as they separate, and adds a decaying screen shake on heavy hits and knockouts.
// `framing` lets a scene (screenshots, the K.O. close-up) tighten the shot: zoom, camera height, look height and a
// sideways orbit offset that turns the straight side view into a slight three-quarter view with depth.

import * as THREE from 'three';

export const DEFAULT_FRAMING = { zoom: 1, minDist: 7.6, height: 0, lookLift: 0, orbit: 0, pan: 0 };

export class CameraDirector {
  constructor(camera) {
    this.camera = camera;
    this.pos = new THREE.Vector3(0, 2.4, 9);
    this.look = new THREE.Vector3(0, 1.4, 0);
    this.framing = { ...DEFAULT_FRAMING };
  }

  setFraming(opts) { this.framing = { ...DEFAULT_FRAMING, ...(opts || {}) }; }

  // snap = true jumps straight to the target (used by screenshot scenes and round starts).
  update(fighters, shake, tick, snap = false) {
    const [a, b] = fighters;
    const fr = this.framing;
    const mid = (a.x + b.x) / 2 + fr.pan;
    const gap = Math.abs(a.x - b.x);
    const tall = Math.max(a.def.body.height, b.def.body.height);
    const dist = Math.max(fr.minDist, gap * 0.95 + 4.6 + tall * 0.8) / fr.zoom;
    const target = new THREE.Vector3(mid + fr.orbit, 1.15 + tall * 0.42 + dist * 0.07 + fr.height, dist);
    const look = new THREE.Vector3(mid, 0.55 + tall * 0.34 + Math.max(a.y, b.y) * 0.3 + fr.lookLift, 0);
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
