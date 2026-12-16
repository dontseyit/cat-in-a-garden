// Engine tests: world files, generator, cell rules, history, cats, roles, edits, storage, QR, line bank.

import assert from 'node:assert/strict';
import STARTERS from '../js/content/starters.js';
import { fromJSON, toJSON, everythingText, normLife, NEEDS_DEFAULT, MAX_SPRITES } from '../js/world/format.js';
import { generate } from '../js/world/generator.js';
import { cellsFor, isOpen, poseSprite } from '../js/world/query.js';
import { createHistory } from '../js/world/history.js';
import { setCat } from '../js/world/cats.js';
import { roleOf, applyRole, checkWorld } from '../js/world/roles.js';
import { resize, paintCell, fillAt, deleteSprite, regrow, addFrame, deleteFrame, flipH, shiftPixels, newSprite, addWalkStep } from '../js/world/edit.js';
import { addSlot, removeSlot, duplicatePalette, deletePalette } from '../js/world/palette.js';
import { createStore, KEYS, NO_ROOM } from '../js/world/store.js';
import { qrMatrix, qrBytes } from '../js/share/qr.js';
import { QR_LOOKS, qrPixels, closestLook } from '../js/share/qrlook.js';
import { line } from '../js/content/lines.js';
import { QR_EXPECTED, LOOK_EXPECTED } from './qr-expected.mjs';

const fnv = (data) => { let h = 0x811c9dc5; for (const b of data) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };

/** A small world file for rule tests: W×H of ground, with the given sprites, map rows and zones. */
function tiny({ w = 6, h = 6, sprites = [], map = null, zones = [], zoneMap = null, actors = [] }) {
  const row = (s) => s.split('').map((c) => (c === '.' ? null : c));
  return fromJSON({
    format: 'garden-cat', version: 1, tileSize: 8, width: w, height: h, background: 'k',
    palette: [{ key: 'k', name: 'Ground', hex: '#d1b187' }, { key: 'g', name: 'Leaf', hex: '#77743b' }],
    sprites: sprites.map((s) => ({ rows: ['gggggggg'], ...s })),
    map: (map || Array(h).fill('.'.repeat(w))).map(row), zones, zoneMap: zoneMap ? zoneMap.map(row) : [], actors,
  });
}

/** A Storage stand-in. */
function memoryStorage() {
  const m = new Map();
  return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, _m: m };
}

