// Every edit a player can make to a world: painting, cat spots, size, regrow, sprites, frames, poses, pixels.
// Each function mutates the world in place (push a history snapshot first) and keeps world.byId in step.
// Pure: no DOM.

import STARTERS from '../content/starters.js';
import { T, ZONE_COLORS, MAX_SPRITES, MAX_FRAMES, MAX_WALK, MAX_ZONES, cleanTags, slug, rebuildIndex, fromJSON } from './format.js';
import { floodSame } from '../core/grid.js';
import { generate, settleSpots, MAX_PICKS } from './generator.js';
import { hasTag } from './query.js';

export const SIZES = [20, 40];

/* ---------- names and ids ---------- */

/* A clash gets a short 3-character tag ("Grass k3f"); the tag always holds a digit, so an earlier tag is swapped, not stacked. */
const HASH_TAIL = /\s(?=[a-z]*\d)[a-z0-9]{3}$/;
function nameTag(rnd) {
  const L = 'abcdefghjkmnpqrstuvwxyz', D = '23456789', pick = (set) => set[Math.floor(rnd() * set.length)];
  const chars = [pick(L), pick(D), pick(L + D)];
  for (let i = chars.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [chars[i], chars[j]] = [chars[j], chars[i]]; }
  return chars.join('');
}
/**
 * A name not taken yet: base itself, or base with a short tag.
 * @param {(name:string)=>boolean} taken @param {string} base @param {number} max length
 */
export function uniqueIn(taken, base, max, rnd = Math.random) {
  base = String(base || 'Untitled').trim().slice(0, max) || 'Untitled';
  if (!taken(base)) return base;
  const stem = base.replace(HASH_TAIL, '').slice(0, max - 4).trimEnd();
  let name, tries = 0;
  do { name = `${stem} ${nameTag(rnd)}`; } while (taken(name) && ++tries < 200);
  return name;
}
/** An id not used yet: base, base_2, base_3 … (or base + n when sep is ''). */
export function uniqueId(taken, base, sep = '_') {
  if (!taken(base)) return base;
  let n = 2; while (taken(`${base}${sep}${n}`)) n++;
  return `${base}${sep}${n}`;
}
const spriteNameTaken = (world, except) => (n) => world.sprites.some((s) => s !== except && s.name === n);

/** Rename the cat: at most 24 characters, empty → "Kedi". */
export function renameCat(world, name) {
  world.meta.catName = String(name || '').trim().slice(0, 24) || 'Kedi';
  return world.meta.catName;
}

/* ---------- the map: terrain and actors ---------- */

const sp = (world, id) => (id ? world.byId.get(id) : null);
const actorAt = (world, x, y) => world.actors.findIndex((a) => a.x === x && a.y === y);

/**
 * Place an actor sprite. There is one cat: placing it moves it (and evicts a creature there).
 * A stroke places at most one creature; a creature never replaces the cat.
 * @param {{actorPlaced?:boolean}} [stroke] shared across one press-drag
 * @returns {boolean} changed
 */
export function placeActor(world, x, y, id, stroke = {}) {
  const s = sp(world, id); if (!s || !s.actor) return false;
  const here = actorAt(world, x, y);
  if (s.actor === 'cat') {
    if (here >= 0 && world.actors[here].type !== 'cat') world.actors.splice(here, 1);
    const cat = world.actors.find((a) => a.type === 'cat');
    if (cat) { cat.x = x; cat.y = y; cat.sprite = id; } else world.actors.push({ type: 'cat', sprite: id, x, y });
    return true;
  }
  if (stroke.actorPlaced) return false;
  if (here >= 0 && world.actors[here].type === 'cat') return false;
  if (here >= 0) world.actors.splice(here, 1);
  world.actors.push({ type: 'creature', sprite: id, x, y });
  stroke.actorPlaced = true;
  return true;
}

