// Simulation tests: navigation, catch-up, touch and refusal, and seeded ten-minute runs on the starter worlds.
// Run with node tests/run.mjs, or alone with node tests/sim.test.mjs.

import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { astar, route } from '../js/sim/nav.js';
import { createSim } from '../js/sim/sim.js';
import { fromJSON, normLife } from '../js/world/format.js';
import { setCat } from '../js/world/cats.js';
import { isOpen } from '../js/world/query.js';
import { mulberry32 } from '../js/core/rng.js';
import starters from '../js/content/starters.js';

const NOON = new Date(2026, 11, 16, 13, 0).getTime();
const grid = (rows) => {
  const w = rows[0].length, h = rows.length;
  return { w, h, open: (i) => rows[Math.floor(i / w)][i % w] === '.' };
};
const world = (i, life) => {
  const wd = fromJSON(starters[i]);
  if (life) Object.assign(wd.meta.life, life);
  return wd;
};

function checkPath(g, from, cells) {
  let prev = from;
  for (const i of cells) {
    assert.ok(g.open(i), `cell ${i} is open`);
    const px = prev % g.w, py = Math.floor(prev / g.w), x = i % g.w, y = Math.floor(i / g.w);
    assert.ok(Math.max(Math.abs(x - px), Math.abs(y - py)) === 1, 'steps are neighbours');
    if (x !== px && y !== py) assert.ok(g.open(py * g.w + x) && g.open(y * g.w + px), `diagonal ${prev}→${i} cuts no corner`);
    prev = i;
  }
}

