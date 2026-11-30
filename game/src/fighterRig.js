// Low-poly 3D fighters built from three.js primitives on one shared rig (hips, torso, neck, head, two arms, two legs),
// with species parts per fighter (beak and crest, horn and armour, ears and brush tail, face disc and curled tail).
// poseFighter() turns the simulation state (idle, walk, attack phase, hitstun, block, knockdown) into joint angles.

import * as THREE from 'three';

const mats = new Map();
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial(Object.assign({ color, flatShading: true, roughness: 0.55, metalness: 0.05 }, opts)));
  return mats.get(key);
}

function part(geo, material, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = false;
  parent.add(m);
  return m;
}

function pivot(parent, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

// A limb segment hanging down from its pivot.
function segment(parent, len, w, material, taper = 0.85) {
  const geo = new THREE.CylinderGeometry(w * taper, w, len, 8);
  const m = part(geo, material, parent, 0, -len / 2, 0);
  return m;
}

const NECK = { heron: 0.62, rhino: 0.04, fox: 0.1, macaque: 0.06 };

export function buildFighterModel(def) {
  const b = def.body;
  const c = def.colors;
  // Skin is never shared, so a hit flash lights only the fighter who was hit (even in a mirror match).
  const skin = new THREE.MeshStandardMaterial({ color: c.body, flatShading: true, roughness: 0.55, metalness: 0.05, emissive: c.body, emissiveIntensity: 0.12 });
  const trim = mat(c.trim, { emissive: c.trim, emissiveIntensity: 0.35 });
  const dark = mat(c.dark);
  const accent = mat(c.beak, { emissive: c.beak, emissiveIntensity: 0.2 });
  const eye = mat(c.eye, { emissive: 0xffffff, emissiveIntensity: def.id === 'rhino' ? 0.6 : 0.05 });

  const root = new THREE.Group();
  const body = pivot(root, 0, 0, 0);
  const hips = pivot(body, 0, b.legLen, 0);
  const torso = pivot(hips, 0, 0, 0);
  // Rounded capsule torso (not a box), so the fighters read as characters rather than robots.
  const tg = new THREE.CapsuleGeometry(0.5, 1, 4, 10);
  part(tg, skin, torso, 0, b.torsoH / 2, 0).scale.set(b.torsoW * 1.05, b.torsoH / 2, b.torsoD * 1.05);
  // Sash or belt in the trim colour, so each fighter reads by colour even at thumbnail size.
  part(new THREE.CylinderGeometry(0.5, 0.5, 1, 14), trim, torso, 0, b.torsoH * 0.16, 0).scale.set(b.torsoW * 1.0, b.torsoH * 0.14, b.torsoD * 1.0);
  if (def.id !== 'heron') part(new THREE.BoxGeometry(b.torsoW * 0.5, b.torsoH * 0.5, b.torsoD * 1.06), trim, torso, b.torsoW * 0.05, b.torsoH * 0.6, 0).scale.set(0.35, 1, 1);

  const neck = pivot(torso, b.torsoW * 0.15, b.torsoH, 0);
  const nl = NECK[def.id];
  if (def.id === 'heron') {
    // The heron's long S-curved neck, so the head stands clear above the shoulders.
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(-0.08, nl * 0.32, 0), new THREE.Vector3(0.09, nl * 0.68, 0), new THREE.Vector3(0.02, nl + 0.04, 0)]);
    part(new THREE.TubeGeometry(curve, 14, 0.07, 7, false), skin, neck, 0, 0, 0);
  } else if (nl > 0.08) part(new THREE.CylinderGeometry(0.06, 0.08, nl, 6), skin, neck, 0, nl / 2, 0);
  const head = pivot(neck, 0, nl + b.headR * (def.id === 'heron' ? 0.55 : 0.8), 0);
  const hg = new THREE.IcosahedronGeometry(b.headR, 2);
  const skull = part(hg, skin, head, 0, 0, 0);
  // Big readable eyes: a white ring with a bold pupil on each side of the head.
  const white = mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.25 });
  for (const z of [1, -1]) {
    part(new THREE.SphereGeometry(b.headR * 0.3, 10, 8), white, head, b.headR * 0.5, b.headR * 0.22, z * b.headR * 0.6);
    part(new THREE.SphereGeometry(b.headR * 0.2, 8, 6), eye, head, b.headR * 0.6, b.headR * 0.22, z * b.headR * 0.76);
  }
  buildSpeciesParts(def, head, torso, hips, { skin, trim, dark, accent, skull });

  const arms = [];
  const legs = [];
  for (const side of [1, -1]) {
    const z = side * (b.torsoD / 2 + b.armW * 0.9);
    const shoulder = pivot(torso, 0, b.torsoH * 0.9, z);
    segment(shoulder, b.armLen * 0.5, b.armW, def.id === 'heron' ? trim : skin);
    const elbow = pivot(shoulder, 0, -b.armLen * 0.5, 0);
    segment(elbow, b.armLen * 0.5, b.armW * 0.9, skin);
    part(new THREE.BoxGeometry(b.armW * 2.1, b.armW * 0.6, b.armW * 2.1), trim, elbow, 0, -b.armLen * 0.18, 0);
    const fist = part(new THREE.IcosahedronGeometry(b.armW * 1.25, 1), def.id === 'heron' ? skin : dark, elbow, 0, -b.armLen * 0.5, 0);
    if (def.id === 'heron') {
      // Wing feathers trail from the heron's arms.
      const feather = part(new THREE.BoxGeometry(0.05, b.armLen * 0.9, 0.34), skin, shoulder, -0.12, -b.armLen * 0.45, 0);
      feather.rotation.z = -0.15;
    }
    arms.push({ shoulder, elbow, fist });
    const lz = side * b.torsoW * 0.28;
    const hip = pivot(hips, 0, 0, lz * (def.id === 'rhino' ? 1.3 : 1));
    segment(hip, b.legLen * 0.52, b.legW, def.id === 'heron' ? accent : skin);
    const knee = pivot(hip, 0, -b.legLen * 0.5, 0);
    segment(knee, b.legLen * 0.5, b.legW * 0.85, def.id === 'heron' ? accent : dark);
    const foot = part(new THREE.BoxGeometry(b.legW * 3.2, b.legW * 0.8, b.legW * 1.8), def.id === 'heron' ? accent : dark, knee, b.legW, -b.legLen * 0.5, 0);
    legs.push({ hip, knee, foot });
  }
  root.traverse((o) => { if (o.isMesh) o.userData.baseEmissive = o.material.emissiveIntensity; });
  addOutlines(root, def.colors.rim);
  return { root, body, hips, torso, neck, head, arms, legs, def, skin, trim, glow: buildGlow(def, root) };
}

