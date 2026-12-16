// The recipe model and the landscape generator: one seed and one recipe always grow the same world.
// Ported from the old engine unchanged in algorithm (the starters' maps are exactly generate(recipe, seed)).
// Pure: reads a world, returns new map/actors or moves cat spots; never touches the DOM.

import STARTERS from '../content/starters.js';
import { mulberry32 } from '../core/rng.js';
import { N4, N8, bfs } from '../core/grid.js';
import { hasTag, habitatOf, moveOf } from './query.js';

/**
 * Recipe roles. area: what the abundance is a share of; ab: default abundance %; cl: default clustering
 * (0 = scattered, 100 = clumped). home and food have no area: always one, placed by the generator.
 */
export const GEN_ROLES = [
  { key: 'water', name: 'Water', hint: 'The lowest ground becomes ponds and lakes.', area: 'map', ab: 14, max: 60, cl: 75 },
  { key: 'edge', name: 'Forest', hint: 'The highest ground, kept a step back from the water.', area: 'map', ab: 12, max: 60, cl: 75 },
  { key: 'grove', name: 'Groves', hint: 'Patches mixed into the forest.', area: 'map', ab: 10, max: 60, cl: 55 },
  { key: 'flower', name: 'Flowers', hint: 'Patches in the meadow.', area: 'meadow', ab: 8, max: 100, cl: 60 },
  { key: 'grass', name: 'Grass', hint: 'Tufts across the meadow.', area: 'meadow', ab: 10, max: 100, cl: 45 },
  { key: 'speck', name: 'Specks', hint: 'Small details filling the meadow.', area: 'meadow', ab: 16, max: 100, cl: 15 },
  { key: 'rock', name: 'Rocks', hint: 'A few, here and there.', area: 'meadow', ab: 2, max: 100, cl: 45 },
  { key: 'home', name: "Cat's home", hint: 'In a sunny clearing near the middle, a few steps from water, with the cat just below it. Always one.' },
  { key: 'food', name: 'Food', hint: 'Right beside the cat, so it never goes hungry.' },
];
/** Water + forest + groves never take more than this % of the map. */
export const MAP_CAP = 90;
export const CREATURES_DEFAULT = 3, CREATURES_MAX = 30, SCARY_MAX = 10;
/** Sprites one recipe role can pick. */
export const MAX_PICKS = 64;
/** Meadow roles a "plant" may be picked for (specks are ground detail). */
export const MEADOW_ROLES = ['flower', 'grass', 'rock'];

const AREA_ROLES = GEN_ROLES.filter((r) => r.area);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Words for a clustering value. */
export const clusterWord = (v) => (v <= 15 ? 'Scattered' : v <= 40 ? 'Loose patches' : v <= 70 ? 'Patches' : v <= 90 ? 'Clumps' : 'Tight clumps');

/**
 * A clean recipe from anything (file, storage, starter); missing or odd values fall back to the defaults.
 * @returns {{water:string[], edge:string[], grove:string[], flower:string[], grass:string[], speck:string[], rock:string[],
 *   home:string[], food:string[], creatureCount:number, scaryCount:number, abundance:Object, clustering:Object}}
 */
export function normRecipe(saved) {
  saved = saved && typeof saved === 'object' ? saved : {};
  const r = {};
  GEN_ROLES.forEach(({ key }) => { const v = saved[key]; r[key] = Array.isArray(v) ? v.slice(0, MAX_PICKS).map(String) : []; });
  const n = Number(saved.creatureCount), sc = Number(saved.scaryCount);
  r.creatureCount = Number.isFinite(n) ? clamp(Math.round(n), 0, CREATURES_MAX) : CREATURES_DEFAULT;
  r.scaryCount = Number.isFinite(sc) ? clamp(Math.round(sc), 0, SCARY_MAX) : 0;
  const ab = saved.abundance && typeof saved.abundance === 'object' ? saved.abundance : {};
  const cl = saved.clustering && typeof saved.clustering === 'object' ? saved.clustering : {};
  const num = (v) => typeof v === 'number' && Number.isFinite(v);
  r.abundance = Object.fromEntries(AREA_ROLES.map((x) => [x.key, num(ab[x.key]) ? clamp(Math.round(ab[x.key]), 0, x.max) : x.ab]));
  r.clustering = Object.fromEntries(AREA_ROLES.map((x) => [x.key, num(cl[x.key]) ? clamp(Math.round(cl[x.key]), 0, 100) : x.cl]));
  return r;
}

