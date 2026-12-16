// Roles: the one word that tells the engine what a sprite is (water, food bowl, bed, hiding place, creature …).
// A role sets the sprite's solid flag and its engine tags; free tags stay. Also the library groups and the
// world check (problems that change the cat's life, in plain sentences). Pure: no DOM.

import { bfs } from '../core/grid.js';
import { cellsFor, hasTag, habitatOf, catActor, MOVE_TAGS, HABITAT_TAGS, CREATURE_TAGS } from './query.js';
import { roleIds, MEADOW_ROLES } from './generator.js';
import { catUses } from './edit.js';
import { MAX_TAGS } from './format.js';

/** Tags a role owns; changing role removes these and adds the new role's. */
const ROLE_TAGS = ['home', 'nap', 'water', 'food', 'hide', 'toy', 'plant', ...CREATURE_TAGS];

/**
 * The role table. solid: the flag the role sets; tags: the tags it adds. `cat` is listed but not selectable.
 * @type {{id:string, label:string, solid:boolean, tags:string[], about:string, selectable:boolean}[]}
 */
export const ROLES = [
  { id: 'ground', label: 'Ground detail', solid: false, tags: [], about: 'The cat walks over it.' },
  { id: 'plant', label: 'Plant', solid: false, tags: ['plant'], about: 'The cat walks over it. It can grow in the meadow.' },
  { id: 'toy', label: 'Toy plant', solid: false, tags: ['toy'], about: 'The cat bats at it.' },
  { id: 'obstacle', label: 'Obstacle', solid: true, tags: [], about: 'Blocks the way.' },
  { id: 'cover', label: 'Hiding place', solid: true, tags: ['hide'], about: 'Blocks the way. The cat sits beside it, rubs a cheek on it and runs to it when scared.' },
  { id: 'water', label: 'Water', solid: true, tags: ['water'], about: 'The cat drinks and fishes at its edge. Never walked on.' },
  { id: 'food', label: 'Food bowl', solid: false, tags: ['food'], about: 'The cat eats standing on it.' },
  { id: 'bed', label: 'Bed', solid: false, tags: ['nap'], about: 'The cat naps on it.' },
  { id: 'home', label: 'Home', solid: true, tags: ['home', 'nap'], about: 'The cat naps beside it, runs to it when scared and brings gifts to it.' },
  { id: 'creature', label: 'Creature', solid: false, tags: [], about: 'An animal that lives on the map.' },
  { id: 'cat', label: 'The cat', solid: false, tags: [], about: 'There is one cat.' },
].map((r) => ({ ...r, selectable: r.id !== 'cat' }));
const byRole = Object.fromEntries(ROLES.map((r) => [r.id, r]));

/**
 * Read a role back from any sprite's flags and tags (old files included). Hidden sprites have none.
 * @returns {string|null} role id
 */
export function roleOf(world, s) {
  if (!s || s.hidden) return null;
  if (s.actor === 'cat') return 'cat';
  if (s.actor === 'creature') return 'creature';
  if (hasTag(s, 'home')) return 'home';
  if (hasTag(s, 'water')) return 'water';
  if (hasTag(s, 'food')) return 'food';
  if (hasTag(s, 'nap')) return 'bed';
  if (hasTag(s, 'hide') && s.solid) return 'cover';
  if (hasTag(s, 'toy')) return 'toy';
  if (s.solid) return 'obstacle';
  if (hasTag(s, 'plant') || MEADOW_ROLES.some((k) => (world.recipe?.[k] || []).includes(s.id))) return 'plant';
  return 'ground';
}

/**
 * Give a sprite a role: rewrites solid, the role's tags and the actor flag, keeping unrelated free tags.
 * Becoming a creature removes it from the terrain; leaving creature removes its actors.
 * @param {{move?:'fly'|'hop'|'walk', habitat?:'pond'|'flowers'|'woods'|null, scary?:boolean}} [opts] for creatures
 * @returns {boolean} false for hidden sprites, cat sprites and cat poses, or an unknown/unselectable role
 */
export function applyRole(world, s, role, opts = {}) {
  const r = byRole[role];
  if (!s || s.hidden || !r || !r.selectable || s.actor === 'cat' || catUses(world, s.id)) return false;
  const wasCreature = s.actor === 'creature';
  const keepMove = MOVE_TAGS.find((t) => hasTag(s, t)), keepHab = habitatOf(s), keepScary = hasTag(s, 'scary');
  s.tags = (s.tags || []).filter((t) => !ROLE_TAGS.includes(t)).concat(r.tags);
  s.solid = r.solid;
  if (role === 'creature') {
    s.actor = 'creature';
    const hab = opts.habitat === undefined ? keepHab : opts.habitat;
    s.tags.push(opts.move || keepMove || 'walk');
    if (hab && HABITAT_TAGS.includes(hab)) s.tags.push(hab);
    if (opts.scary ?? keepScary) s.tags.push('scary');
    world.map = world.map.map((v) => (v === s.id ? null : v));
  } else {
    s.actor = null;
    if (wasCreature) world.actors = world.actors.filter((a) => a.sprite !== s.id);
  }
  s.tags = s.tags.slice(-MAX_TAGS);               /* the role's tags come last and are kept */
  return true;
}

