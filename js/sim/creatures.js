// Creatures (ported from the old engine): friendly ones wander near their habitat and flee from pounces;
// scary ones wait at their post, creep up on the cat and frighten it, then go back. Rules run on the old
// 400 ms beat; drawn positions glide between cells.

import { N4, N8, bfs, pathFrom } from '../core/grid.js';
import { sprite, moveOf, habitatOf, isScary, isOpenIdx, inBounds } from '../world/query.js';
import { habitatSources } from '../world/roles.js';
import { BEAT, SCARY, CREATURE } from './cat/tuning.js';

const cheb = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));

/**
 * Habitat distance fields: Chebyshev distance from each cell to the nearest pond / flowers / woods cell,
 * or null when the world has none (the creature then roams freely).
 */
export function habitatFields(world) {
  const { width: w, height: h } = world, src = habitatSources(world);
  const field = (cells) => (cells.length ? bfs(w, h, cells, () => true, Infinity, N8).dist : null);
  return { pond: field(src.pond), flowers: field(src.flowers), woods: field(src.woods) };
}

/** Creatures from the world's actors. */
export function createCreatures(world, rnd) {
  return world.actors.filter((a) => a.type === 'creature' && sprite(world, a.sprite)).map((a) => {
    const s = sprite(world, a.sprite);
    return {
      sprite: a.sprite, cx: a.x, cy: a.y, x: a.x, y: a.y, face: 1, moves: moveOf(s), scary: isScary(s), hab: habitatOf(s),
      hx: a.x, hy: a.y, mode: 'wait', cool: 0, stuck: 0, flee: 0, age: Math.floor(rnd() * 6), frame: 0, beat: rnd() * BEAT,
    };
  });
}

/** Re-read sprite flags after an edit. */
export function refreshCreatures(world, list) {
  for (const c of list) {
    const s = sprite(world, c.sprite);
    if (!s) continue;
    c.moves = moveOf(s); c.scary = isScary(s); c.hab = habitatOf(s);
    if (!c.scary) c.mode = 'wait';
  }
}

/**
 * Advance creatures.
 * @param {object} host { world, rnd, hab, cat: {x,y}|null (cell), catScared():boolean, scare(c), say(key, vars) }
 * @param {object[]} list @param {number} dt
 */
export function stepCreatures(host, list, dt) {
  for (const c of list) {
    c.beat += dt;
    while (c.beat >= BEAT) { c.beat -= BEAT; beat(host, c); }
    glide(c, dt);
  }
}

function glide(c, dt) {
  const dx = c.cx - c.x, dy = c.cy - c.y, d = Math.hypot(dx, dy);
  const v = (CREATURE.speed[c.moves] || 3) * dt;
  if (d > 3) { c.x = c.cx; c.y = c.cy; return; }
  if (d <= v) { c.x = c.cx; c.y = c.cy; } else { c.x += (dx / d) * v; c.y += (dy / d) * v; }
}

const label = (host, c) => (sprite(host.world, c.sprite)?.name || 'creature').toLowerCase();

function tryMove(host, c, dx, dy) {
  const nx = c.cx + dx, ny = c.cy + dy, { world } = host;
  if ((!dx && !dy) || !inBounds(world, nx, ny)) return false;
  if (c.moves !== 'fly' && !isOpenIdx(world, ny * world.width + nx)) return false;
  if (host.cat && host.cat.x === nx && host.cat.y === ny) return false;
  if (nx !== c.cx) c.face = nx > c.cx ? 1 : -1;
  c.cx = nx; c.cy = ny;
  return true;
}

function habitatOK(host, c, nx, ny) {
  const d = c.hab && host.hab?.[c.hab];
  if (!d) return true;
  const w = host.world.width, to = d[ny * w + nx];
  return to <= CREATURE.habitat || to <= d[c.cy * w + c.cx];
}

function beat(host, c) {
  c.age++;
  if (!(c.scary && c.mode === 'wait')) c.frame++;
  if (c.scary) { scaryBeat(host, c); return; }
  const { rnd, cat } = host;
  const sign = () => (rnd() < 0.5 ? 1 : -1);
  if (c.flee > 0 && cat) {
    c.flee--;
    const dx = Math.sign(c.cx - cat.x) || sign(), dy = Math.sign(c.cy - cat.y) || sign();
    if (!tryMove(host, c, dx, dy)) tryMove(host, c, dx, 0) || tryMove(host, c, 0, dy);
    return;
  }
  const roam = (dx, dy) => inBounds(host.world, c.cx + dx, c.cy + dy) && habitatOK(host, c, c.cx + dx, c.cy + dy) && tryMove(host, c, dx, dy);
  const dir = () => N4[Math.floor(rnd() * 4)];
  if (c.moves === 'fly') { if (rnd() < CREATURE.flyOdds) roam(Math.floor(rnd() * 3) - 1, Math.floor(rnd() * 3) - 1); }
  else if (c.moves === 'hop') { if (c.age % CREATURE.hopEvery === 0 && rnd() < CREATURE.hopOdds) { const [dx, dy] = dir(); roam(dx * 2, dy * 2); } }
  else if (c.age % CREATURE.walkEvery === 0 && rnd() < CREATURE.walkOdds) { const [dx, dy] = dir(); roam(dx, dy); }
}