/** Index of the starter whose recipe names the most sprites this world has (first wins a tie). */
export function closestStarter(world) {
  const has = (id) => (world.byId ? world.byId.has(id) : world.sprites.some((s) => s.id === id));
  const score = (st) => Object.values(st.recipe).flat().filter((id) => typeof id === 'string' && has(id)).length;
  let best = 0;
  STARTERS.forEach((st, i) => { if (score(st) > score(STARTERS[best])) best = i; });
  return best;
}

/** The starter recipe that fits this world best, as a fresh recipe object. */
export const starterRecipe = (world) => normRecipe(JSON.parse(JSON.stringify(STARTERS[closestStarter(world)].recipe)));

/** Sprite ids picked for a role that exist, are visible and are not actors (a creature is never terrain). */
export function roleIds(world, key) {
  return (world.recipe[key] || []).filter((id) => { const s = world.byId.get(id); return s && !s.hidden && !s.actor; });
}
export const creatureIds = (world) => world.sprites.filter((s) => s.actor === 'creature' && !s.hidden && !hasTag(s, 'scary')).map((s) => s.id);
export const scaryIds = (world) => world.sprites.filter((s) => s.actor === 'creature' && !s.hidden && hasTag(s, 'scary')).map((s) => s.id);
/** True when no recipe role has anything picked (generation then only places the cat and creatures). */
export const recipeEmpty = (world) => GEN_ROLES.every((r) => !roleIds(world, r.key).length);

/**
 * Shares actually used: roles with nothing picked take no space; over-full groups are scaled down to fit.
 * @returns {{share:Object, sums:{map:number, meadow:number}, scaled:{map:boolean, meadow:boolean}}}
 */
export function effectiveShares(world) {
  const share = {}, sums = { map: 0, meadow: 0 };
  AREA_ROLES.forEach((r) => { share[r.key] = roleIds(world, r.key).length ? world.recipe.abundance[r.key] / 100 : 0; sums[r.area] += share[r.key]; });
  const cap = { map: MAP_CAP / 100, meadow: 1 }, scaled = {};
  ['map', 'meadow'].forEach((a) => {
    scaled[a] = sums[a] > cap[a];
    if (scaled[a]) AREA_ROLES.filter((r) => r.area === a).forEach((r) => { share[r.key] *= cap[a] / sums[a]; });
  });
  return { share, sums, scaled };
}

/**
 * The three plain knobs of the Change sheet. Each of water, trees, flowers is -1 (less), 0 (as is) or 1 (more).
 * @returns {Object} a new recipe
 */
export function nudgeRecipe(recipe, { water = 0, trees = 0, flowers = 0 } = {}) {
  const r = JSON.parse(JSON.stringify(recipe)), f = (k) => (k < 0 ? 0.5 : k > 0 ? 1.6 : 1);
  const scale = (key, k) => { const role = GEN_ROLES.find((x) => x.key === key); r.abundance[key] = clamp(Math.round(r.abundance[key] * f(k)), 0, role.max); };
  scale('water', water); scale('edge', trees); scale('grove', trees); scale('flower', flowers);
  return r;
}

function valueNoise(rng, cell, W, H) {
  const gw = Math.floor(W / cell) + 2, gh = Math.floor(H / cell) + 2;
  const g = Array.from({ length: gh }, () => Array.from({ length: gw }, rng));
  return (x, y) => {
    const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const top = g[y0][x0] + (g[y0][x0 + 1] - g[y0][x0]) * sx;
    const bot = g[y0 + 1][x0] + (g[y0 + 1][x0 + 1] - g[y0 + 1][x0]) * sx;
    return top + (bot - top) * sy;
  };
}
/* fractal value noise in 0..1: a few octaves, each half the size of the last */
function fbm(rng, cell, octaves, W, H) {
  const layers = [];
  for (let o = 0, c = cell, a = 1; o < octaves; o++, c /= 2, a /= 2) layers.push([valueNoise(rng, Math.max(1.5, c), W, H), a]);
  const total = layers.reduce((s, l) => s + l[1], 0);
  return (x, y) => layers.reduce((s, [f, a]) => s + f(x, y) * a, 0) / total;
}
/** Distance in tiles (8 ways) from every cell to the nearest source; -1 where there are none. */
export const distField = (W, H, sources) => bfs(W, H, sources, () => true, Infinity, N8).dist;

