// The four Lantern Dojo fighters: body proportions, colours, movement stats and the one-line style.
// Proportions feed fighterRig.js (the 3D body) and hitDetection.js (the hurtbox), so what you see is what gets hit.

export const ROSTER = [
  {
    id: 'heron',
    name: 'HERON',
    title: 'The Spear-Beak',
    style: 'Long reach, light frame. Wins at the tip of the beak.',
    colors: { body: 0xf2f6fa, trim: 0x22c3e6, dark: 0x1d2a3a, beak: 0xffb21e, eye: 0x101418, rim: 0x46dcff },
    css: { main: '#e9f7ff', accent: '#22c3e6' },
    body: { height: 2.75, torsoW: 0.42, torsoH: 0.78, torsoD: 0.34, legLen: 1.25, legW: 0.11, armLen: 0.95, armW: 0.1, headR: 0.34 },
    hurt: { w: 0.62, h: 2.6 },
    stats: { reach: 5, speed: 4, power: 2 },
    walk: 0.075, dash: 0.25, jumpV: 0.29, gravity: 0.016, weight: 0.85, maxHp: 1050,
    portrait: 'H',
  },
  {
    id: 'rhino',
    name: 'RHINO',
    title: 'The Iron Horn',
    style: 'Huge, armoured and slow. One horn charge turns a round.',
    colors: { body: 0x95a0b0, trim: 0xff6a1a, dark: 0x2a2f38, beak: 0xfff0d0, eye: 0xffd23a, rim: 0x2ee6c8 },
    css: { main: '#9aa4b4', accent: '#ff7a2a' },
    body: { height: 2.45, torsoW: 1.05, torsoH: 0.95, torsoD: 0.8, legLen: 0.8, legW: 0.24, armLen: 0.85, armW: 0.23, headR: 0.46 },
    hurt: { w: 1.25, h: 2.35 },
    stats: { reach: 3, speed: 1, power: 5 },
    walk: 0.045, dash: 0.17, jumpV: 0.24, gravity: 0.017, weight: 1.6, maxHp: 1150,
    portrait: 'R',
  },
  {
    id: 'fox',
    name: 'FOX',
    title: 'The Ember Tail',
    style: 'Quick feet and low sweeps. Chains hits before you blink.',
    colors: { body: 0xff7a1a, trim: 0xfff1d6, dark: 0x3a1608, beak: 0x1b1010, eye: 0x1a1a10, rim: 0x2a0c00 },
    css: { main: '#ff8a2a', accent: '#ffe7b8' },
    body: { height: 2.0, torsoW: 0.5, torsoH: 0.66, torsoD: 0.38, legLen: 0.82, legW: 0.13, armLen: 0.7, armW: 0.12, headR: 0.24 },
    hurt: { w: 0.7, h: 1.95 },
    stats: { reach: 2, speed: 5, power: 3 },
    walk: 0.085, dash: 0.28, jumpV: 0.3, gravity: 0.017, weight: 0.95, maxHp: 950,
    portrait: 'F',
  },
  {
    id: 'macaque',
    name: 'MACAQUE',
    title: 'The Plum Acrobat',
    style: 'Long arms, short legs. Swings in from the air and away again.',
    colors: { body: 0x8e2fb8, trim: 0xf4c542, dark: 0x2a0f38, beak: 0xf2a7a0, eye: 0x140a10, rim: 0xffd84a },
    css: { main: '#b04fe0', accent: '#f4c542' },
    body: { height: 1.85, torsoW: 0.62, torsoH: 0.7, torsoD: 0.46, legLen: 0.6, legW: 0.14, armLen: 1.05, armW: 0.12, headR: 0.27 },
    hurt: { w: 0.78, h: 1.8 },
    stats: { reach: 4, speed: 3, power: 3 },
    walk: 0.068, dash: 0.23, jumpV: 0.34, gravity: 0.015, weight: 1.0, maxHp: 1050,
    portrait: 'M',
  },
];

export function fighterById(id) {
  return ROSTER.find((f) => f.id === id) || ROSTER[0];
}