export default {
  'starters: load → save → load gives the same file, and the file is kept whole'() {
    STARTERS.forEach((st) => {
      const a = toJSON(fromJSON(st)), b = toJSON(fromJSON(a));
      assert.deepEqual(b, a);
      for (const k of ['width', 'height', 'background', 'palette', 'sprites', 'cat', 'zones', 'zoneMap', 'actors', 'map', 'palettes', 'activePalette']) {
        assert.deepEqual(a[k], st[k], `${st.meta.name}: ${k}`);
      }
      assert.deepEqual(a.meta.life.needs, NEEDS_DEFAULT);
      assert.equal(a.meta.life.at, 0);
    });
  },

  'normLife keeps needs and at, clamped'() {
    const l = normLife({ needs: { energy: 140, hunger: -5, thirst: 'x', fun: 33 }, at: 1700000000000, bond: 33.33 });
    assert.deepEqual(l.needs, { energy: 100, hunger: 0, thirst: NEEDS_DEFAULT.thirst, fun: 33, love: NEEDS_DEFAULT.love });
    assert.equal(l.at, 1700000000000);
    assert.equal(l.bond, 33.3);
  },

  'generator: each starter regrows exactly from its seed (same as the old engine)'() {
    STARTERS.forEach((st) => {
      const w = fromJSON(st), g = generate(w, st.meta.seed);
      assert.deepEqual(g.map, w.map, st.meta.name);
      assert.deepEqual(g.actors, w.actors, st.meta.name);
    });
  },

  'generator: same seed gives the same world, another seed another'() {
    const w = fromJSON(STARTERS[1]);
    const a = generate(w, 12345), b = generate(w, 12345), c = generate(w, 54321);
    assert.deepEqual(a, b);
    assert.notDeepEqual(a.map, c.map);
    w.width = w.height = 40;
    assert.deepEqual(generate(w, 7), generate(w, 7));
    assert.equal(generate(w, 7).actors.filter((x) => x.type === 'cat').length, 1);
  },

  'cellsFor: (a) open cells of a tagged spot, (b) open tagged tiles, (c) open sides of solid tagged tiles'() {
    const w = tiny({
      sprites: [{ id: 'P', name: 'Pond', solid: true, tags: ['water'] }, { id: 'R', name: 'Rock', solid: true },
        { id: 'B', name: 'Bowl', tags: ['food', 'water'] }],
      map: ['......', '..P...', '..R...', '......', '.....B', 'R.....'],
      zones: [{ id: 's', name: 'Sun', color: '#f0c040', tags: ['water'] }],
      zoneMap: ['......', '......', '......', '......', '......', 'ss....'],
    });
    const at = (x, y) => y * 6 + x;
    const cells = cellsFor(w, 'water');
    assert.ok(cells.includes(at(1, 5)), '(a) open cell in the spot');
    assert.ok(!cells.includes(at(0, 5)), '(a) solid cell in the spot is not served');
    assert.ok(cells.includes(at(5, 4)), '(b) open tile with the tag');
    for (const [x, y] of [[2, 0], [1, 1], [3, 1]]) assert.ok(cells.includes(at(x, y)), `(c) beside the pond ${x},${y}`);
    assert.ok(!cells.includes(at(2, 1)), '(c) not the pond itself');
    assert.ok(!cells.includes(at(2, 2)), '(c) not the solid rock below it');
    assert.deepEqual(cellsFor(w, 'nap'), []);
  },

  'history: undo restores edits but never the cat\'s life'() {
    const w = fromJSON(STARTERS[0]), h = createHistory();
    const before = w.map.slice();
    h.push(w);
    w.map[0] = 'rock'; w.meta.name = 'Edited';
    w.meta.life.bond = 50; w.meta.life.gifts.leaf = 3; w.meta.life.needs.fun = 10; w.meta.life.bowl = 20;
    assert.ok(h.undo(w));
    assert.deepEqual(w.map, before);
    assert.equal(w.meta.name, "Kedi's garden");
    assert.equal(w.meta.life.bond, 50);
    assert.equal(w.meta.life.gifts.leaf, 3);
    assert.equal(w.meta.life.needs.fun, 10);
    assert.equal(w.meta.life.bowl, 20);
    assert.ok(w.byId.get('rock'));
    assert.ok(h.redo(w));
    assert.equal(w.map[0], 'rock');
    assert.equal(w.meta.life.bond, 50);
  },

  'history: undoing a cat switch keeps both cats\' lives'() {
    const w = fromJSON(STARTERS[0]), h = createHistory();
    w.meta.life.bond = 40;
    h.push(w); setCat(w, 'tama');
    w.meta.life.bond = 30;
    h.undo(w);
    assert.equal(w.meta.catId, 'kedi');
    assert.equal(w.meta.life.bond, 40);
    assert.equal(w.meta.cats.tama.life.bond, 30);
    h.redo(w);
    assert.equal(w.meta.catId, 'tama');
    assert.equal(w.meta.life.bond, 30);
    assert.equal(w.meta.cats.kedi.life.bond, 40);
  },

  'cats: a returning cat gets its own drawn poses, coat slots follow the cat'() {
    const w = fromJSON(STARTERS[0]);
    w.byId.get(w.cat.sit).px[0] = 'g';
    w.meta.life.bond = 33;
    assert.ok(setCat(w, 'milo'));
    assert.equal(w.palettes[0].hex.w, '#e8954a');
    assert.equal(w.byId.get(w.cat.sit).px[0], null);
    assert.equal(w.meta.life.bond, 12);
    assert.ok(setCat(w, 'kedi'));
    assert.equal(w.byId.get(w.cat.sit).px[0], 'g');
    assert.equal(w.meta.life.bond, 33);
    assert.deepEqual(toJSON(fromJSON(toJSON(w))).meta.cats.milo.poses.sit.length, 8);
  },

  'roles: read from old flags and tags, rewritten by applyRole'() {
    const w = fromJSON(STARTERS[0]), r = (id) => roleOf(w, w.byId.get(id));
    assert.deepEqual(['cat', 'fly', 'house', 'water', 'bowl', 'pine', 'flower', 'grass', 'dot'].map(r),
      ['cat', 'creature', 'home', 'water', 'food', 'cover', 'toy', 'plant', 'ground']);
    assert.equal(r('water_2'), null);
    const dot = w.byId.get('dot');
    assert.ok(applyRole(w, dot, 'water'));
    assert.equal(dot.solid, true); assert.deepEqual(dot.tags, ['water']);
    assert.ok(applyRole(w, dot, 'creature', { move: 'hop', habitat: 'pond' }));
    assert.equal(dot.actor, 'creature'); assert.ok(!w.map.includes('dot'));
    assert.ok(applyRole(w, w.byId.get('fly'), 'ground'));
    assert.ok(!w.actors.some((a) => a.sprite === 'fly'));
    assert.equal(applyRole(w, w.byId.get('cat'), 'ground'), false);
  },

  'world check: starters are fine, an empty map says what is missing'() {
    STARTERS.forEach((st) => assert.deepEqual(checkWorld(fromJSON(st)).filter((p) => p.level === 'warn'), [], st.meta.name));
    const w = fromJSON(STARTERS[0]);
    w.map.fill(null); w.actors = []; w.zoneMap.fill(null);
    const ids = checkWorld(w).map((p) => p.id);
    assert.ok(['no-cat', 'no-food', 'no-water', 'no-bed'].every((id) => ids.includes(id)));
    assert.ok(checkWorld(w).every((p) => !/\b(it|its|he|she|her|his)\b/i.test(p.text)));
  },

  'edit: paint, fill, resize keeps the cat and what it needs, locked sprites stay'() {
    const w = fromJSON(STARTERS[0]);
    assert.ok(paintCell(w, 0, 0, 'cat'));
    assert.deepEqual(w.actors.filter((a) => a.type === 'cat').map((a) => [a.x, a.y]), [[0, 0]]);
    fillAt(w, 0, 19, 'grass');
    assert.equal(deleteSprite(w, 'water_2'), false);
    resize(w, 40);
    assert.equal(w.map.length, 1600);
    const cat = w.actors.find((a) => a.type === 'cat');
    assert.ok(isOpen(w, cat.x, cat.y), 'the cat (painted on water) lands on open ground');
    const r = resize(w, 20);
    assert.equal(w.map.length, 400);
    const c2 = w.actors.find((a) => a.type === 'cat');
    assert.ok(c2 && isOpen(w, c2.x, c2.y));
    assert.ok(r.shrink);
    const g = regrow(w, { seed: 99, random: () => 0.5 });
    assert.equal(g.seed, 99);
    const id = addFrame(w, 'rock');
    assert.deepEqual(w.byId.get('rock').frames, ['rock', id]);
    assert.ok(deleteFrame(w, id));
    assert.equal(w.byId.get('rock').frames, null);
    const s = w.byId.get('rock'), px = s.px.slice();
    flipH(s); flipH(s); assert.deepEqual(s.px, px);
    shiftPixels(s, 1, 0); shiftPixels(s, -1, 0); assert.deepEqual(s.px, px);
  },

  'palette: slots and palettes keep their rules'() {
    const w = fromJSON(STARTERS[0]);
    assert.equal(removeSlot(w, 'w'), false, 'cat slot');
    assert.equal(removeSlot(w, w.background), false, 'background');
    const k = addSlot(w, 'g');
    assert.equal(w.palettes[0].hex[k], w.palettes[0].hex.g);
    assert.ok(removeSlot(w, k));
    const p = duplicatePalette(w);
    assert.equal(w.activePalette, p.id);
    assert.ok(deletePalette(w, p.id));
    assert.equal(deletePalette(w, w.palettes[0].id), false);
  },

  'store: first visit seeds the starters on the old keys; save, import, export, memory fallback'() {
    const storage = memoryStorage(), s = createStore({ storage });
    const boot = s.boot();
    assert.equal(s.list().length, 3);
    assert.equal(boot.active, s.list()[0].id);
    assert.ok(storage._m.has(KEYS.worlds) && storage._m.has(`garden-cat:world:${boot.active}`));
    const file = s.read(boot.active); file.meta.name = 'Renamed';
    assert.ok(s.save(boot.active, file));
    assert.equal(s.list()[0].name, 'Renamed');
    const all = s.exportAll();
    const { added } = s.importFile(all, 'backup.kedi.json');
    assert.equal(added.length, 3);
    assert.equal(s.list().length, 6);
    assert.ok(s.list().some((e) => e.name === 'Renamed 2'));
    assert.throws(() => s.importFile('x'.repeat(8 * 1024 * 1024 + 1), 'big.json'), /over 8 MB/);
    assert.throws(() => s.importFile({ format: 'garden-cat-set', version: 1 }, 'set.json'), /isn't a world file/);
    const again = createStore({ storage }); again.boot();
    assert.equal(again.list().length, 6);
    const dead = createStore({ storage: { setItem() { throw new Error('no'); }, getItem: () => null, removeItem() {} } });
    assert.equal(dead.ok, false);
    dead.boot();
    assert.equal(dead.list().length, 3);
    assert.ok(dead.read(dead.active));
  },

  'store: a 1.2 garden (draft) becomes a world, Mochi becomes Kedi'() {
    const storage = memoryStorage(), draft = JSON.parse(JSON.stringify(STARTERS[0]));
    draft.meta.catName = 'Mochi'; draft.meta.name = "Mochi's garden";
    storage.setItem(KEYS.draft, JSON.stringify(draft));
    const s = createStore({ storage }), boot = s.boot();
    assert.equal(boot.note, 'migrated');
    assert.equal(s.list().length, 3);
    assert.equal(s.read(boot.active).meta.catName, 'Kedi');
    assert.equal(storage.getItem(KEYS.draft), null);
    assert.ok(everythingText([s.read(boot.active)]).includes('"worlds"'));
  },

  'store: two tabs keep each other\'s new worlds; removed stays removed'() {
    const storage = memoryStorage(), a = createStore({ storage }), b = createStore({ storage });
    a.boot(); b.boot();
    const ia = a.add(STARTERS[1]), ib = b.add(STARTERS[2]);
    const ids = () => { const s = createStore({ storage }); s.boot(); return s.list().map((e) => e.id); };
    assert.ok(ids().includes(ia) && ids().includes(ib), 'neither tab orphaned the other\'s world');
    assert.ok(a.remove(ia));
    a.save(ib, a.read(ib) || b.read(ib));
    assert.ok(!a.list().some((e) => e.id === ia), 'a world this tab removed is not merged back');
  },

  'store: a failed index write rolls back the add and says no room'() {
    const storage = memoryStorage(), s = createStore({ storage });
    s.boot();
    const n = s.list().length, keys = storage.length, set = storage.setItem;
    storage.setItem = (k, v) => { if (k === KEYS.worlds) throw new Error('full'); set(k, v); };
    assert.throws(() => s.add(STARTERS[0]), (e) => e.message === NO_ROOM);
    assert.throws(() => s.copy(s.active), (e) => e.message === NO_ROOM);
    assert.equal(s.list().length, n);
    assert.equal(storage.length, keys, 'no world text left behind');
  },

  'store: boot opens a world that loads, and never deletes ones that don\'t'() {
    const storage = memoryStorage(), s = createStore({ storage });
    s.boot();
    const [x, y] = s.list().map((e) => e.id);
    storage.setItem(`garden-cat:world:${x}`, '{"format":"nope"}');
    storage.setItem(KEYS.worlds, JSON.stringify({ v: 1, active: x, list: s.list() }));
    assert.equal(createStore({ storage }).boot().active, y, 'skips the unloadable active world');
    s.list().forEach((e) => storage.setItem(`garden-cat:world:${e.id}`, 'broken'));
    const t = createStore({ storage }), boot = t.boot();
    assert.equal(boot.note, 'unreadable');
    assert.ok(fromJSON(t.read(boot.active)));
    assert.equal(t.list().length, 6, 'starters added beside the unreadable worlds');
    assert.equal(storage.getItem(`garden-cat:world:${x}`), 'broken', 'nothing deleted');
  },

  'store: an unreadable 1.2 garden is set aside before the old key goes'() {
    const storage = memoryStorage();
    storage.setItem(KEYS.draft, '{oops');
    const s = createStore({ storage }), boot = s.boot();
    assert.equal(boot.note, 'lost');
    assert.equal(s.recoverUnreadable(), '{oops');
    assert.equal(storage.getItem(KEYS.draft), null);
    const full = memoryStorage(), set = full.setItem;
    full.setItem(KEYS.draft, '{oops');
    full.setItem = (k, v) => { if (k === KEYS.broken) throw new Error('full'); set(k, v); };
    const f = createStore({ storage: full });
    f.boot();
    assert.equal(full.getItem(KEYS.draft), '{oops', 'kept when the backup could not be written');
    assert.equal(f.recoverUnreadable(), '{oops');
  },

  'format: odd cat poses, prototype names and long lists are made safe'() {
    const d = toJSON(fromJSON(STARTERS[0]));
    d.cat = { ...d.cat, walk: 'cat_walk1', bogus: 'x', sleep: 5 };
    d.background = 'toString';
    d.sprites[0].tags = Array.from({ length: 40 }, (_, i) => `t${i}`);
    d.zones = Array.from({ length: 100 }, (_, i) => ({ id: `z${i}`, name: `Z${i}` }));
    const w = fromJSON(d);
    assert.deepEqual(w.cat.walk, ['cat_walk1']);
    assert.ok(!('bogus' in w.cat) && !('sleep' in w.cat));
    assert.equal(poseSprite(w, 'walk', 3), 'cat_walk1');
    assert.equal(w.background, w.slots[0].key);
    assert.equal(w.sprites[0].tags.length, 16);
    assert.equal(w.zones.length, 64);
    w.cat.walk = 'cat_walk1';
    assert.equal(poseSprite(w, 'walk', 1), 'cat_walk1', 'a non-array walk never throws');
    d.palette = Array.from({ length: 70 }, (_, i) => ({ key: String.fromCharCode(0x100 + i), name: 'c', hex: '#123456' }));
    assert.throws(() => fromJSON(d), /up to 64/);
  },

  'edit: creators refuse past the limits a file is read with'() {
    const w = fromJSON(STARTERS[0]);
    for (let i = 0; i < 6; i++) assert.ok(addWalkStep(w, 'cat_walk1'));
    assert.equal(w.cat.walk.length, 8);
    assert.equal(addWalkStep(w, 'cat_walk1'), null, 'at most 8 walk steps');
    while (w.sprites.length < MAX_SPRITES) assert.ok(newSprite(w));
    assert.equal(newSprite(w), null);
    assert.equal(addFrame(w, 'rock'), null);
    assert.equal(setCat(w, 'tama'), true, 'a library cat with no extra poses still fits');
    const v = fromJSON(STARTERS[0]);
    v.meta.cats = { milo: { name: 'Milo', life: normLife({}), poses: { walk: Array(8).fill(Array(8).fill('wwwwwwww')) } } };
    while (v.sprites.length < MAX_SPRITES) newSprite(v);
    assert.equal(setCat(v, 'milo'), false, 'no room for its six more walk steps');
    assert.equal(v.meta.catId, 'kedi');
  },

  'edit: resize moves favourite spots with the map'() {
    const w = fromJSON(STARTERS[0]);
    w.meta.life.favs = [{ x: 0, y: 0, s: 3 }, { x: 19, y: 19, s: 1 }];
    w.meta.cats = { tama: { name: 'Tama', life: normLife({ favs: [{ x: 5, y: 5, s: 1 }] }) } };
    resize(w, 40);
    assert.deepEqual(w.meta.life.favs.map((f) => [f.x, f.y]), [[10, 10], [29, 29]]);
    assert.deepEqual(w.meta.cats.tama.life.favs.map((f) => [f.x, f.y]), [[15, 15]]);
    w.meta.life.favs.push({ x: 39, y: 0, s: 1 });
    resize(w, 20);
    assert.deepEqual(w.meta.life.favs.map((f) => [f.x, f.y]), [[0, 0], [19, 19]], 'off the map is dropped');
  },

  'qr: the matrix equals the old encoder\'s'() {
    QR_EXPECTED.forEach(({ text, size, rows }) => {
      const m = qrMatrix(qrBytes(text));
      assert.equal(m.length, size);
      assert.deepEqual(m.map((r) => r.join('')), rows);
    });
    assert.throws(() => qrBytes('x'.repeat(251)), /250/);
  },

  'qr: each garden look draws the same pixels as the old engine'() {
    const bytes = qrBytes('https://dontseyit.github.io/cat-in-a-garden/');
    QR_LOOKS.forEach((look, i) => {
      const q = qrPixels(bytes, look);
      assert.deepEqual({ name: look.name, w: q.w, cat: q.cat, hash: fnv(q.data) }, LOOK_EXPECTED[i]);
    });
    assert.equal(closestLook(fromJSON(STARTERS[2])).name, 'Shore');
    assert.equal(closestLook(fromJSON(STARTERS[1])).name, 'Bog');
  },

  'lines: picks a variant and fills slots'() {
    assert.equal(line('chase.start', { name: 'Kedi', creature: 'frog' }), 'Kedi is stalking the frog.');
    assert.equal(line('go.sit', { name: 'Tama' }), 'Tama wanders over to the shade.');
    assert.equal(line('nope'), '');
  },

  async 'render modules import without a DOM'() {
    await import('../js/render/renderer.js');
    await import('../js/render/closeup.js');
    await import('../js/core/download.js');
    const { pixelTextSize } = await import('../js/share/pixelfont.js');
    assert.deepEqual(pixelTextSize('POSTCARDS FROM KEDI'), { w: 107, h: 7 });
  },
};