/* Tidy a shape (mask: 1 = in) and bring it back to `target` cells, growing or shrinking along its edge by score
   (higher score = more wanted). Lone bits smaller than minPart go; holes smaller than maxHole are filled. */
function tidyShape(W, H, mask, score, target, minPart, maxHole, allowed) {
  const N = W * H, at = (x, y, out) => (x < 0 || y < 0 || x >= W || y >= H ? out : mask[y * W + x]);
  for (let pass = 0; pass < 2; pass++) {
    const next = mask.slice();
    for (let i = 0; i < N; i++) {
      if (!allowed(i)) { next[i] = 0; continue; }
      const x = i % W, y = (i / W) | 0;
      let n = 0; for (const [dx, dy] of N8) n += at(x + dx, y + dy, mask[i]);
      if (n >= 5) next[i] = 1; else if (n <= 2) next[i] = 0;
    }
    mask.set(next);
  }
  const parts = (val) => {
    const seen = new Uint8Array(N), out = [];
    for (let s = 0; s < N; s++) {
      if (seen[s] || mask[s] !== val) continue;
      const cells = bfs(W, H, s, (j) => mask[j] === val).order;
      cells.forEach((i) => { seen[i] = 1; });
      const edge = cells.some((i) => { const x = i % W, y = (i / W) | 0; return x === 0 || y === 0 || x === W - 1 || y === H - 1; });
      out.push({ cells, edge });
    }
    return out;
  };
  const dropSmall = () => {
    const bits = parts(1);
    if (bits.some((p) => p.cells.length >= minPart)) bits.forEach((p) => { if (p.cells.length < minPart) p.cells.forEach((i) => { mask[i] = 0; }); });
  };
  dropSmall();
  parts(0).forEach((p) => { if (!p.edge && p.cells.length < maxHole && p.cells.every(allowed)) p.cells.forEach((i) => { mask[i] = 1; }); });
  const count = () => mask.reduce((s, v) => s + v, 0);
  const touches = (i, val) => { const x = i % W, y = (i / W) | 0; return N4.some(([dx, dy]) => at(x + dx, y + dy, -1) === val); };
  for (let guard = 0; guard < 400; guard++) {
    const have = count(); if (have === target) break;
    if (have < target) {
      const cand = []; for (let i = 0; i < N; i++) if (!mask[i] && allowed(i) && (have === 0 || touches(i, 1))) cand.push(i);
      if (!cand.length) break;
      cand.sort((a, b) => score[b] - score[a]);
      cand.slice(0, Math.max(1, Math.min(target - have, Math.ceil(cand.length / 3)))).forEach((i) => { mask[i] = 1; });
    } else {
      const cand = []; for (let i = 0; i < N; i++) if (mask[i] && touches(i, 0)) cand.push(i);
      if (!cand.length) break;
      cand.sort((a, b) => score[a] - score[b]);
      cand.slice(0, Math.max(1, Math.min(have - target, Math.ceil(cand.length / 3)))).forEach((i) => { mask[i] = 0; });
    }
  }
  if (minPart > 1) dropSmall();
  return mask;
}

/**
 * Grow a landscape from the world's recipe and sprites. One height map: water fills the lows, forest the highs,
 * meadow between (with a meadow strip on every shore). The cat's home goes in a sunny clearing near the middle,
 * the cat below it, the bowl beside the cat; the cat can always reach water. Creatures start in their habitat.
 * @param {Object} world in-memory world (width, height, sprites, byId, recipe)
 * @param {number} seed
 * @returns {{map:(string|null)[], actors:{type:string, sprite:string, x:number, y:number}[]}}
 */
