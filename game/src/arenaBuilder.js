// The three stages: a night lantern dojo courtyard, a sunset riverbank and a snowy mountain bridge.
// Every stage keeps its floor and backdrop darker and less saturated than the fighters, so the stage never hides them.
// Returns the group plus the lantern positions (for point lights) and an animate(tick) for living details.

import * as THREE from 'three';

export const ARENAS = [
  { id: 'dojo', name: 'Lantern Dojo', note: 'Night courtyard, warm lanterns', sky: [0x0b1030, 0x2a1d4a], fog: 0x1a1430, fogNear: 14, fogFar: 40, css: 'linear-gradient(180deg,#0b1030,#3a2050 60%,#6b3a1c)' },
  { id: 'river', name: 'Sunset River', note: 'Riverbank at golden hour', sky: [0x3a2a6e, 0xff8a3c], fog: 0x9a5a5a, fogNear: 16, fogFar: 46, css: 'linear-gradient(180deg,#3a2a6e,#ff8a3c 70%,#3d5a3a)' },
  { id: 'bridge', name: 'Snow Bridge', note: 'Rope bridge over a gorge', sky: [0x5a7bb0, 0xd8e6f5], fog: 0xb8cbe0, fogNear: 14, fogFar: 42, css: 'linear-gradient(180deg,#5a7bb0,#d8e6f5 70%,#6b5040)' },
];

const flat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, flatShading: true, roughness: 0.85 }, o));

function box(parent, w, h, d, material, x, y, z, receive = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function skyDome(top, bottom) {
  const geo = new THREE.SphereGeometry(80, 24, 12);
  const colors = [];
  const ct = new THREE.Color(top), cb = new THREE.Color(bottom), tmp = new THREE.Color();
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, (pos.getY(i) + 5) / 45));
    tmp.copy(cb).lerp(ct, t);
    colors.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
}

export function buildArena(id, rng) {
  const def = ARENAS.find((a) => a.id === id) || ARENAS[0];
  const g = new THREE.Group();
  g.add(skyDome(def.sky[0], def.sky[1]));
  const lanterns = [];
  const movers = [];
  if (def.id === 'dojo') buildDojo(g, lanterns, movers, rng);
  else if (def.id === 'river') buildRiver(g, lanterns, movers, rng);
  else buildBridge(g, lanterns, movers, rng);
  return { group: g, def, lanterns, animate: (tick) => { for (const m of movers) m(tick); } };
}

function lantern(g, lanterns, movers, x, y, z, color = 0xff9a3a) {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.55, 8), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.6, flatShading: true }));
  holder.add(body);
  const capM = flat(0x2a1a10);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.1, 8), capM); cap.position.y = 0.32; holder.add(cap);
  const cap2 = cap.clone(); cap2.position.y = -0.32; cap2.rotation.x = Math.PI; holder.add(cap2);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 4), capM); cord.position.y = 0.95; holder.add(cord);
  g.add(holder);
  lanterns.push({ x, y, z, color });
  const phase = x * 1.7;
  movers.push((t) => { holder.rotation.z = Math.sin(t * 0.03 + phase) * 0.06; });
}

function buildDojo(g, lanterns, movers, rng) {
  const plank = flat(0x5a3a26);
  const plank2 = flat(0x4a2e1e);
  for (let i = -10; i <= 10; i++) box(g, 1.2, 0.2, 9, i % 2 ? plank : plank2, i * 1.2, -0.1, -1.5);
  // Painted fighting circle on the floor boards.
  const ring = new THREE.Mesh(new THREE.RingGeometry(4.6, 4.8, 48), new THREE.MeshBasicMaterial({ color: 0xc98a3a, transparent: true, opacity: 0.35 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; ring.scale.set(1.6, 0.5, 1); g.add(ring);
  const wall = flat(0x3a2c4c);
  box(g, 34, 6, 0.4, wall, 0, 3, -6.4);
  // Paper screens glow softly; kept dimmer than the fighters so the backdrop never competes with them.
  const paper = new THREE.MeshStandardMaterial({ color: 0xc49860, emissive: 0xff9a40, emissiveIntensity: 0.3, flatShading: true });
  for (let i = -3; i <= 3; i++) box(g, 2.6, 2.6, 0.1, paper, i * 4, 2.6, -6.15, false);
  const wood = flat(0x6a2418);
  for (let i = -4; i <= 4; i++) box(g, 0.45, 6.5, 0.45, wood, i * 4 - 2, 3.1, -5.9);
  const roof = flat(0x1a1428);
  const eave = box(g, 36, 0.5, 3, roof, 0, 6.3, -5.4); eave.rotation.x = 0.25;
  box(g, 36, 0.25, 0.5, wood, 0, 5.8, -4.0);
  for (const x of [-7.5, -3.8, 0, 3.8, 7.5]) lantern(g, lanterns, movers, x, 3.9, -3.6);
  // Background moon and far rooftops.
  const moon = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), new THREE.MeshBasicMaterial({ color: 0xfff1c8, fog: false }));
  moon.position.set(9, 14, -40); g.add(moon);
  for (let i = 0; i < 8; i++) {
    const r = box(g, 5 + rng() * 4, 2 + rng() * 2, 2, flat(0x141026), -24 + i * 7, 7.5, -16 - rng() * 4, false);
    r.rotation.z = (rng() - 0.5) * 0.05;
  }
  // Weapon rack and drums at the sides, outside the fighting zone.
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1, 12), flat(0x8a2a1a));
  drum.position.set(-8.6, 0.5, -3.4); drum.castShadow = true; g.add(drum);
  const drum2 = drum.clone(); drum2.position.set(8.8, 0.5, -3.2); g.add(drum2);
}

