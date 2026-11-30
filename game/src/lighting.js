// Lighting per stage: sky/ground hemisphere fill, one shadow-casting key light, a cool rim light from behind that
// outlines the fighters against the backdrop, warm point lights at the lanterns, and distance fog.

import * as THREE from 'three';

const LOOKS = {
  dojo: { hemi: [0x8a8aff, 0x3a2010, 0.75], key: [0xffd2a0, 1.5], keyPos: [4, 9, 7], rim: [0x7ad8ff, 2.8], lanternPower: 9, exposure: 1.2 },
  river: { hemi: [0xffc8a0, 0x4a3a2a, 0.9], key: [0xffb070, 2.0], keyPos: [-6, 7, 6], rim: [0xff6aa0, 1.0], lanternPower: 3, exposure: 1.05 },
  bridge: { hemi: [0xdfefff, 0x5a5a6a, 1.0], key: [0xffffff, 1.7], keyPos: [5, 10, 8], rim: [0x9ac8ff, 1.0], lanternPower: 3, exposure: 1.0 },
};

export function lightArena(scene, arena, renderer) {
  const look = LOOKS[arena.def.id];
  scene.fog = new THREE.Fog(arena.def.fog, arena.def.fogNear, arena.def.fogFar);
  scene.background = new THREE.Color(arena.def.sky[1]);
  const group = new THREE.Group();
  group.add(new THREE.HemisphereLight(look.hemi[0], look.hemi[1], look.hemi[2]));
  const key = new THREE.DirectionalLight(look.key[0], look.key[1]);
  key.position.set(...look.keyPos);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const sc = key.shadow.camera;
  sc.left = -10; sc.right = 10; sc.top = 8; sc.bottom = -4; sc.near = 1; sc.far = 30;
  key.shadow.bias = -0.0015;
  group.add(key);
  group.add(key.target);
  const rim = new THREE.DirectionalLight(look.rim[0], look.rim[1]);
  rim.position.set(-3, 6, -9);
  group.add(rim);
  const rim2 = new THREE.DirectionalLight(look.rim[0], look.rim[1] * 0.6); // second rim from the other side
  rim2.position.set(5, 4, -8);
  group.add(rim2);
  const front = new THREE.DirectionalLight(0xffffff, 0.35); // soft fill from the camera side keeps faces readable
  front.position.set(0, 2, 10);
  group.add(front);
  for (const l of arena.lanterns) {
    const p = new THREE.PointLight(l.color, look.lanternPower, 9, 1.6);
    p.position.set(l.x, l.y - 0.2, l.z + 0.4);
    group.add(p);
  }
  scene.add(group);
  if (renderer) renderer.toneMappingExposure = look.exposure;
  return group;
}