export function generate(world, seed) {
  const W = world.width, H = world.height, rng = mulberry32(seed);
  const get = (id) => world.byId.get(id), walkable = (id) => !id || !get(id) || !get(id).solid;
  const { clustering } = world.recipe;
  const { share } = effectiveShares(world);
  const R = Object.fromEntries(GEN_ROLES.map((r) => [r.key, roleIds(world, r.key)]));
  const N = W * H, m = new Array(N).fill(null), all = Array.from({ length: N }, (_, i) => i);
  const big = Math.max(W, H), lerp = (a, b, t) => a + (b - a) * t;
  const pick = (list) => (list.length ? list[Math.floor(rng() * list.length)] : null);
  /* Several elements in one role grow in patches of their own, mixed a little where patches meet */
  function variants(key) {
    const list = R[key]; if (list.length < 2) return () => list[0] || null;
    const fields = list.map(() => valueNoise(rng, Math.max(2.5, big / 5), W, H));
    return (i) => { const x = i % W, y = (i / W) | 0; let best = 0, bv = -1; fields.forEach((f, k) => { const v = f(x, y) + rng() * 0.25; if (v > bv) { bv = v; best = k; } }); return list[best]; };
  }
  /* Patches: `count` cells from cand, grown round a few centres. Clustering 0 scatters them evenly; 100 packs them tight. */
  function patches(key, count, cand) {
    if (count <= 0 || !cand.length) return [];
    count = Math.min(count, cand.length);
    const c = clustering[key] / 100, per = 1 + c * c * 14, nC = Math.max(1, Math.round(count / per));
    const sigma = 0.6 + (1 - c) * 1.4 + Math.sqrt(per) * 0.35, centres = [];
    for (let k = 0; k < nC; k++) {
      let bi = -1, bd = -1;
      for (let t = 0; t < 4; t++) {
        const i = cand[Math.floor(rng() * cand.length)], x = i % W, y = (i / W) | 0;
        let dmin = 1e9; centres.forEach(([cx, cy]) => { dmin = Math.min(dmin, (cx - x) ** 2 + (cy - y) ** 2); });
        if (dmin > bd) { bd = dmin; bi = i; }
      }
      centres.push([bi % W, (bi / W) | 0, 0.7 + rng() * 0.6]);
    }
    const sc = new Map(), s2 = 2 * sigma * sigma, jitter = 0.08 + (1 - c) * 0.55;
    cand.forEach((i) => {
      const x = i % W, y = (i / W) | 0;
      let v = 0; centres.forEach(([cx, cy, w]) => { v = Math.max(v, w * Math.exp(-((cx - x) ** 2 + (cy - y) ** 2) / s2)); });
      sc.set(i, v + jitter * rng());
    });
    return cand.slice().sort((a, b) => sc.get(b) - sc.get(a)).slice(0, count);
  }

  /* one landscape */
  const ground = fbm(rng, big / 2.6, 3, W, H), height = new Float32Array(N);
  for (let i = 0; i < N; i++) height[i] = ground(i % W, (i / W) | 0);
  const detail = (key, sign) => {
    const c = clustering[key] / 100, f = valueNoise(rng, lerp(1.6, 4.5, c), W, H), amt = lerp(0.6, 0.12, c), out = new Float32Array(N);
    for (let i = 0; i < N; i++) out[i] = sign * height[i] + amt * (f(i % W, (i / W) | 0) - 0.5);
    return out;
  };
  const water = new Uint8Array(N), forest = new Uint8Array(N);
  const nWater = Math.round(N * share.water);
  if (nWater > 0) {
    const s = detail('water', -1), c = clustering.water / 100;
    all.slice().sort((a, b) => s[b] - s[a]).slice(0, nWater).forEach((i) => { water[i] = 1; });
    tidyShape(W, H, water, s, nWater, Math.min(nWater, Math.round(lerp(3, 7, c))), 3, () => true);
  }
  const shoreD = distField(W, H, all.filter((i) => water[i]));
  const nForest = Math.round(N * (share.edge + share.grove));
  if (nForest > 0) {
    const key = share.edge > 0 ? 'edge' : 'grove', s = detail(key, 1), c = clustering[key] / 100;
    const allowed = (i) => !water[i] && (shoreD[i] < 0 || shoreD[i] > 1);
    all.filter(allowed).sort((a, b) => s[b] - s[a]).slice(0, nForest).forEach((i) => { forest[i] = 1; });
    tidyShape(W, H, forest, s, nForest, Math.min(nForest, Math.round(lerp(2, 6, c))), 2, allowed);
  }
  const pickWater = variants('water');
  all.forEach((i) => { if (water[i]) m[i] = pickWater(i); });
  /* groves: patches inside the forest, by their own clustering */
  const forestCells = all.filter((i) => forest[i]);
  if (forestCells.length) {
    const nGrove = share.edge > 0 ? Math.round(forestCells.length * share.grove / (share.edge + share.grove)) : forestCells.length;
    const groveSet = new Set(nGrove > 0 && nGrove < forestCells.length ? patches('grove', nGrove, forestCells) : nGrove > 0 ? forestCells : []);
    const pickGrove = variants('grove'), pickEdge = variants('edge');
    forestCells.forEach((i) => { m[i] = groveSet.has(i) ? pickGrove(i) : pickEdge(i); });
  }
  /* The cat's home: a sunny clearing near the middle, a few steps from water, on ground that reaches most of the meadow */
  const free = (i) => !water[i] && !forest[i];
  const open4 = (i) => i >= 0 && i < N && free(i);
  const catId = world.sprites.find((s) => s.actor === 'cat')?.id, acts = [];
  const nearW = (i) => { const x = i % W, y = (i / W) | 0; return N4.some(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < W && ny < H && water[ny * W + nx]; }); };
  const forestD = distField(W, H, forestCells), meadowN = all.filter(free).length;
  let home = null, best = Infinity;
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const hi = y * W + x, ci = hi + W;
    if (!free(hi) || !free(ci) || !(open4(ci + 1) || open4(ci - 1))) continue;
    let crowd = 0;
    for (let yy = y - 1; yy <= y + 2; yy++) for (let xx = x - 1; xx <= x + 1; xx++) if (!free(yy * W + xx)) crowd++;
    if (crowd) continue;
    const d = bfs(W, H, ci, free).dist; let toWater = Infinity, reached = 0;
    for (let i = 0; i < N; i++) if (d[i] >= 0) { reached++; if (nearW(i) && d[i] < toWater) toWater = d[i]; }
    let cost = (Math.abs(x - W / 2) + Math.abs(y + 0.5 - H / 2)) / (big / 2) * 2;
    if (nWater > 0) cost += toWater === Infinity ? 6 : toWater < 3 ? (3 - toWater) * 0.35 : toWater > 6 ? (toWater - 6) * 0.15 : 0;
    cost += Math.max(0, 0.6 - reached / Math.max(1, meadowN)) * 4;
    if (forestD[hi] >= 0 && forestD[hi] <= 2) cost += (3 - forestD[hi]) * 0.25;
    cost += rng() * 0.15;
    if (cost < best) { best = cost; home = [x, y]; }
  }
  if (!home) {                                  /* a crowded map: clear a spot near the middle */
    home = [W >> 1, Math.max(1, (H >> 1) - 1)];
    for (let yy = home[1] - 1; yy <= home[1] + 2; yy++) for (let xx = home[0] - 1; xx <= home[0] + 1; xx++) {
      const i = yy * W + xx; if (xx >= 0 && yy >= 0 && xx < W && yy < H) { water[i] = forest[i] = 0; m[i] = null; }
    }
  }
  const [hx, hy] = home, catCell = (hy + 1) * W + hx;
  m[hy * W + hx] = pick(R.home) || null;
  if (catId) acts.push({ type: 'cat', sprite: catId, x: hx, y: hy + 1 });
  const bowlX = [hx + 1, hx - 1].find((bx) => bx >= 0 && bx < W && free((hy + 1) * W + bx));
  if (R.food.length && bowlX !== undefined) m[(hy + 1) * W + bowlX] = pick(R.food);
  const clearing = new Set();                    /* kept open, but for specks */
  for (let yy = hy - 1; yy <= hy + 2; yy++) for (let xx = hx - 2; xx <= hx + 2; xx++) if (xx >= 0 && yy >= 0 && xx < W && yy < H) clearing.add(yy * W + xx);
  /* Meadow: rarer roles first, specks fill in last */
  const meadow = all.filter((i) => free(i) && m[i] === null), M = meadow.length, used = new Set();
  ['rock', 'flower', 'grass', 'speck'].forEach((k) => {
    if (!(share[k] > 0)) return;
    const cand = meadow.filter((i) => !used.has(i) && (k === 'speck' || !clearing.has(i)));
    const pickK = variants(k);
    patches(k, Math.round(M * share[k]), cand).forEach((i) => { used.add(i); m[i] = pickK(i); });
  });
  /* The cat must reach water: if trees or rocks shut it off, open a way through them */
  const blocks = (i) => !walkable(m[i]);
  const walkFrom = (from) => bfs(W, H, from, (j) => !blocks(j)).dist;
  const carveTo = (goal) => {                    /* cheapest way through trees and rocks, never water */
    const cost = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N);
    cost[catCell] = 0;
    for (;;) {
      let i = -1, c = Infinity; for (let k = 0; k < N; k++) if (!done[k] && cost[k] < c) { c = cost[k]; i = k; }
      if (i < 0) return false;
      if (goal(i)) { for (let k = i; k >= 0 && k !== catCell; k = prev[k]) if (blocks(k)) m[k] = null; return true; }
      done[i] = 1; const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of N4) {
        const nx = x + dx, ny = y + dy, j = ny * W + nx;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || water[j] || done[j]) continue;
        const nc = c + (blocks(j) ? 5 : 1); if (nc < cost[j]) { cost[j] = nc; prev[j] = i; }
      }
    }
  };
  if (nWater > 0) {
    const d = walkFrom(catCell);
    if (!all.some((i) => d[i] >= 0 && nearW(i))) carveTo((i) => !blocks(i) && nearW(i));
  }
  /* pockets of meadow shut in by trees or rocks get a way in, if it's short */
  for (let pass = 0; pass < 6; pass++) {
    const d = walkFrom(catCell), seen = new Uint8Array(N); let fixed = false;
    for (let s = 0; s < N && !fixed; s++) {
      if (seen[s] || d[s] >= 0 || blocks(s) || water[s]) continue;
      const part = bfs(W, H, s, (j) => !blocks(j) && !water[j]).order;
      part.forEach((i) => { seen[i] = 1; });
      if (part.length >= 4) { const set = new Set(part); fixed = carveTo((i) => set.has(i)); }
    }
    if (!fixed) break;
  }
  /* Creatures, in their habitat: by water, among flowers or at the edge of the trees; others anywhere on open meadow */
  const reachable = walkFrom(catCell);
  const waterCells = all.filter((i) => water[i]), flowerCells = all.filter((i) => m[i] && R.flower.includes(m[i]));
  const habD = { pond: distField(W, H, waterCells), flowers: distField(W, H, flowerCells), woods: distField(W, H, all.filter((i) => forest[i] && m[i] && !walkable(m[i]))) };
  const occupied = new Set(acts.map((a) => a.y * W + a.x));
  const standOn = (i, flies) => !occupied.has(i) && (flies ? !(m[i] && R.home.includes(m[i])) : walkable(m[i])) && !clearing.has(i);
  const spotsFor = (sp, flies) => {
    const h = habitatOf(sp), d = h && habD[h], ok = (i) => standOn(i, flies) && (flies || reachable[i] >= 0);
    const lo = h === 'flowers' || (h === 'pond' && flies) ? 0 : 1;
    const near = d ? all.filter((i) => ok(i) && d[i] >= lo && d[i] <= 2) : [];
    return near.length ? near : all.filter((i) => ok(i) && (m[i] === null || R.speck.includes(m[i]) || R.grass.includes(m[i])));
  };
  const shuffleRng = (list) => { for (let k = list.length - 1; k > 0; k--) { const j = Math.floor(rng() * (k + 1)); [list[k], list[j]] = [list[j], list[k]]; } return list; };
  const kinds = shuffleRng(creatureIds(world));
  for (let n = 0; kinds.length && n < world.recipe.creatureCount; n++) {
    const id = kinds[n % kinds.length], sp = get(id), flies = moveOf(sp) === 'fly', spots = spotsFor(sp, flies);
    if (!spots.length) continue;
    let pickI = -1, pd = -1;
    for (let t = 0; t < 6; t++) {
      const i = spots[Math.floor(rng() * spots.length)], x = i % W, y = (i / W) | 0;
      let dmin = 99; acts.forEach((a) => { dmin = Math.min(dmin, Math.max(Math.abs(a.x - x), Math.abs(a.y - y))); });
      if (dmin > pd) { pd = dmin; pickI = i; }
    }
    acts.push({ type: 'creature', sprite: id, x: pickI % W, y: (pickI / W) | 0 }); occupied.add(pickI);
  }
  /* Scary creatures: far from the cat's home; those that live by the trees wait deep in them */
  const scary = shuffleRng(scaryIds(world)), posts = [[hx, hy + 1, Math.min(9, Math.floor(big / 2) - 1)]];
  for (let n = 0; scary.length && n < world.recipe.scaryCount; n++) {
    const id = scary[n % scary.length], sp = get(id), flies = moveOf(sp) === 'fly', h = habitatOf(sp);
    const cand = all.filter((i) => standOn(i, flies) && (flies || reachable[i] >= 0));
    let pickI = -1, ps = -Infinity;
    for (const loose of [1, 0.6, 0]) {
      cand.forEach((i) => {
        const x = i % W, y = (i / W) | 0;
        if (!posts.every(([px, py, d]) => Math.max(Math.abs(x - px), Math.abs(y - py)) >= d * loose)) return;
        let s = Math.max(Math.abs(x - hx), Math.abs(y - hy - 1)) * 0.3 + rng() * 0.5;
        if (h === 'woods' && habD.woods[i] >= 0) {
          let trees = 0; for (const [dx, dy] of N8) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H && forest[ny * W + nx]) trees++; }
          s += habD.woods[i] === 1 ? trees * 0.6 : -2;
        } else if (h === 'pond' && flies && habD.pond[i] === 0) s += 3;   /* a sea spirit waits out in the water */
        else if (h && habD[h] && habD[h][i] >= 0 && habD[h][i] <= 2) s += 1.5;
        if (s > ps) { ps = s; pickI = i; }
      });
      if (pickI >= 0) break;
    }
    if (pickI < 0) break;
    acts.push({ type: 'creature', sprite: id, x: pickI % W, y: (pickI / W) | 0 }); occupied.add(pickI);
    posts.push([pickI % W, (pickI / W) | 0, Math.min(8, Math.floor(big / 2) - 2)]);
  }
  return { map: m, actors: acts };
}

