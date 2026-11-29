/* Seeded random numbers. One tiny generator, used everywhere a game
   needs chance, so a fixed seed always replays the same match. */

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFrom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function rangeRng(rng, low, high) {
  return low + rng() * (high - low);
}

export function chanceRng(rng, odds) {
  return rng() < odds;
}
