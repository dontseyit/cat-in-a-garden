// Seeded and unseeded randomness helpers. mulberry32 is the generator the landscape has always used.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const chance = (p, rnd = Math.random) => rnd() < p;
export const pick = (list, rnd = Math.random) => list[Math.floor(rnd() * list.length)];
export const between = (lo, hi, rnd = Math.random) => lo + rnd() * (hi - lo);
export const intBetween = (lo, hi, rnd = Math.random) => lo + Math.floor(rnd() * (hi - lo + 1));

export function shuffle(list, rnd = Math.random) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