/** Paint one cell with a sprite (actor sprites place an actor instead). */
export function paintCell(world, x, y, id, stroke = {}) {
  if (sp(world, id)?.actor) return placeActor(world, x, y, id, stroke);
  const i = y * world.width + x;
  if (world.map[i] === id) return false;
  world.map[i] = id;
  return true;
}
/** Erase one cell: an actor standing there first, else the terrain. */
export function eraseCell(world, x, y) {
  const a = actorAt(world, x, y);
  if (a >= 0) { world.actors.splice(a, 1); return true; }
  const i = y * world.width + x;
  if (world.map[i] == null) return false;
  world.map[i] = null;
  return true;
}
/** 4-connected flood fill of same terrain with a sprite (an actor sprite just places one actor). */
export function fillAt(world, x, y, id, stroke = {}) {
  if (sp(world, id)?.actor) return placeActor(world, x, y, id, stroke);
  const { width: W, height: H } = world, start = y * W + x;
  if (world.map[start] === id) return false;
  floodSame(W, H, world.map, start).forEach((i) => { world.map[i] = id; });
  return true;
}
/** Empty the terrain and actors; cat spots and sprites stay. */
export function clearMap(world) {
  world.map = new Array(world.width * world.height).fill(null);
  world.actors = [];
}

/**
 * New ground and actors from the world's recipe. fresh: clear the cat spots first (a new world) so they settle anew.
 * @returns {{seed:number, moved:string[]}} moved: names of cat spots the new ground pushed elsewhere
 */
export function regrow(world, { seed, fresh = false, random = Math.random } = {}) {
  seed = seed ?? Math.floor(random() * 1e9);
  const g = generate(world, seed);
  world.map = g.map; world.actors = g.actors; world.meta.seed = seed;
  if (fresh) world.zoneMap = new Array(world.width * world.height).fill(null);
  return { seed, moved: settleSpots(world, random) };
}

/**
 * A new world grown from a starter preset (its recipe, sprites, palette, cat spots and cat), on a new seed.
 * @param {number} index 0 Garden, 1 Bog, 2 Shore
 */
export function growPreset(index, { seed, random = Math.random } = {}) {
  const world = fromJSON(STARTERS[index]);
  regrow(world, { seed, fresh: true, random });
  return world;
}