/** Walking path from the creature towards a cell (or a cell beside it). */
function creepTo(host, c, tx, ty, beside) {
  if (beside && Math.abs(tx - c.cx) + Math.abs(ty - c.cy) <= 1) return true;
  if (c.moves === 'fly') {
    const dx = Math.sign(tx - c.cx), dy = Math.sign(ty - c.cy);
    return tryMove(host, c, dx, dy) || (!!dx && tryMove(host, c, dx, 0)) || (!!dy && tryMove(host, c, 0, dy));
  }
  const { world } = host, w = world.width, open = (i) => isOpenIdx(world, i);
  const f = bfs(w, world.height, c.cy * w + c.cx, open);
  const goals = beside ? N4.map(([dx, dy]) => [tx + dx, ty + dy]).filter(([x, y]) => inBounds(world, x, y) && open(y * w + x)).map(([x, y]) => y * w + x) : [ty * w + tx];
  let g = -1;
  for (const i of goals) if (f.dist[i] >= 0 && (g < 0 || f.dist[i] < f.dist[g])) g = i;
  const p = g >= 0 ? pathFrom(f.prev, c.cy * w + c.cx, g) : null;
  if (!p?.length) return false;
  const nx = p[0] % w, ny = (p[0] - nx) / w;
  return tryMove(host, c, nx - c.cx, ny - c.cy);
}

function canCreep(host, c) {
  if (c.moves === 'fly') return true;
  const { world, cat } = host, w = world.width, open = (i) => isOpenIdx(world, i);
  const f = bfs(w, world.height, c.cy * w + c.cx, open, SCARY.loses * 2);
  return N4.some(([dx, dy]) => {
    const x = cat.x + dx, y = cat.y + dy;
    return inBounds(world, x, y) && open(y * w + x) && f.dist[y * w + x] >= 0;
  });
}

function scaryBeat(host, c) {
  const { cat } = host;
  if (c.mode === 'chase') {
    if (!cat || host.catScared()) { c.mode = 'return'; return; }
    if (Math.abs(cat.x - c.cx) + Math.abs(cat.y - c.cy) <= 1) { host.scare(c); c.mode = 'return'; return; }
    if (cheb(c.cx, c.cy, cat.x, cat.y) > SCARY.loses || c.stuck > 3) {
      c.mode = 'return'; c.stuck = 0; host.say('scary.gotAway', { creature: label(host, c) }); return;
    }
    if (c.age % 3 !== 0) c.stuck = creepTo(host, c, cat.x, cat.y, true) ? 0 : c.stuck + 1;  // two steps in three
    return;
  }
  if (c.mode === 'return') {
    if (c.cx === c.hx && c.cy === c.hy) { c.mode = 'wait'; c.cool = SCARY.homeBeats; c.stuck = 0; return; }
    if (c.age % 3 === 0) return;
    if (creepTo(host, c, c.hx, c.hy, false)) c.stuck = 0;
    else if (++c.stuck > SCARY.stuck) { c.hx = c.cx; c.hy = c.cy; c.mode = 'wait'; c.cool = SCARY.homeBeats; c.stuck = 0; }
    return;
  }
  if (c.cool > 0) { c.cool--; return; }
  if (!cat) return;
  if (cheb(c.cx, c.cy, cat.x, cat.y) <= SCARY.sees && !host.catScared() && canCreep(host, c)) {
    c.mode = 'chase'; c.stuck = 0;
    if (cat.x !== c.cx) c.face = cat.x > c.cx ? 1 : -1;
    host.say('scary.spots', { creature: label(host, c) });
  } else if (c.age % 4 === 0 && cat.x !== c.cx && cheb(c.cx, c.cy, cat.x, cat.y) <= SCARY.watch) c.face = cat.x > c.cx ? 1 : -1;
}

/** A tap on a creature (facts 2.1 "Shoo"). @returns {string} the line key to say */
export function shoo(c) {
  if (c.scary) {
    if (c.mode === 'chase') { c.mode = 'return'; return 'shoo.scary'; }
    return 'shoo.stare';
  }
  c.flee = CREATURE.shooBeats;
  return c.moves === 'fly' ? 'shoo.fly' : c.moves === 'hop' ? 'shoo.hop' : 'shoo.walk';
}
