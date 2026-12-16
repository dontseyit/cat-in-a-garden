// Who lives in a world: the cat library, switching cats (each cat keeps its name, life and drawn poses here),
// dressing the world's cat sprites and colour slots, and the personality words.
// Pure: mutates the world in place, no DOM.

import { CATS, CAT_KEYS, CAT_POSES, CAT_SLOT_NAMES } from '../content/catlib.js';
import { normLife, pxToRows, rowsToPx, rebuildIndex } from './format.js';
import { uniqueId, roomFor } from './edit.js';

export { CATS, CAT_KEYS, CAT_POSES };
export const CAT_IDS = Object.keys(CATS);
/** Trait key → personality word. */
export const TRAITS = { curious: 'Curious', playful: 'Playful', lazy: 'Lazy', affectionate: 'Cuddly' };

/** The two strongest traits as words, e.g. ["Curious", "Playful"]. */
export const traitWords = (traits) => Object.entries(traits).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => TRAITS[k]);

/** Name, traits and whether it lives here, for each library cat as this world knows it. */
export function catChoices(world) {
  const { meta } = world;
  return CAT_IDS.map((id) => {
    const here = id === meta.catId, kept = meta.cats?.[id];
    const traits = here ? meta.life.traits : kept ? kept.life.traits : CATS[id].traits;
    return { id, here, name: here ? meta.catName : kept ? kept.name : CATS[id].name, about: CATS[id].about, words: traitWords(traits) };
  });
}

const poseIds = (world, pose) => {
  const v = world.cat?.[pose];
  return (v ? (Array.isArray(v) ? v : [v]) : []).filter((id) => world.byId.has(id));
};
/** The rows of every pose this world's cat wears now: {sit: rows, walk: [rows…], …}. */
export function currentPoses(world) {
  const out = {};
  CAT_POSES.forEach((pose) => {
    const ids = poseIds(world, pose);
    if (!ids.length) return;
    const rows = ids.map((id) => pxToRows(world.byId.get(id).px));
    out[pose] = pose === 'walk' ? rows : rows[0];
  });
  return out;
}

const framesFor = (id, poses, pose) => {
  const own = poses?.[pose], lib = CATS[id].poses[pose];
  return pose === 'walk' ? (own && own.length ? own : lib) : [own || lib];
};
/** How many pose sprites dressing the world in cat `id` would have to create. */
function spritesNeeded(world, id, poses) {
  const actor = world.sprites.some((s) => s.actor === 'cat');
  return CAT_POSES.reduce((n, pose) => {
    const have = poseIds(world, pose).length || (pose === 'sit' && actor ? 1 : 0);
    return n + Math.max(0, framesFor(id, poses, pose).length - have);
  }, 0);
}

/**
 * Dress the world in a cat: its coat in the slots w m e h of every palette, and its poses on the cat's pose
 * sprites (missing pose sprites are created as cat_<pose>).
 * @param {Object} [poses] pose rows to use instead of the library's (a returning cat's own drawings)
 * @returns {boolean} false (and nothing changed) when the new pose sprites would pass MAX_SPRITES
 */
export function dressCat(world, id, poses = null) {
  const c = CATS[id];
  if (!roomFor(world, spritesNeeded(world, id, poses))) return false;
  CAT_KEYS.forEach((k) => {
    if (!world.slots.some((s) => s.key === k)) world.slots.push({ key: k, name: CAT_SLOT_NAMES[k] });
    world.palettes.forEach((p) => { p.hex[k] = c.coat[k]; });
  });
  const keys = new Set(world.slots.map((s) => s.key)), cfg = world.cat || (world.cat = {});
  const actor = world.sprites.find((s) => s.actor === 'cat');
  CAT_POSES.forEach((pose) => {
    const frames = framesFor(id, poses, pose);
    let ids = poseIds(world, pose);
    if (pose === 'sit' && !ids.length && actor) ids = [actor.id];
    frames.forEach((rows, i) => {
      let sid = ids[i];
      if (!sid) {
        sid = uniqueId((x) => world.byId.has(x), `cat_${pose}${frames.length > 1 ? i + 1 : ''}`);
        const s = { id: sid, name: `Cat ${pose}${frames.length > 1 ? ` ${i + 1}` : ''}`, px: [], solid: false, hidden: true, actor: null, frames: null, tags: [] };
        world.sprites.push(s); world.byId.set(sid, s);
        ids[i] = sid;
      }
      world.byId.get(sid).px = rowsToPx(rows, keys);
    });
    cfg[pose] = pose === 'walk' ? ids.slice(0, frames.length) : ids[0];
  });
  if (actor && cfg.sit !== actor.id) actor.px = rowsToPx(poses?.sit || c.poses.sit, keys);
  rebuildIndex(world);
  return true;
}

/**
 * Switch the world's cat. The leaving cat's name, life and drawn poses stay in meta.cats for its return;
 * a returning cat gets them back; a new cat starts with its library traits and bond 12. The bowl stays the world's.
 * @returns {boolean} false when id is unknown or already here, or its poses would pass MAX_SPRITES
 */
export function setCat(world, id) {
  const { meta } = world;
  if (!CATS[id] || id === meta.catId) return false;
  const back = meta.cats?.[id];
  if (!roomFor(world, spritesNeeded(world, id, back?.poses || null))) return false;
  const bowl = meta.life.bowl;
  meta.cats = meta.cats || {};
  meta.cats[meta.catId] = { name: meta.catName, life: meta.life, poses: currentPoses(world) };
  delete meta.cats[id];
  meta.catId = id;
  meta.catName = back ? back.name : CATS[id].name;
  meta.life = normLife(back ? back.life : { traits: CATS[id].traits, bond: 12 });
  meta.life.bowl = bowl;
  dressCat(world, id, back?.poses || null);
  return true;
}