/** Library groups, in display order. */
export const GROUPS = ['Creatures', 'Home', 'Water', 'Trees and rocks', 'Plants'];
/** The library group of a sprite. */
export function groupOf(s) {
  if (s.actor === 'creature') return 'Creatures';
  if (s.actor === 'cat' || ['food', 'nap', 'home'].some((t) => hasTag(s, t))) return 'Home';
  if (hasTag(s, 'water')) return 'Water';
  if (s.solid) return 'Trees and rocks';
  return 'Plants';
}

/**
 * Where each habitat is on this map: pond = recipe water or any water tile; flowers = recipe flowers;
 * woods = solid recipe forest or groves. Empty list = no such habitat (a creature living there roams freely).
 * @returns {{pond:number[], flowers:number[], woods:number[]}} cell indices
 */
export function habitatSources(world) {
  const ids = (key) => new Set(roleIds(world, key)), wat = ids('water'), flo = ids('flower'), wood = new Set([...ids('edge'), ...ids('grove')]);
  const src = { pond: [], flowers: [], woods: [] };
  world.map.forEach((id, i) => {
    const s = id && world.byId.get(id); if (!s) return;
    if (wat.has(id) || hasTag(s, 'water')) src.pond.push(i);
    if (flo.has(id)) src.flowers.push(i);
    if (wood.has(id) && s.solid) src.woods.push(i);
  });
  return src;
}

const HABITAT_WORD = { pond: 'water', flowers: 'flowers', woods: 'trees' };
const HABITAT_FIX = { pond: 'Paint some water.', flowers: 'Pick flowers in the recipe.', woods: 'Pick forest trees in the recipe.' };

/**
 * Problems that change the cat's life, each with a plain fix. Sentences use the cat's name, never a pronoun.
 * @returns {{id:string, level:'warn'|'info', text:string, fix:string}[]}
 */
export function checkWorld(world) {
  const out = [], name = world.meta.catName || 'The cat', cat = catActor(world);
  const add = (id, level, text, fix) => out.push({ id, level, text, fix });
  const food = cellsFor(world, 'food'), water = cellsFor(world, 'water');
  if (!cat) add('no-cat', 'warn', 'There is no cat on the map.', 'Place the cat from the library.');
  if (!food.length) add('no-food', 'warn', `There is no food bowl. ${name} can only eat treats here.`, 'Place a food bowl from the library.');
  if (!water.length) add('no-water', 'warn', `There is no water. ${name} never gets thirsty here, and never drinks.`, 'Paint some water near the cat.');
  if (cat) {
    const { width: W, height: H } = world;
    const d = bfs(W, H, cat.y * W + cat.x, (j) => !world.byId.get(world.map[j])?.solid).dist;
    let reached = 0; for (let i = 0; i < W * H; i++) if (d[i] >= 0) reached++;
    if (food.length && !food.some((i) => d[i] >= 0)) add('food-unreachable', 'warn', `${name} cannot reach the food bowl.`, 'Clear a path from the cat to the bowl.');
    if (water.length && !water.some((i) => d[i] >= 0)) add('water-unreachable', 'warn', `${name} cannot reach the water.`, 'Clear a path from the cat to the water.');
    if (reached < 12) add('walled-in', 'warn', `${name} is walled in.`, `Clear some ground around ${name}.`);
  }
  if (!cellsFor(world, 'nap').length && !cellsFor(world, 'home').length) add('no-bed', 'info', `There is no home or bed. ${name} naps on the spot.`, 'Place a home or a bed, or tag a cat spot nap.');
  const src = habitatSources(world), seen = new Set();
  world.actors.forEach((a) => {
    const s = world.byId.get(a.sprite), h = habitatOf(s);
    if (a.type !== 'creature' || !h || seen.has(s.id) || src[h].length) return;
    seen.add(s.id);
    add(`habitat-${s.id}`, 'info', `The ${s.name.toLowerCase()} has no ${HABITAT_WORD[h]} to live by here, so it roams the whole map.`, HABITAT_FIX[h]);
  });
  return out;
}
