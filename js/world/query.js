// Read-only questions about a world (the in-memory shape in docs/product.md section 10).
// Pure functions: no DOM, no mutation.

export const CAT_TAGS = ['food', 'water', 'nap', 'hide', 'toy'];
export const MOVE_TAGS = ['fly', 'hop', 'walk'];
export const HABITAT_TAGS = ['pond', 'flowers', 'woods'];
export const CREATURE_TAGS = [...MOVE_TAGS, ...HABITAT_TAGS, 'scary'];

export const sprite = (world, id) => (id == null ? null : world.byId.get(id) || null);
export const inBounds = (world, x, y) => x >= 0 && y >= 0 && x < world.width && y < world.height;
export const hasTag = (s, tag) => !!s?.tags?.includes(tag);

export function spriteAt(world, x, y) {
  if (!inBounds(world, x, y)) return null;
  return sprite(world, world.map[y * world.width + x]);
}

/** Out of bounds counts as solid. */
export function isSolid(world, x, y) {
  if (!inBounds(world, x, y)) return true;
  return !!spriteAt(world, x, y)?.solid;
}
export const isOpen = (world, x, y) => !isSolid(world, x, y);
export const isOpenIdx = (world, i) => !sprite(world, world.map[i])?.solid;

/**
 * Cells that serve a tag (food, water, nap, hide, toy, home):
 * (a) open cells inside a cat spot carrying the tag,
 * (b) open tiles carrying the tag,
 * (c) the open 4-neighbours of solid tiles carrying the tag (the cat drinks beside water).
 * @returns {number[]} sorted unique cell indices
 */
export function cellsFor(world, tag) {
  const { width: w, height: h } = world;
  const out = new Set();
  const zoneTagged = new Set(world.zones.filter((z) => z.tags?.includes(tag)).map((z) => z.id));
  for (let i = 0; i < w * h; i++) {
    const s = sprite(world, world.map[i]);
    const open = !s?.solid;
    if (open && zoneTagged.size && zoneTagged.has(world.zoneMap[i])) out.add(i);
    if (!hasTag(s, tag)) continue;
    if (open) { out.add(i); continue; }
    const x = i % w, y = (i - x) / w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (inBounds(world, nx, ny) && isOpen(world, nx, ny)) out.add(ny * w + nx);
    }
  }
  return [...out].sort((a, b) => a - b);
}

export const catSprite = (world) => world.sprites.find((s) => s.actor === 'cat') || null;
export const catActor = (world) => world.actors.find((a) => a.type === 'cat') || null;
export const creatureSprites = (world) => world.sprites.filter((s) => s.actor === 'creature');

/** How a creature moves: 'fly' crosses anything, 'hop' jumps 2 tiles, otherwise 'walk'. */
export const moveOf = (s) => (hasTag(s, 'fly') ? 'fly' : hasTag(s, 'hop') ? 'hop' : 'walk');
export const habitatOf = (s) => HABITAT_TAGS.find((t) => hasTag(s, t)) || null;
export const isScary = (s) => hasTag(s, 'scary');

const POSE_FALLBACK = {
  groom: ['sit'], stretch: ['sit'], loaf: ['sleep', 'sit'], crouch: ['loaf', 'sit'],
  pounce: ['crouch', 'sit'], roll: ['sleep', 'sit'], sleep: ['sit'], sit: [],
};

/**
 * Sprite id for a cat pose, falling back to related poses and finally the cat actor sprite.
 * For 'walk' pass the step number; steps cycle through world.cat.walk.
 */
export function poseSprite(world, pose, step = 0) {
  const cfg = world.cat || {};
  const usable = (id) => (id && world.byId.has(id) ? id : null);
  if (pose === 'walk') {
    const steps = (Array.isArray(cfg.walk) ? cfg.walk : [cfg.walk]).filter((id) => world.byId.has(id));
    if (steps.length) return steps[((step % steps.length) + steps.length) % steps.length];
    pose = 'sit';
  }
  for (const p of [pose, ...(POSE_FALLBACK[pose] || ['sit'])]) {
    const id = usable(cfg[p]);
    if (id) return id;
  }
  return catSprite(world)?.id || null;
}

/** Animation frame of a sprite for a tick counter (frames cycle once per tick). */
export function frameOf(world, s, tick) {
  if (!s?.frames?.length) return s?.id ?? null;
  const id = s.frames[((tick % s.frames.length) + s.frames.length) % s.frames.length];
  return world.byId.has(id) ? id : s.id;
}