// Inverted-hull outline: every body part gets a slightly inflated back-face copy in the fighter's rim colour, so the
// silhouette stays crisp against any stage (a bright line on the night dojo, a dark one on the snow).
const hullMats = new Map();
function addOutlines(root, color) {
  if (!hullMats.has(color)) hullMats.set(color, new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: false }));
  const material = hullMats.get(color);
  const meshes = [];
  root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  for (const m of meshes) {
    const geo = m.geometry.clone();
    const p = geo.attributes.position;
    const n = geo.attributes.normal;
    const t = 0.028;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * t, p.getY(i) + n.getY(i) * t, p.getZ(i) + n.getZ(i) * t);
    const hull = new THREE.Mesh(geo, material);
    hull.castShadow = false;
    hull.userData.outline = true;
    m.add(hull);
  }
}

function buildGlow(def, root) {
  // A soft ground ring in the fighter's colour; it flares while the super meter is full.
  const g = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.9, 24), new THREE.MeshBasicMaterial({ color: def.colors.trim, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
  g.rotation.x = -Math.PI / 2;
  g.position.y = 0.02;
  g.scale.setScalar(def.hurt.w * 1.1);
  root.add(g);
  return g;
}

function buildSpeciesParts(def, head, torso, hips, m) {
  const r = def.body.headR;
  if (def.id === 'heron') {
    // Long dagger beak (upper and lower mandible, slightly open), black crown cap and a trailing three-plume crest.
    const beak = part(new THREE.ConeGeometry(r * 0.38, r * 3.3, 8), m.accent, head, r * 2.45, r * 0.02, 0);
    beak.rotation.z = -Math.PI / 2;
    const jaw = part(new THREE.ConeGeometry(r * 0.2, r * 2.7, 6), m.accent, head, r * 2.1, -r * 0.26, 0);
    jaw.rotation.z = -Math.PI / 2 - 0.1;
    part(new THREE.SphereGeometry(r * 0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.3), m.dark, head, -r * 0.35, r * 0.5, 0).scale.set(1.3, 1, 0.9);
    for (const [len, tilt, y] of [[r * 3.4, 0.35, 0.45], [r * 2.6, 0.6, 0.3], [r * 1.9, 0.85, 0.15]]) {
      const plume = part(new THREE.ConeGeometry(r * 0.12, len, 5), m.dark, head, -r * 0.9 - len * 0.42, r * y, 0);
      plume.rotation.z = Math.PI / 2 + tilt;
    }
    m.skull.scale.set(1.2, 0.92, 0.85);
    // Teal wing panels folded along the white body.
    for (const z of [1, -1]) {
      const wing = part(new THREE.SphereGeometry(1, 12, 8), m.trim, torso, -def.body.torsoW * 0.22, def.body.torsoH * 0.5, z * (def.body.torsoD * 0.5 + 0.02));
      wing.scale.set(def.body.torsoW * 0.45, def.body.torsoH * 0.3, 0.05);
      wing.rotation.z = 0.35;
    }
    const tail = part(new THREE.ConeGeometry(0.16, 0.6, 6), m.skin, hips, -0.32, 0.1, 0);
    tail.rotation.z = Math.PI / 2 + 0.6;
  } else if (def.id === 'rhino') {
    m.skull.scale.set(1.4, 0.95, 0.95);
    // Big pale nose horn plus a small second horn, set on the snout so the silhouette reads from any angle.
    const horn = part(new THREE.ConeGeometry(r * 0.4, r * 2.1, 8), m.accent, head, r * 1.38, r * 0.62, 0);
    horn.rotation.z = -0.42;
    const horn2 = part(new THREE.ConeGeometry(r * 0.22, r * 0.8, 7), m.accent, head, r * 0.72, r * 0.8, 0);
    horn2.rotation.z = -0.3;
    // Snout block rounding the muzzle forward under the horn.
    part(new THREE.SphereGeometry(r * 0.62, 10, 8), m.skin, head, r * 0.95, -r * 0.12, 0).scale.set(1.1, 0.85, 0.95);
    for (const z of [1, -1]) {
      const ear = part(new THREE.ConeGeometry(r * 0.2, r * 0.55, 6), m.skin, head, -r * 0.45, r * 0.95, z * r * 0.5);
      ear.rotation.x = z * 0.35;
    }
    // Red shoulder armour plates.
    for (const z of [1, -1]) {
      const pad = part(new THREE.BoxGeometry(0.5, 0.18, 0.42), m.trim, torso, 0, def.body.torsoH * 1.0, z * (def.body.torsoD / 2 + 0.12));
      pad.rotation.x = z * 0.35;
    }
  } else if (def.id === 'fox') {
    const snout = part(new THREE.ConeGeometry(r * 0.5, r * 1.4, 5), m.skin, head, r * 1.05, -r * 0.15, 0);
    snout.rotation.z = -Math.PI / 2;
    part(new THREE.SphereGeometry(r * 0.14, 5, 4), m.accent, head, r * 1.75, -r * 0.12, 0);
    for (const z of [1, -1]) part(new THREE.ConeGeometry(r * 0.3, r * 1.0, 4), m.dark, head, -r * 0.1, r * 1.1, z * r * 0.48);
    const tail = part(new THREE.ConeGeometry(0.26, 1.1, 6), m.skin, hips, -0.62, 0.12, 0);
    tail.rotation.z = Math.PI / 2 + 0.75;
    const tip = part(new THREE.ConeGeometry(0.17, 0.36, 6), m.trim, tail, 0, -0.5, 0);
    tip.rotation.z = Math.PI;
    part(new THREE.BoxGeometry(def.body.torsoW * 0.7, def.body.torsoH * 0.55, def.body.torsoD * 1.04), m.trim, torso, 0.06, def.body.torsoH * 0.55, 0);
  } else {
    part(new THREE.CylinderGeometry(r * 0.7, r * 0.7, 0.06, 10), m.accent, head, r * 0.72, -r * 0.05, 0).rotation.z = Math.PI / 2;
    for (const z of [1, -1]) part(new THREE.SphereGeometry(r * 0.3, 6, 4), m.accent, head, -r * 0.05, r * 0.15, z * r * 1.0);
    const crown = part(new THREE.TorusGeometry(r * 0.75, r * 0.12, 4, 10), m.trim, head, 0, r * 0.55, 0);
    crown.rotation.x = Math.PI / 2;
    const tail = part(new THREE.TorusGeometry(0.42, 0.06, 4, 10, Math.PI * 1.4), m.skin, hips, -0.5, 0.35, 0);
    tail.rotation.z = -0.4;
  }
}

const IDLE = { lean: 0.08, drop: 0, sN: 0.5, eN: 1.5, sF: 0.25, eF: 1.7, hN: 0.28, kN: -0.45, hF: -0.22, kF: -0.35, head: 0, neck: 0, fall: 0, spin: 0, turn: 0 };

const POSES = {
  jab: [{ sN: 0.2, eN: 2.0, lean: 0.02 }, { sN: 1.6, eN: 0.02, lean: 0.2, sF: 0.1 }],
  heavy: [{ sN: -0.9, eN: 1.1, lean: -0.2, sF: 0.8 }, { sN: 1.75, eN: 0, lean: 0.38, sF: -0.6, hN: 0.6, kN: -0.3, hF: -0.55 }],
  uppercut: [{ sN: -0.3, eN: 1.8, lean: 0.25, drop: 0.25 }, { sN: 2.7, eN: 0.25, lean: -0.15, drop: -0.1, sF: -0.4 }],
  kickHigh: [{ hN: 1.3, kN: -1.8, lean: -0.15, sN: 0.8, sF: -0.6 }, { hN: 1.62, kN: 0, lean: -0.4, sN: -0.4, eN: 0.6, sF: -0.9, hF: -0.1 }],
  kickLow: [{ hN: 1.4, kN: -1.6, lean: 0.0 }, { hN: 0.75, kN: -0.05, lean: 0.12, drop: 0.08 }],
  sweep: [{ drop: 0.3, lean: 0.35, hN: 0.6, kN: -1.4, hF: -0.2, kF: -1.8 }, { drop: 0.5, lean: 0.55, hN: 1.5, kN: -0.02, hF: -0.4, kF: -2.1, sN: 1.0, eN: 0.2, sF: 2.4 }],
  beak: [{ lean: -0.1, neck: -0.3 }, { lean: 0.5, neck: 1, sN: -0.8, sF: -1.0, eN: 0.4, eF: 0.4 }],
  beakHeavy: [{ lean: -0.35, neck: -0.6, sN: -1.2, sF: -1.4, eN: 0.3, eF: 0.3 }, { lean: 0.3, neck: 0.55, sN: -1.3, sF: -1.5, eN: 0.35, eF: 0.3, hN: 0.95, kN: -0.25, hF: -1.05, kF: -0.1 }],
  lunge: [{ lean: 0.3, drop: 0.25, neck: -0.2 }, { lean: 1.2, neck: 1.3, sN: -2.6, sF: -2.8, eN: 0, eF: 0, hF: -1.2, kF: -0.2, hN: 0.4 }],
  charge: [{ lean: 0.1, head: 0.3, drop: 0.2 }, { lean: 0.6, head: 0.5, sN: -0.9, sF: -1.1, eN: 0.6, eF: 0.6, hN: 0.8, hF: -0.9, kN: -0.6 }],
  spin: [{ drop: 0.15, lean: 0.25 }, { drop: 0.2, lean: 0.3, sN: 1.4, sF: 1.4, eN: 0.2, eF: 0.2, spin: 1 }],
  dive: [{ drop: 0.35, sN: 3.0, sF: 3.0, eN: 0.2, eF: 0.2 }, { lean: 0.5, sN: 2.0, sF: 1.8, eN: 0, eF: 0, hN: 1.1, kN: -1.4, hF: 0.9, kF: -1.3 }],
  super: [{ drop: 0.3, lean: -0.2, sN: -1.0, sF: -1.2, eN: 1.0, eF: 1.0 }, { lean: 0.35, sN: 1.7, eN: 0, sF: 1.3, eF: 0.4, hN: 0.7, kN: -0.3, hF: -0.7, neck: 1, spin: 0 }],
};

const lerp = (a, b, t) => a + (b - a) * t;
function blend(base, over, t) {
  const out = {};
  for (const k in base) out[k] = lerp(base[k], over[k] !== undefined ? over[k] : base[k], t);
  return out;
}

export function poseFighter(model, f, tick) {
  let p = Object.assign({}, IDLE);
  p.drop = Math.sin(tick * 0.09 + f.side * 2) * 0.03;
  const s = f.state;
  if (f.attack) {
    const a = f.attack;
    const m = a.move;
    const [wind, hit] = POSES[m.pose] || POSES.jab;
    const windP = blend(IDLE, wind, 1);
    const hitP = blend(windP, hit, 1);
    if (a.frame < m.startup) p = blend(IDLE, wind, Math.min(1, (a.frame + 1) / Math.max(1, m.startup - 1)));
    else if (a.frame < m.startup + m.active) {
      p = hitP;
      if (m.pose === 'spin' || (m.pose === 'super' && f.def.id === 'fox')) p.spin = (a.frame - m.startup) * 0.7;
      if (m.hits > 1 && m.pose === 'super') { const alt = (a.frame >> 2) & 1; p.sN = alt ? 1.7 : 0.6; p.sF = alt ? 0.6 : 1.7; }
    } else p = blend(hitP, IDLE, Math.min(1, (a.frame - m.startup - m.active) / Math.max(1, m.recovery)));
    if (a.air) { p.hF = 0.6; p.kF = -1.4; }
  } else if (s === 'walk' || s === 'dash') {
    const c = Math.sin(tick * (s === 'dash' ? 0.5 : 0.22));
    p.hN = 0.1 + c * 0.55; p.kN = -0.35 - Math.max(0, -c) * 0.8;
    p.hF = 0.1 - c * 0.55; p.kF = -0.35 - Math.max(0, c) * 0.8;
    p.lean = s === 'dash' ? 0.45 : 0.14;
  } else if (s === 'jump') {
    p = blend(IDLE, { hN: 1.1, kN: -1.7, hF: 0.6, kF: -1.3, sN: 1.2, sF: 0.8 }, 1);
  } else if (s === 'block' || s === 'blockstun') {
    p = blend(IDLE, { sN: 1.25, eN: 2.0, sF: 1.05, eF: 2.1, lean: -0.12, drop: 0.12, hN: 0.45, kN: -0.7, head: 0.25 }, 1);
  } else if (s === 'hitstun') {
    p = blend(IDLE, { lean: -0.45, head: -0.5, sN: -0.7, sF: -1.0, eN: 0.5, eF: 0.5, hN: 0.5, kN: -0.6, turn: 0.55 }, 1);
  } else if (s === 'knockdown' || s === 'ko') {
    const t = Math.min(1, f.stateFrame / 14);
    p = blend(IDLE, { fall: 1.48, sN: 2.6, sF: 2.2, eN: 0.3, eF: 0.4, hN: 0.4, kN: -0.3, hF: 0.1, kF: -0.6, head: -0.3 }, t);
  } else if (s === 'getup') {
    p = blend({ ...IDLE, fall: 1.0, drop: 0.3 }, IDLE, f.stateFrame / 14);
  } else if (s === 'win') {
    p = blend(IDLE, { sN: 2.9, eN: 0.25, sF: 0.6, eF: 1.8, lean: -0.15, head: -0.2, hN: 0.15, kN: -0.1 }, Math.min(1, f.stateFrame / 12));
    p.drop = -Math.abs(Math.sin(f.stateFrame * 0.12)) * 0.12;
  }
  applyPose(model, p, f);
}

function applyPose(m, p, f) {
  const b = m.def.body;
  m.root.position.set(f.x, f.y, 0);
  m.body.rotation.y = (f.facing > 0 ? 0 : Math.PI) + p.spin;
  m.body.rotation.z = p.fall;
  m.body.position.y = b.torsoD * 0.5 * Math.min(1, p.fall / 1.48);
  m.hips.position.y = b.legLen * (1 - p.drop * 0.6);
  m.torso.rotation.z = -p.lean;
  m.neck.rotation.z = -p.neck * 0.9;
  m.neck.position.x = b.torsoW * 0.15 + p.neck * (m.def.id === 'heron' ? 0.25 : 0.08);
  m.head.rotation.z = p.neck * 0.9 - p.head + p.lean * (m.def.id === 'heron' ? 1.0 : 0.4);
  m.head.rotation.y = p.turn * (f.facing > 0 ? -1 : 1); // a flinch turns the face toward the camera
  m.arms[0].shoulder.rotation.z = p.sN; m.arms[0].elbow.rotation.z = p.eN;
  m.arms[1].shoulder.rotation.z = p.sF; m.arms[1].elbow.rotation.z = p.eF;
  m.legs[0].hip.rotation.z = p.hN + p.lean * 0.5; m.legs[0].knee.rotation.z = p.kN;
  m.legs[1].hip.rotation.z = p.hF + p.lean * 0.5; m.legs[1].knee.rotation.z = p.kF;
  const flash = f.flash > 0 ? 0.16 : f.armorFlash > 0 ? 0.8 : 0;
  m.skin.emissiveIntensity = (m.def.id === 'heron' ? 0.22 : 0.12) + flash;
  m.skin.emissive.setHex(f.flash > 0 ? 0xff4a2a : f.armorFlash > 0 ? 0xffaa22 : m.def.colors.body);
  m.glow.material.opacity = f.meter >= 100 ? 0.55 + 0.35 * Math.sin(f.stateFrame * 0.3) : 0.35;
  m.glow.scale.setScalar(m.def.hurt.w * (f.meter >= 100 ? 1.5 : 1.1));
}