function buildRiver(g, lanterns, movers, rng) {
  const sand = flat(0xb08a5a);
  const grass = flat(0x4a6a34);
  box(g, 40, 0.3, 6, sand, 0, -0.15, -0.5);
  box(g, 40, 0.3, 4, grass, 0, -0.12, 3.4);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(90, 30, 30, 10), new THREE.MeshStandardMaterial({ color: 0x2a4a8a, emissive: 0x6a3a40, emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.4, flatShading: true }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, -0.25, -18); water.receiveShadow = true; g.add(water);
  const wp = water.geometry.attributes.position;
  const base = Float32Array.from(wp.array);
  movers.push((t) => {
    for (let i = 0; i < wp.count; i++) wp.setZ(i, base[i * 3 + 2] + Math.sin(base[i * 3] * 0.5 + t * 0.05) * 0.12 + Math.cos(base[i * 3 + 1] * 0.7 + t * 0.04) * 0.1);
    wp.needsUpdate = true;
  });
  const sun = new THREE.Mesh(new THREE.CircleGeometry(4, 28), new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false }));
  sun.position.set(-6, 6, -60); g.add(sun);
  const hill = flat(0x5a3a5a);
  for (let i = 0; i < 9; i++) {
    const h = new THREE.Mesh(new THREE.ConeGeometry(6 + rng() * 5, 5 + rng() * 6, 6), hill);
    h.position.set(-40 + i * 10, 1.5, -40 - rng() * 6); g.add(h);
  }
  const reedM = flat(0x6a7a30);
  for (let i = 0; i < 70; i++) {
    const x = -16 + rng() * 32;
    if (Math.abs(x) < 7.5 && rng() < 0.85) continue;
    const r = new THREE.Mesh(new THREE.ConeGeometry(0.05, 1.2 + rng() * 1.4, 3), reedM);
    r.position.set(x, 0.6, -3.2 - rng() * 1.5); r.rotation.z = (rng() - 0.5) * 0.3; g.add(r);
  }
  const stone = flat(0x6a6070);
  for (const [x, z, s] of [[-9, -2, 1.2], [9.5, -2.5, 1.5], [-11, 1, 0.8], [11, 0.5, 0.9]]) {
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), stone); st.position.set(x, s * 0.4, z); st.castShadow = true; g.add(st);
  }
  for (const x of [-6, 6]) {
    const post = box(g, 0.2, 2.6, 0.2, flat(0x3a2418), x * 1.45, 1.3, -3.6);
    post.castShadow = true;
    lantern(g, lanterns, movers, x * 1.45, 2.9, -3.6, 0xffc060);
  }
}

function buildBridge(g, lanterns, movers, rng) {
  const plankA = flat(0x7a5a40), plankB = flat(0x6a4a32);
  for (let i = -20; i <= 20; i++) box(g, 0.48, 0.18, 3.2, i % 2 ? plankA : plankB, i * 0.5, -0.09, 0);
  const rope = flat(0xc8a878);
  // Only the far hand-rope: a near rail would cross in front of the fighters.
  for (const z of [-1.7]) {
    box(g, 22, 0.06, 0.06, rope, 0, 1.0, z, false);
    for (let i = -10; i <= 10; i += 2.5) box(g, 0.14, 1.1, 0.14, flat(0x4a3424), i, 0.5, z);
  }
  const snowM = flat(0xf2f6fb, { roughness: 1 });
  const rockM = flat(0x55607a);
  for (let i = 0; i < 12; i++) {
    const h = 10 + rng() * 14;
    const m = new THREE.Mesh(new THREE.ConeGeometry(6 + rng() * 6, h, 6), rockM);
    m.position.set(-55 + i * 10, h / 2 - 6, -34 - rng() * 10); g.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.6, h * 0.35, 6), snowM);
    cap.position.set(m.position.x, m.position.y + h * 0.33, m.position.z + 0.5); g.add(cap);
  }
  for (const side of [-1, 1]) {
    const cliff = box(g, 12, 9, 10, rockM, side * 17, -4.4, -2);
    const top = box(g, 12, 0.6, 10, snowM, side * 17, 0.25, -2);
    cliff.castShadow = false; top.receiveShadow = true;
    for (let i = 0; i < 4; i++) {
      const pine = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3, 6), flat(0x1f4a3a));
      pine.position.set(side * (13 + i * 1.6), 2.0, -4 - rng() * 3); pine.castShadow = true; g.add(pine);
    }
  }
  // Drifting snow.
  const n = 380;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = -18 + rng() * 36; pos[i * 3 + 1] = rng() * 12; pos[i * 3 + 2] = -10 + rng() * 14; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const snow = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09 }));
  g.add(snow);
  movers.push((t) => {
    for (let i = 0; i < n; i++) {
      let y = pos[i * 3 + 1] - 0.025;
      if (y < -1) y += 13;
      pos[i * 3 + 1] = y;
      pos[i * 3] += Math.sin(t * 0.02 + i) * 0.004;
    }
    geo.attributes.position.needsUpdate = true;
  });
  for (const x of [-10.2, 10.2]) lantern(g, lanterns, movers, x, 1.9, 1.7, 0xff8a40);
}