/**
 * Cat spots follow the ground: a spot mostly unreachable from the cat (or not painted yet) moves to dry, open
 * meadow a short walk from the cat, apart from the other spots. Mutates world.zoneMap.
 * @param {Object} world
 * @param {() => number} [random=Math.random]
 * @returns {string[]} names of the spots that moved (spots that had cells)
 */
export function settleSpots(world, random = Math.random) {
  const { width: W, height: H, map, zoneMap } = world, N = W * H, moved = [];
  const cat = world.actors.find((a) => a.type === 'cat');
  if (!cat || !world.zones.length) return moved;
  const get = (id) => world.byId.get(id), walkable = (id) => !id || !get(id) || !get(id).solid;
  const d = bfs(W, H, cat.y * W + cat.x, (j) => walkable(map[j])).dist;
  const wet = distField(W, H, Array.from({ length: N }, (_, i) => i).filter((i) => map[i] && !walkable(map[i]) && hasTag(get(map[i]), 'water')));
  const plain = (i) => !map[i] || (walkable(map[i]) && !['food', 'home', 'nap'].some((t) => hasTag(get(map[i]), t)));
  world.zones.forEach((z) => {
    const cells = []; for (let i = 0; i < N; i++) if (zoneMap[i] === z.id) cells.push(i);
    if (cells.length && cells.filter((i) => d[i] >= 0).length * 2 >= cells.length) return;
    const n = Math.max(3, Math.min(6, cells.length || 4));
    cells.forEach((i) => { zoneMap[i] = null; });
    const ok = (i) => d[i] > 1 && !zoneMap[i] && plain(i) && i !== cat.y * W + cat.x;
    const others = []; for (let i = 0; i < N; i++) if (zoneMap[i]) others.push(i);
    let seed = -1, best = Infinity;
    for (let i = 0; i < N; i++) {
      if (!ok(i)) continue;
      const x = i % W, y = (i / W) | 0;
      let s = Math.abs(d[i] - 5) + (wet[i] >= 0 && wet[i] <= 1 ? 3 : 0) + random() * 1.5;
      others.forEach((o) => { const dd = Math.max(Math.abs(o % W - x), Math.abs(((o / W) | 0) - y)); if (dd < 4) s += 4 - dd; });
      if (s < best) { best = s; seed = i; }
    }
    if (seed < 0) return;
    /* a compact block: the free tiles nearest the seed's corner, so 4 makes a square and 6 a 3 × 2 */
    const sx = seed % W + 0.5, sy = ((seed / W) | 0) + 0.5, near = [];
    for (let y = Math.max(0, (sy | 0) - 3); y <= Math.min(H - 1, (sy | 0) + 3); y++) for (let x = Math.max(0, (sx | 0) - 3); x <= Math.min(W - 1, (sx | 0) + 3); x++) {
      const i = y * W + x; if (ok(i)) near.push([i, (x + 0.5 - sx - 0.5) ** 2 + (y + 0.5 - sy - 0.5) ** 2 * 1.2]);
    }
    near.sort((p, q) => p[1] - q[1]).slice(0, n).forEach(([i]) => { zoneMap[i] = z.id; });
    if (cells.length) moved.push(z.name);
  });
  return moved;
}