function nearestCell(n, tx, ty, ok) {
  let best = -1, bd = Infinity;
  for (let i = 0; i < n * n; i++) {
    if (!ok(i)) continue;
    const d = (i % n - tx) ** 2 + (((i / n) | 0) - ty) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
/**
 * Make the world n × n. Growing centres the old map in open ground; shrinking keeps the middle and brings back
 * what the cat needs (a cat spot, food, water, home, bed) and anyone left outside, on the nearest free tile.
 * @returns {{moved:string[], shrink:boolean}|null} null when the size is already n × n
 */
export function resize(world, n) {
  const { width: W, height: H, map, zoneMap } = world;
  if (W === n && H === n) return null;
  const walkable = (id) => !id || !sp(world, id)?.solid;
  const ox = Math.floor((n - W) / 2), oy = Math.floor((n - H) / 2);
  const inside = (x, y) => x >= 0 && y >= 0 && x < n && y < n, clampN = (v) => Math.max(0, Math.min(n - 1, v));
  const m = new Array(n * n).fill(null), z = new Array(n * n).fill(null);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = x + ox, ny = y + oy;
    if (inside(nx, ny)) { m[ny * n + nx] = map[y * W + x]; z[ny * n + nx] = zoneMap[y * W + x]; }
  }
  const middleOf = (has) => {
    let sx = 0, sy = 0, c = 0;
    for (let i = 0; i < W * H; i++) if (has(i)) { sx += i % W; sy += (i / W) | 0; c++; }
    return c ? [clampN(Math.round(sx / c) + ox), clampN(Math.round(sy / c) + oy), c] : null;
  };
  const moved = [];
  world.zones.forEach((zn) => {
    if (z.includes(zn.id)) return;
    const at = middleOf((i) => zoneMap[i] === zn.id); if (!at) return;
    for (let k = 0; k < Math.min(4, at[2]); k++) {
      const i = nearestCell(n, at[0], at[1], (j) => !z[j] && walkable(m[j]));
      if (i >= 0) z[i] = zn.id;
    }
    moved.push(zn.name);
  });
  ['food', 'water', 'home', 'nap'].forEach((tag) => {
    const has = (id) => hasTag(sp(world, id), tag);
    if (!map.some(has) || m.some(has)) return;
    let pick = -1, pd = Infinity;
    for (let i = 0; i < W * H; i++) if (has(map[i])) { const d = (i % W - W / 2) ** 2 + (((i / W) | 0) - H / 2) ** 2; if (d < pd) { pd = d; pick = i; } }
    const i = nearestCell(n, clampN(pick % W + ox), clampN(((pick / W) | 0) + oy), (j) => !m[j] && !z[j]);
    if (i >= 0) { m[i] = map[pick]; moved.push(sp(world, map[pick])?.name || tag); }
  });
  const shrink = n < W || n < H;
  world.width = n; world.height = n; world.map = m; world.zoneMap = z;
  const kept = [];
  world.actors.forEach((a) => {
    let x = a.x + ox, y = a.y + oy;
    const free = (i) => walkable(m[i]) && !kept.some((k) => k.y * n + k.x === i);
    if (!inside(x, y) || !free(y * n + x)) {
      const i = nearestCell(n, clampN(x), clampN(y), free);
      if (i < 0) { if (a.type !== 'cat') return; x = clampN(x); y = clampN(y); } else { x = i % n; y = (i / n) | 0; }
      if (a.type === 'cat') moved.push(world.meta.catName || 'the cat');
    }
    kept.push({ ...a, x, y });
  });
  world.actors = kept;
  /* favourite spots follow the map (every cat's, the current one's included) */
  const shiftFavs = (life) => { if (life?.favs) life.favs = life.favs.map((f) => ({ ...f, x: f.x + ox, y: f.y + oy })).filter((f) => inside(f.x, f.y)); };
  shiftFavs(world.meta.life);
  Object.values(world.meta.cats || {}).forEach((c) => shiftFavs(c.life));
  return { moved: [...new Set(moved)], shrink };
}

/* ---------- cat spots (zones) ---------- */

export const zoneById = (world, id) => world.zones.find((z) => z.id === id) || null;
export const zoneCells = (world, id) => world.zoneMap.reduce((n, v) => n + (v === id ? 1 : 0), 0);
const uniqueZoneId = (world, name, except) => uniqueId((id) => world.zones.some((z) => z !== except && z.id === id), slug(name, 'zone'), '-');

/** A new cat spot (name ≤ 32, unique; id = slug of the name; tint cycles ZONE_COLORS). @returns {Object|null} null at MAX_ZONES */
export function addZone(world, name = 'New spot', rnd = Math.random) {
  if (world.zones.length >= MAX_ZONES) return null;
  const nm = uniqueIn((n) => world.zones.some((z) => z.name === n), name, 32, rnd);
  const z = { id: uniqueZoneId(world, nm), name: nm, color: ZONE_COLORS[world.zones.length % ZONE_COLORS.length], tags: [] };
  world.zones.push(z);
  return z;
}
/** Rename a spot; its id follows the name and its painted cells move with it. @returns {string|null} the new id */
export function renameZone(world, id, name, rnd = Math.random) {
  const z = zoneById(world, id); if (!z) return null;
  z.name = uniqueIn((n) => world.zones.some((o) => o !== z && o.name === n), String(name || '').trim().slice(0, 32) || 'Untitled', 32, rnd);
  const nid = uniqueZoneId(world, z.name, z);
  if (nid !== z.id) { world.zoneMap = world.zoneMap.map((v) => (v === z.id ? nid : v)); z.id = nid; }
  return z.id;
}
export function setZoneColor(world, id, color) {
  const z = zoneById(world, id);
  if (z && /^#[0-9a-f]{6}$/i.test(color)) z.color = color.toLowerCase();
}
export function setZoneTags(world, id, tags) {
  const z = zoneById(world, id); if (z) z.tags = cleanTags(tags);
}
export function clearZone(world, id) { world.zoneMap = world.zoneMap.map((v) => (v === id ? null : v)); }
export function deleteZone(world, id) {
  world.zones = world.zones.filter((z) => z.id !== id);
  clearZone(world, id);
}
/** Paint (zoneId) or erase (null) one cell of the cat spot layer. */
export function paintZone(world, x, y, zoneId) {
  const i = y * world.width + x;
  if (world.zoneMap[i] === zoneId) return false;
  world.zoneMap[i] = zoneId;
  return true;
}
export function fillZone(world, x, y, zoneId) {
  const { width: W, height: H } = world, start = y * W + x;
  if (world.zoneMap[start] === zoneId) return false;
  floodSame(W, H, world.zoneMap, start).forEach((i) => { world.zoneMap[i] = zoneId; });
  return true;
}

/* ---------- sprites ---------- */

/** Is this sprite id one of the cat's poses? */
export const catUses = (world, id) => Object.values(world.cat || {}).some((v) => (Array.isArray(v) ? v : [v]).includes(id));
/* used as a frame by another sprite (a sprite listing itself as its first frame doesn't count) */
const frameElsewhere = (world, id, except) => world.sprites.some((s) => s !== except && s.id !== id && (s.frames || []).includes(id));
/** Locked sprites (a cat pose, a frame of another sprite) cannot be deleted. */
export const isLocked = (world, s) => catUses(world, s.id) || frameElsewhere(world, s.id);

/** Room for `n` more sprites? (MAX_SPRITES, the most a file is read with) */
export const roomFor = (world, n = 1) => world.sprites.length + n <= MAX_SPRITES;
const blank = (id, name, extra = {}) => ({ id, name, px: new Array(T * T).fill(null), solid: false, hidden: false, actor: null, frames: null, tags: [], ...extra });

/** A blank sprite "New element" (id custom_N), placed after the last visible sprite. @returns {Object|null} null when full */
export function newSprite(world, rnd = Math.random) {
  if (!roomFor(world)) return null;
  let n = 1; while (world.byId.has(`custom_${n}`)) n++;
  const s = blank(`custom_${n}`, uniqueIn(spriteNameTaken(world), 'New element', 24, rnd));
  let at = -1; world.sprites.forEach((o, i) => { if (!o.hidden) at = i; });
  world.sprites.splice(at + 1, 0, s);
  rebuildIndex(world);
  return s;
}
/** A copy (id <base>_copyN): pixels, solid and tags; not its actor role or frames. @returns {Object|null} null when full */
export function duplicateSprite(world, id, rnd = Math.random) {
  const src = sp(world, id); if (!src || !roomFor(world)) return null;
  let n = 2, nid; do { nid = `${src.id.replace(/_\d+$/, '')}_copy${n++}`; } while (world.byId.has(nid));
  const copy = { ...blank(nid, uniqueIn(spriteNameTaken(world), src.name, 24, rnd)), px: src.px.slice(), solid: src.solid, tags: (src.tags || []).slice() };
  world.sprites.splice(world.sprites.indexOf(src) + 1, 0, copy);
  rebuildIndex(world);
  return copy;
}
/** Rename: at most 24 characters, empty → "Untitled", a clash gets a short tag. @returns {string} the name given */
export function renameSprite(world, id, name, rnd = Math.random) {
  const s = sp(world, id); if (!s) return '';
  s.name = uniqueIn(spriteNameTaken(world, s), String(name || '').trim() || 'Untitled', 24, rnd);
  return s.name;
}
/** Delete a sprite with its own frames (unless used elsewhere), its map cells and actors. Locked sprites are refused. */
export function deleteSprite(world, id) {
  const s = sp(world, id); if (!s || isLocked(world, s)) return false;
  const gone = new Set([s.id, ...(s.frames || []).filter((f) => f !== s.id && !catUses(world, f) && !frameElsewhere(world, f, s))]);
  world.sprites = world.sprites.filter((o) => !gone.has(o.id));
  world.map = world.map.map((v) => (gone.has(v) ? null : v));
  world.actors = world.actors.filter((a) => !gone.has(a.sprite));
  rebuildIndex(world);
  return true;
}

/* ---------- animation frames and cat poses ---------- */

/** The sprite that owns an animation (the sprite itself if it isn't a frame). */
export function animOwner(world, s) {
  if (!s) return null;
  if (s.frames && s.frames.length) return s;
  return world.sprites.find((o) => o.frames && o.frames.includes(s.id)) || s;
}
/** Frame ids of an owner, in order (just the owner when not animated). */
export const framesOf = (world, owner) => (owner.frames && owner.frames.length ? owner.frames.filter((f) => world.byId.has(f)) : [owner.id]);

/** Add a frame after the selected one, copying it. For a cat pose, adds a walk step. @returns {string|null} new id, null when full */
export function addFrame(world, selectedId) {
  const sel = sp(world, selectedId);
  if (!sel || !roomFor(world)) return null;
  if (sel.actor === 'cat' || catUses(world, sel.id)) return addWalkStep(world, selectedId);
  const owner = animOwner(world, sel);
  if (!owner || owner.hidden || (owner.frames?.length || 1) >= MAX_FRAMES) return null;
  if (!owner.frames || !owner.frames.length) owner.frames = [owner.id];
  let n = owner.frames.length + 1; while (world.byId.has(`${owner.id}_${n}`)) n++;
  const id = `${owner.id}_${n}`, at = owner.frames.indexOf(sel.id), pos = at < 0 ? owner.frames.length : at + 1;
  const src = at < 0 ? owner : sel;
  const fr = { ...blank(id, `${owner.name}, frame ${owner.frames.length + 1}`.slice(0, 24), { hidden: true }), px: src.px.slice() };
  owner.frames.splice(pos, 0, id);
  const last = Math.max(...owner.frames.map((f) => world.sprites.findIndex((o) => o.id === f)));
  world.sprites.splice(last + 1, 0, fr);
  rebuildIndex(world);
  return id;
}
/** Delete a frame (never the owner's first). For a walk step, deletes the step. */
export function deleteFrame(world, id) {
  const s = sp(world, id); if (!s) return false;
  if (Array.isArray(world.cat?.walk) && world.cat.walk.includes(id)) return deleteWalkStep(world, id);
  const owner = animOwner(world, s);
  if (!owner || s === owner || !owner.frames || !owner.frames.includes(s.id) || catUses(world, s.id)) return false;
  owner.frames = owner.frames.filter((f) => f !== s.id);
  if (!owner.frames.length || (owner.frames.length === 1 && owner.frames[0] === owner.id)) owner.frames = null;
  if (!frameElsewhere(world, s.id)) {
    world.sprites = world.sprites.filter((o) => o !== s);
    world.map = world.map.map((v) => (v === s.id ? null : v));
  }
  rebuildIndex(world);
  return true;
}

const POSE_LABEL = { sit: 'Sit', walk: 'Walk', sleep: 'Sleep', zzz: 'Bubble', groom: 'Groom', stretch: 'Stretch', loaf: 'Loaf', crouch: 'Crouch', pounce: 'Pounce', roll: 'Roll' };
/** Every cat pose sprite, for the pose strip: [{id, key, step, label}] ("Start" for an actor sprite no pose lists). */
export function catPoseList(world) {
  const out = [], cat = world.sprites.find((s) => s.actor === 'cat'), cfg = world.cat || {};
  if (cat && !catUses(world, cat.id)) out.push({ id: cat.id, key: null, step: null, label: 'Start' });
  Object.entries(cfg).forEach(([k, v]) => {
    const arr = Array.isArray(v) ? v : [v];
    arr.forEach((id, i) => { if (world.byId.has(id)) out.push({ id, key: k, step: Array.isArray(v) ? i : null, label: (POSE_LABEL[k] || k) + (Array.isArray(v) ? ` ${i + 1}` : '') }); });
  });
  return out;
}
/** Add a walk step after the selected step (copy of it, or of the last step). @returns {string|null} new id, null when full */
export function addWalkStep(world, selectedId) {
  const cfg = world.cat || (world.cat = {});
  if (!roomFor(world) || (Array.isArray(cfg.walk) ? cfg.walk.length : cfg.walk ? 1 : 0) >= MAX_WALK) return null;
  if (!Array.isArray(cfg.walk)) cfg.walk = cfg.walk ? [cfg.walk] : [];
  const walk = cfg.walk, cat = world.sprites.find((s) => s.actor === 'cat'), at = walk.indexOf(selectedId);
  const src = sp(world, at >= 0 ? selectedId : (walk[walk.length - 1] || cat?.id || selectedId));
  let n = walk.length + 1; while (world.byId.has(`cat_walk${n}`)) n++;
  const id = `cat_walk${n}`;
  const fr = { ...blank(id, uniqueIn(spriteNameTaken(world), `Cat walking ${walk.length + 1}`, 24), { hidden: true }), px: src ? src.px.slice() : new Array(T * T).fill(null) };
  const lastIdx = Math.max(-1, ...world.sprites.map((s, i) => (catUses(world, s.id) ? i : -1)));
  walk.splice(at >= 0 ? at + 1 : walk.length, 0, id);
  if (!cfg.sit && cat) cfg.sit = cat.id;
  world.sprites.splice(lastIdx + 1, 0, fr);
  rebuildIndex(world);
  return id;
}
/** Delete a walk step (at least one stays). */
export function deleteWalkStep(world, id) {
  const walk = Array.isArray(world.cat?.walk) ? world.cat.walk : null;
  const at = walk ? walk.indexOf(id) : -1;
  if (!walk || walk.length < 2 || at < 0) return false;
  walk.splice(at, 1);
  const s = sp(world, id);
  if (s && !catUses(world, id) && !frameElsewhere(world, id) && !s.actor) {
    world.sprites = world.sprites.filter((o) => o !== s);
    world.map = world.map.map((v) => (v === id ? null : v));
  }
  rebuildIndex(world);
  return true;
}

/* ---------- pixels ---------- */

/** Set one pixel (i = y * 8 + x) to a palette key or null. @returns {boolean} changed */
export function setPixel(s, i, key) {
  if (i < 0 || i >= T * T || s.px[i] === (key ?? null)) return false;
  s.px[i] = key ?? null;
  return true;
}
const remap = (s, fn) => { const old = s.px.slice(); s.px = old.map((_, i) => old[fn(i % T, (i / T) | 0)]); };
export const flipH = (s) => remap(s, (x, y) => y * T + (T - 1 - x));
export const flipV = (s) => remap(s, (x, y) => (T - 1 - y) * T + x);
/** Shift by dx, dy pixels with wrap-around. */
export const shiftPixels = (s, dx, dy) => remap(s, (x, y) => (((y - dy) % T + T) % T) * T + (((x - dx) % T + T) % T));
export const clearPixels = (s) => { s.px.fill(null); };

/* ---------- recipe picks ---------- */

/** Add or remove a sprite from a recipe role's picks. @returns {boolean} false when unknown role or MAX_PICKS reached */
export function toggleRecipePick(world, key, id) {
  const list = world.recipe[key]; if (!Array.isArray(list)) return false;
  const at = list.indexOf(id);
  if (at >= 0) list.splice(at, 1); else if (list.length >= MAX_PICKS) return false; else list.push(id);
  return true;
}