const tests = [
  ['A* goes around a wall and never cuts a solid corner', () => {
    const g = grid([
      '...#...',
      '...#...',
      '.#.#.#.',
      '...#...',
      '.......',
    ]);
    const from = 0, to = 6;
    const p = astar(g.w, g.h, g.open, from, to);
    assert.ok(p && p.at(-1) === to, 'a path exists');
    checkPath(g, from, p);
    // only a diagonal squeeze between two solid corners connects these: no path
    const tight = grid(['.#', '#.']);
    assert.equal(astar(2, 2, tight.open, 0, 3), null);
  }],

  ['string pulling makes fewer points than the raw path on open ground', () => {
    const g = grid(Array(10).fill('..........'));
    const raw = astar(g.w, g.h, g.open, 0, 6 * 10 + 9);
    const pulled = route(g.w, g.h, g.open, 0.5, 0.5, 6 * 10 + 9);
    assert.ok(pulled.length < raw.length, `${pulled.length} < ${raw.length}`);
    assert.deepEqual(pulled.at(-1), [9.5, 6.5]);
  }],

  ['catch-up stays within caps and never drops bond below the level floor', () => {
    for (const [bond, days] of [[50, 5], [46, 30], [12, 2], [80, 400]]) {
      const w = world(0, { bond, bowl: 40, at: NOON - days * 86400000, needs: { energy: 3, hunger: 99, thirst: 99, fun: 1, love: 100 } });
      const floor = [0, 20, 45, 75].filter((f) => f <= bond).at(-1);
      const sim = createSim(w, { now: () => NOON, random: mulberry32(1) });
      for (const v of Object.values(sim.cat.needs)) assert.ok(v >= 0 && v <= 100, `need ${v} within 0..100`);
      assert.ok(sim.cat.bond.value >= floor, `bond ${sim.cat.bond.value} ≥ floor ${floor}`);
      assert.ok(sim.cat.bond.value <= bond);
      assert.ok(sim.cat.bowl >= 0 && sim.cat.bowl <= 40);
    }
    const w = world(0, { bond: 50, at: NOON - 5 * 86400000 });
    assert.equal(createSim(w, { now: () => NOON, random: mulberry32(1) }).cat.bond.value, 49, 'fades 0.5 a day past 3 days');
    const fresh = world(0, { bond: 50, at: 0 });
    assert.equal(createSim(fresh, { now: () => NOON, random: mulberry32(1) }).cat.bond.value, 50, 'at 0 means no catch-up');
  }],

  ['over-petting raises irritation; the tail flicks before the refusal', () => {
    const sim = createSim(world(0, { bond: 50 }), { now: () => NOON, random: mulberry32(3) });
    const log = [];
    sim.on('activity', (a) => { if (a.id === 'tail') log.push('tail'); });
    sim.on('refuse', () => log.push('refuse'));
    sim.update(0.2);
    for (let k = 0; k < 40 && !log.includes('refuse'); k++) {
      const c = sim.state.cat;
      assert.ok(sim.pat(c.x, c.y), 'the pat lands on the cat');
      sim.update(0.3);
    }
    assert.ok(log.includes('refuse'), 'it refused');
    assert.ok(log.indexOf('tail') >= 0 && log.indexOf('tail') < log.indexOf('refuse'), `order ${log}`);
    assert.equal(sim.cat.mood.id, 'grumpy');
  }],

  ['ten seeded minutes on each starter: varied, never on solid ground, never throws', () => {
    for (let i = 0; i < starters.length; i++) {
      const w = world(i), sim = createSim(w, { now: () => NOON, random: mulberry32(7 + i) });
      const seen = new Set();
      sim.on('activity', (a) => seen.add(a.id));
      for (let s = 0; s < 6000; s++) {
        sim.update(0.1);
        const c = sim.state.cat;
        seen.add(sim.cat.activity.id);
        assert.ok(isOpen(w, Math.floor(c.x), Math.floor(c.y)), `${w.meta.name}: cat on open ground at ${c.x},${c.y}`);
      }
      seen.delete('tail'); seen.delete('idle');
      assert.ok(seen.size >= 5, `${w.meta.name}: ${[...seen]}`);
    }
  }],

  ['life(): assigning it back keeps the live record; a cat switch still loads the other cat', () => {
    const w = world(0, { bond: 30, bowl: 0 }), sim = createSim(w, { now: () => NOON, random: mulberry32(5) });
    w.meta.life = sim.life();                       /* what the app does on save */
    assert.equal(sim.fillBowl(), 'filled');
    const bond = sim.cat.bond.value;
    assert.ok(bond > 30, 'filling an empty bowl gains bond');
    sim.worldChanged();
    assert.equal(sim.cat.bond.value, bond, 'bond kept');
    assert.equal(sim.cat.bowl, 100, 'bowl kept');
    assert.equal(w.meta.life, sim.life(), 'life() is world.meta.life');
    w.meta.cats = { tama: { name: 'Tama', life: normLife({ bond: 60 }) } };
    sim.life(); setCat(w, 'tama'); sim.worldChanged();
    assert.equal(sim.cat.catId, 'tama');
    assert.equal(sim.cat.bond.value, 60, 'the other cat\'s life');
    assert.equal(w.meta.cats.kedi.life.bond, bond, 'the leaving cat keeps its own');
  }],

  ['a feather pounce lunges onto the feather tile', () => {
    const w = world(0, { bond: 50, needs: { energy: 90, hunger: 10, thirst: 10, fun: 5, love: 90 } });
    const sim = createSim(w, { now: () => NOON, random: mulberry32(2) });
    sim.update(0.1);
    let fx = -1, fy = -1;
    const c0 = sim.state.cat;
    for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) {
      const x = Math.floor(c0.x) + dx, y = Math.floor(c0.y) + dy;
      if (isOpen(w, x, y)) { fx = x; fy = y; break; }
    }
    assert.ok(fx >= 0, 'an open tile near the cat');
    let pounced = false, landed = false, before = '';
    sim.on('pounce', () => { pounced = true; });
    for (let s = 0; s < 80 && !landed; s++) {
      if (s % 20 === 0) sim.feather(fx + 0.5 + (s % 40 ? 0.2 : 0), fy + 0.5);   /* nudge it so it stays live */
      const c = sim.state.cat, cell = `${Math.floor(c.x)},${Math.floor(c.y)}`;
      if (!pounced) before = cell;
      else if (cell === `${fx},${fy}`) landed = true;
      sim.update(0.1);
    }
    assert.ok(pounced, 'it pounced');
    assert.notEqual(before, `${fx},${fy}`, 'it pounced from another tile');
    assert.ok(landed, 'and landed on the feather');
  }],

  ['same seed and clock give the same run', () => {
    const run = () => {
      const sim = createSim(world(1), { now: () => NOON, random: mulberry32(11) });
      for (let s = 0; s < 1200; s++) sim.update(0.1);
      const c = sim.state.cat;
      return JSON.stringify([c.x, c.y, c.sprite, sim.cat.needs, sim.state.creatures]);
    };
    assert.equal(run(), run());
  }],
];

export default tests;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  let failed = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log(`ok   ${name}`); } catch (err) { failed++; console.log(`FAIL ${name}\n     ${err.stack || err}`); }
  }
  process.exitCode = failed ? 1 : 0;
}
