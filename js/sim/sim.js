// createSim (product.md 6.5): the running world. Fixed 0.1 s steps, the cat agent (needs, emotion, brain,
// body), creatures, the things you put down (treat, ball, feather, gifts), your hand's interactions,
// offline catch-up on start, and the read-only views and events the renderer and UI use. No DOM, no timers.

import { createEmitter } from '../core/emitter.js';
import { bfs, N4 } from '../core/grid.js';
import { cellsFor, catActor, sprite, isOpenIdx, inBounds, poseSprite, hasTag } from '../world/query.js';
import { normLife } from '../world/format.js';
import { traitWords } from '../world/cats.js';
import { line, GIFT_NAMES } from '../content/lines.js';
import {
  STEP, MAX_FRAME, AWAY, TOUCH, EMOTION, MARK, WISH, GIFT, TOY, SCARY, BOND_GAIN, CALL_ODDS, CALL_COOLDOWN,
  GAIN, PAUSE, TIME,
} from './cat/tuning.js';
import { phaseAt, lightOf } from './clock.js';
import { route, nearest } from './nav.js';
import { createCreatures, refreshCreatures, habitatFields, stepCreatures, shoo } from './creatures.js';
import { drift, catchUp, amuse } from './cat/needs.js';
import { createEmotion, push, settle, grumpy, MOODS, createMood, updateMood } from './cat/emotion.js';
import { levelOf, levelLabel, addBond, fadeBond, likeSpot, keepGift, wishNow, lifeRecord } from './cat/life.js';
import { createBrain } from './cat/brain.js';
import { BEHAVIOURS } from './cat/behaviours.js';
import { createBody, setRoute, stop, advance, stepOf, touchZone } from './cat/body.js';

const TAGS = ['food', 'water', 'nap', 'hide', 'toy', 'home'];
const SAY_GAP = 1;  // seconds between the cat's own lines (your actions always get an answer)
const cheb = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));
const clamp100 = (v) => Math.max(0, Math.min(100, v));

/** Part [t0, t1] of a segment inside a box, or null (Liang–Barsky). */
function clip(x0, y0, x1, y1, minX, minY, maxX, maxY) {
  let t0 = 0, t1 = 1;
  const dx = x1 - x0, dy = y1 - y0;
  for (const [p, q] of [[-dx, x0 - minX], [dx, maxX - x0], [-dy, y0 - minY], [dy, maxY - y0]]) {
    if (p === 0) { if (q < 0) return null; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return t1 >= t0 ? [t0, t1] : null;
}

/** Distance from a point to a segment. */
function segDist(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
  const k = l2 ? Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / l2)) : 0;
  return Math.hypot(px - (x0 + dx * k), py - (y0 + dy * k));
}

/**
 * Start the simulation of a world (the in-memory shape of product.md section 10).
 * Mutates world.meta.life in place as the cat's life changes (bond, bowl, gifts, favourite spots); life() also
 * writes needs and the time into it. The sim owns that object for the current cat: never replace it with a copy.
 * @param {object} world
 * @param {{now?:()=>number, random?:()=>number}} [opts] now: ms clock (local time of day); random: 0..1
 */
export function createSim(world, { now = () => Date.now(), random = Math.random } = {}) {
  const rnd = random, events = createEmitter();
  const open = (i) => isOpenIdx(world, i);
  let W = world.width, H = world.height, t = 0, acc = 0, paused = false;
  let targets = {}, hab = null, creatures = [], lastMap = world.map.slice(), actorsKey = JSON.stringify(world.actors);
  const items = { treat: null, ball: null, feather: null, bats: 0, pounces: 0 };
  let gifts = [], pointer = null, wish = null, wishCool = WISH.first, giftCool = GIFT.first, wary = null;
  let phase = 'day', light = lightOf('day'), lightAt = -Infinity;
  let lastSaid = '', pendingSay = '', lastSaidAt = -Infinity, calledAt = -Infinity, petLog = [], treatLog = [];
  let strokeAcc = 0, brushAcc = 0, brushStrokes = 0, lastActivity = '', lastAsleep = -Infinity, greetPending = false;
  let L = world.meta.life = normLife(world.meta.life), lifeCat = world.meta.catId;
  const needs = { ...L.needs };
  let cat = null;

  /* ---------- small helpers ---------- */

  const name = () => world.meta.catName || 'Kedi';
  /** Say a line from the bank. The cat's own lines are throttled (the latest waits for the gap); answers to you are not. */
  function say(key, vars, answer = false) {
    const text = line(key, { name: name(), ...vars }, rnd);
    if (!text || text === lastSaid) return;
    if (!answer && t - lastSaidAt < SAY_GAP) { pendingSay = text; return; }
    pendingSay = '';
    lastSaid = text; lastSaidAt = t;
    events.emit('say', { text });
  }
  function flushSay() {
    if (!pendingSay || t - lastSaidAt < SAY_GAP) return;
    const text = pendingSay;
    pendingSay = '';
    if (text !== lastSaid) { lastSaid = text; lastSaidAt = t; events.emit('say', { text }); }
  }
  const spriteName = (i) => (sprite(world, world.map[i])?.name || '').toLowerCase();
  const around = (x, y) => N4.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => inBounds(world, a, b) && open(b * W + a)).map(([a, b]) => b * W + a);
  const tagNameNear = (i, tag, self) => {
    const x = i % W, y = Math.floor(i / W);
    for (const [dx, dy] of self ? [[0, 0], ...N4] : N4) {
      const s = inBounds(world, x + dx, y + dy) ? sprite(world, world.map[(y + dy) * W + x + dx]) : null;
      if (hasTag(s, tag)) return s.name.toLowerCase();
    }
    return '';
  };

  function refreshPhase() {
    phase = phaseAt(now());
    if (light.phase !== phase) light = lightOf(phase);
    lightAt = t;
  }

  function readWorld() {
    W = world.width; H = world.height;
    targets = Object.fromEntries(TAGS.map((tag) => [tag, cellsFor(world, tag)]));
    hab = habitatFields(world);
    if (cat) cat.distCache = null;
  }

  const level = () => levelOf(L.bond);
  const tolerance = () => Math.min(TOUCH.tolerance.max, TOUCH.tolerance.base + L.traits.affectionate * TOUCH.tolerance.affectionate + level() * TOUCH.tolerance.perLevel);
  const warnAt = () => TOUCH.warn * tolerance();
  const refuseAt = () => Math.min(0.97, TOUCH.refuse * tolerance());

  /* ---------- the cat agent: what behaviours see and do ---------- */

  function makeCat(actor) {
    const c = {
      body: createBody(actor.x + 0.5, actor.y + 0.5), em: createEmotion(), mood: createMood(),
      brain: createBrain(BEHAVIOURS), flags: { groomSoon: false, kneaded: false }, novel: [], carry: null,
      marks: {}, px: actor.x + 0.5, py: actor.y + 0.5, moved: 0, walking: false, distCache: null, rnd, items, needs,
      get t() { return t; }, get w() { return W; }, get h() { return H; }, get world() { return world; },
      get life() { return L; }, get traits() { return L.traits; }, get phase() { return phase; },
      get creatures() { return creatures; }, get wish() { return wish; },
      get asleepNow() { return !!c.brain.run?.asleep; },
      open,
      cell: () => Math.floor(c.body.y) * W + Math.floor(c.body.x),
      cx: () => Math.floor(c.body.x), cy: () => Math.floor(c.body.y),
      flow() {
        const cell = c.cell();
        if (!c.distCache || c.distCache.cell !== cell) c.distCache = { cell, ...bfs(W, H, cell, open) };
        return c.distCache;
      },
      dist: () => c.flow().dist,
      reachable: () => c.flow().order,
      safe: (i) => !wary || t > wary.until || cheb(wary.x, wary.y, i % W, Math.floor(i / W)) > SCARY.sees + 1,
      targets(tag) {
        const all = targets[tag] || [];
        if (!wary || t > wary.until) return all;
        const ok = all.filter(c.safe);
        return ok.length || tag === 'toy' || tag === 'hide' ? ok : all;
      },
      favCells: () => L.favs.filter((f) => inBounds(world, f.x, f.y) && open(f.y * W + f.x)).map((f) => f.y * W + f.x),
      around,
      approach(x, y, within) {
        for (let r = 0; r <= 3; r++) {
          const cells = [];
          for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            if (inBounds(world, x + dx, y + dy) && open((y + dy) * W + x + dx)) cells.push((y + dy) * W + x + dx);
          }
          const g = nearest(c.dist(), cells, rnd, within, 1);
          if (g >= 0) return g;
        }
        return -1;
      },
      thingAt: spriteName,
      thingBy: (tag) => tagNameNear(c.cell(), tag, true),
      besideName: (i, tag) => tagNameNear(i, tag, false),
      creatureName: (cr) => (sprite(world, cr.sprite)?.name || 'creature').toLowerCase(),
      pointerFresh: (sec) => (pointer && t - pointer.t <= sec ? pointer : null),
      say: (key, vars) => say(key, vars),
      sayAt(base, tag) {
        const i = c.cell(), z = world.zones.find((zz) => zz.id === world.zoneMap[i] && zz.tags?.includes(tag));
        if (z) return say(`${base}In`, { spot: z.name });
        const thing = c.thingBy(tag);
        return thing ? say(`${base}By`, { thing }) : say(base);
      },
      emit: (ev, payload) => events.emit(ev, payload),
      heart: (sec) => c.mark('heart', sec),
      mark: (kind, sec) => { c.marks[kind] = { until: t + sec, dur: sec }; },
      feel: (p) => push(c.em, p),
      level,
      bond(d) {
        const up = addBond(L, d);
        if (up < 0) return;
        c.heart(MARK.heartLong); c.feel(EMOTION.push.bond);
        say('bond.up', { level: levelLabel(up), perk: line(`bond.perk.${up}`, { name: name() }, rnd) }, true);
        events.emit('bond', { level: up, label: levelLabel(up) });
      },
      likeSpot: (by) => likeSpot(L, c.cx(), c.cy(), by),
      walkTo(cell, gait) {
        const pts = route(W, H, open, c.body.x, c.body.y, cell);
        if (!pts) return false;
        setRoute(c.body, pts, gait);
        return true;
      },
      walk(dt, task) {
        c.walking = true;
        const b = c.body;
        if (!b.route.length) return 'arrived';
        if (task.pauses && b.pause <= 0 && b.route.length > 1 && rnd() < PAUSE.perSec * L.traits.curious * dt) {
          b.pause = PAUSE.min + rnd() * (PAUSE.max - PAUSE.min);
        }
        const moved = advance(b, dt);
        c.moved += moved;
        b.pose = b.pause > 0 ? 'crouch' : 'walk';
        if (task.funPerTile) amuse(needs, task.funPerTile * moved);
        if (task.funPerSec) amuse(needs, task.funPerSec * dt);
        if (!open(c.cell())) { stop(b); return 'blocked'; }
        return b.route.length ? 'moving' : 'arrived';
      },
      featherLive: () => !!items.feather && t - items.feather.moved < TOY.featherLive,
      wantsToy() {
        const id = c.brain.current?.id;
        if (['flee', 'scared', 'eat', 'drink', 'treat', 'carry', 'refuse'].includes(id) || grumpy(c.em, t)) return false;
        if (c.asleepNow) return needs.energy > TOY.sleepWakeEnergy && level() >= 1 && rnd() < TOY.sleepWake * STEP;
        return needs.fun < TOY.wantFun && needs.energy > TOY.wantEnergy;
      },
      justWoke: () => t - lastAsleep <= STEP * 1.5,
      maybeGift(odds, run) {
        const lv = level();
        if (lv < 1 || c.carry || gifts.length >= GIFT.maxOnGround || t < giftCool) return false;
        if (rnd() >= odds * GIFT.levelOdds[lv]) return false;
        const kinds = GIFT.kinds.filter((k) => k !== 'shell' || targets.water.length);
        giftCool = t + GIFT.cool;
        run.next = { id: 'carry', data: { kind: kinds[Math.floor(rnd() * kinds.length)] } };
        return true;
      },
      dropGift(key, home = '') {
        if (!c.carry) return;
        const spot = around(c.cx(), c.cy()).find((i) => !gifts.some((g) => g.y * W + g.x === i)) ?? c.cell();
        gifts.push({ kind: c.carry, x: spot % W, y: Math.floor(spot / W) });
        say(key, { gift: GIFT_NAMES[c.carry], home }, true);
        c.carry = null;
      },
      eatTreat() {
        if (!items.treat) return;
        items.treat = null;
        const many = treatLog.filter((s) => t - s < BOND_GAIN.treatWindow).length;
        needs.hunger = clamp100(needs.hunger - GAIN.treatHunger);
        c.heart(2.5); c.feel(EMOTION.push.treat);
        if (many <= BOND_GAIN.treatMax) { needs.love = clamp100(needs.love + GAIN.treatLove); c.bond(BOND_GAIN.treat); say('treat.eat', {}, true); }
        else say('treat.plenty', {}, true);
        if (wish?.kind === 'food') fulfilWish();
        c.flags.groomSoon = true;
        events.emit('treat', {});
      },
      pounced() {
        items.pounces++;
        if (items.pounces % BOND_GAIN.featherEvery === 0) c.bond(BOND_GAIN.feather);
        c.likeSpot(0.2);
        wishProgress('play', WISH.progress.feather);
        say('feather.pounce', {}, true);
        events.emit('pounce', { on: 'feather' });
      },
      batBall() {
        const b = items.ball;
        let dx = Math.sign(b.cx - c.cx()), dy = Math.sign(b.cy - c.cy());
        if ((!dx && !dy) || rnd() < TOY.ballRandom) [dx, dy] = N4[Math.floor(rnd() * 4)];
        b.dx = dx; b.dy = dy; b.prog = 0;
        b.rolling = TOY.ballRoll[0] + Math.floor(rnd() * (TOY.ballRoll[1] - TOY.ballRoll[0] + 1));
        items.bats++;
        needs.fun = clamp100(needs.fun + GAIN.ballBat); needs.energy = clamp100(needs.energy - GAIN.ballEnergy);
        c.feel(EMOTION.push.play);
        if (items.bats % BOND_GAIN.ballEvery === 0) c.bond(BOND_GAIN.ball);
        wishProgress('play', WISH.progress.ball);
        say('ball.bat', {}, true);
        events.emit('bat', {});
      },
    };
    return c;
  }

  /* ---------- wishes ---------- */

  function dropWish() {
    if (!wish) return;
    wish = null;
    events.emit('wish', { kind: null });
  }

  function fulfilWish() {
    const kind = wish.kind;
    wish = null; wishCool = t + WISH.coolDone;
    cat.bond(BOND_GAIN.wish); cat.heart(2.6); cat.likeSpot(2); cat.feel(EMOTION.push.wish);
    say(`wish.done.${kind}`, {}, true);
    events.emit('wishDone', { kind }); events.emit('wish', { kind: null });
  }
  function wishProgress(kind, need) {
    if (wish?.kind === kind && ++wish.progress >= need) fulfilWish();
  }
  function wishTick() {
    if (wish) {
      if ((wish.kind === 'food' && L.bowl > 0) || (wish.kind === 'pets' && needs.love > WISH.petsDoneLove)) { fulfilWish(); return; }
      if (t > wish.until) {
        const kind = wish.kind;
        wish = null; wishCool = t + WISH.coolMissed;
        cat.bond(BOND_GAIN.wishMissed); cat.feel(EMOTION.push.wishMissed);
        if (kind === 'play') needs.fun = clamp100(needs.fun + GAIN.wishPlayAlone);
        if (kind === 'pets') needs.love = clamp100(needs.love + GAIN.wishPetsAlone);
        say(`wish.expire.${kind}`, {}, true);
        events.emit('wish', { kind: null });
      }
      return;
    }
    const id = cat.brain.current?.id;
    if (t < wishCool || cat.asleepNow || id === 'flee' || id === 'scared' || id === 'treat') return;
    const kind = wishNow(needs, { hasBowl: targets.food.length > 0, bowl: L.bowl });
    if (!kind) return;
    wish = { kind, until: t + WISH.lasts, progress: 0 };
    say(`wish.start.${kind}`, {}, true);
    events.emit('wish', { kind });
  }

  /* ---------- frights ---------- */

  function scare(cr) {
    const c = cat;
    if (!c) return;
    const label = c.creatureName(cr), cx = c.cx(), cy = c.cy();
    c.mark('fright', MARK.fright); c.feel(EMOTION.push.fright);
    wary = { x: cr.hx, y: cr.hy, until: t + SCARY.wary };
    c.body.face = cr.cx > cx ? -1 : cr.cx < cx ? 1 : c.body.face;
    const far = (i) => { const x = i % W, y = Math.floor(i / W); return cheb(cr.cx, cr.cy, x, y) > SCARY.sees && cheb(cr.hx, cr.hy, x, y) > SCARY.sees; };
    const d = c.dist();
    let g = nearest(d, targets.home.filter(far), rnd, 30, 1), key = 'scary.runHome', home = '';
    if (g >= 0) home = c.besideName(g, 'home');
    if (g < 0) { g = nearest(d, targets.hide.filter(far), rnd, 30, 1); key = 'scary.runHide'; }
    if (g < 0) {
      const away = c.reachable().filter((i) => d[i] > 0 && d[i] <= 14)
        .sort((a, b) => cheb(cr.cx, cr.cy, b % W, Math.floor(b / W)) - cheb(cr.cx, cr.cy, a % W, Math.floor(a / W)));
      g = away.length ? away[0] : -1; key = 'scary.runAway';
    }
    if (g < 0) { c.brain.force('scared', {}, c); say('scary.freeze', { creature: label }, true); }
    else { c.brain.force('flee', { cell: g, where: home }, c); say(key, { creature: label, home }, true); }
    events.emit('fright', { creature: cr.sprite });
  }

  const catScared = () => ['flee', 'scared'].includes(cat?.brain.current?.id);

  /* ---------- the step ---------- */

  function ballTick() {
    const b = items.ball;
    if (!b) return;
    if (b.rolling > 0) {
      b.prog += TOY.ballSpeed * STEP;
      while (b.prog >= 1 && b.rolling > 0) {
        const nx = b.cx + b.dx, ny = b.cy + b.dy;
        if (inBounds(world, nx, ny) && open(ny * W + nx) && !(cat && cat.cx() === nx && cat.cy() === ny)) { b.cx = nx; b.cy = ny; b.rolling--; b.prog -= 1; }
        else b.rolling = 0;
      }
      if (b.rolling <= 0) { b.rolling = 0; b.prog = 0; }
      b.idle = t;
    } else if (t - b.idle > TOY.ballIdle && cat?.brain.current?.id !== 'ball') items.ball = null;
  }

  function catTick() {
    const c = cat;
    c.px = c.body.x; c.py = c.body.y;
    const asleep = c.asleepNow, run = c.brain.run;
    if (asleep) lastAsleep = t;
    drift(needs, STEP, {
      asleep, loafing: !!run?.loafing && c.body.pose === 'loaf', night: phase === 'night', traits: L.traits,
      effort: run?.play ? 'play' : c.moved > 0 ? 'walk' : 'idle',
      hasWater: targets.water.length > 0, hasFood: targets.food.length > 0 || !!items.treat,
    });
    settle(c.em, STEP, phase);
    wishTick();
    if (greetPending) {
      greetPending = false;
      const p = pointer || { x: W / 2, y: H / 2 };
      c.brain.force('greet', { x: p.x, y: p.y }, c);
    }
    c.walking = false; c.moved = 0;
    c.brain.step(c, STEP);
    if (!c.walking) stop(c.body);
    if (!open(c.cell())) unstick();
    for (const k in c.marks) if (c.marks[k].until <= t) delete c.marks[k];
    if (updateMood(c.mood, moodInput(), t)) events.emit('mood', moodView());
    refreshActivity();
  }

  function moodInput() {
    const c = cat, id = c.brain.current?.id;
    return {
      paused, scared: id === 'flee' || id === 'scared', grumpy: grumpy(c.em, t), asleep: c.asleepNow, heart: !!c.marks.heart,
      playing: !!c.brain.run?.play, needs, em: c.em, foodOut: !targets.food.length || L.bowl <= 0,
    };
  }
  const moodView = () => { const [label, tone] = MOODS[cat.mood.id]; return { id: cat.mood.id, label, tone }; };
  const tailFlick = () => cat && !cat.asleepNow && cat.em.irritation >= warnAt();
  function activityView() {
    if (!cat) return { id: 'none', label: '' };
    if (tailFlick()) return { id: 'tail', label: 'Tail flicking' };
    const b = cat.brain.current;
    return b ? { id: b.id, label: cat.brain.run?.label || b.label } : { id: 'idle', label: 'Sitting' };
  }
  function refreshActivity() {
    const a = activityView();
    if (a.label !== lastActivity) { lastActivity = a.label; events.emit('activity', a); }
  }

  /** The cat stands on something solid (an edit): move it to the nearest open cell. */
  function unstick() {
    const from = cat.cell(), f = bfs(W, H, from, () => true);
    const to = f.order.find((i) => open(i));
    if (to == null) return;
    cat.body.x = to % W + 0.5; cat.body.y = Math.floor(to / W) + 0.5; cat.px = cat.body.x; cat.py = cat.body.y;
    stop(cat.body); cat.distCache = null;
  }

  function tick() {
    t += STEP;
    if (t - lightAt >= 1) refreshPhase();
    for (const cr of creatures) { cr.px = cr.x; cr.py = cr.y; }
    stepCreatures({
      world, rnd, hab, cat: cat ? { x: cat.cx(), y: cat.cy() } : null,
      catScared, scare, say: (key, vars) => say(key, vars, true),
    }, creatures, STEP);
    ballTick();
    if (cat) catTick();
    flushSay();
  }

  /* ---------- start: read the world, catch up on time away ---------- */

  function placeCat() {
    const a = catActor(world);
    if (!a || !sprite(world, a.sprite) || !inBounds(world, a.x, a.y)) { cat = null; return; }
    if (!cat) { cat = makeCat(a); return; }
    cat.brain.interrupt(cat);
    cat.body = createBody(a.x + 0.5, a.y + 0.5); cat.px = cat.body.x; cat.py = cat.body.y; cat.distCache = null;
  }

  readWorld();
  refreshPhase();
  creatures = createCreatures(world, rnd);
  placeCat();
  if (L.at > 0) {
    const awayMs = Math.max(0, now() - L.at);
    L.bowl = catchUp(needs, Math.min(awayMs / 1000, AWAY.cap), {
      traits: L.traits, hasWater: targets.water.length > 0, hasFood: targets.food.length > 0, bowl: L.bowl, startMs: L.at,
    });
    fadeBond(L, awayMs);
    greetPending = !!cat && awayMs / 1000 > AWAY.greetAfter && level() >= 1;
  }
  if (cat) { updateMood(cat.mood, moodInput(), 0); lastActivity = activityView().label; }

  /* ---------- hand ---------- */

  const nearCat = (x, y) => cat && Math.hypot(x - cat.body.x, y - cat.body.y) < TOUCH.near;
  const giftAt = (x, y) => gifts.find((g) => g.x === Math.floor(x) && g.y === Math.floor(y));
  const creatureAt = (x, y) => creatures.find((cr) => Math.hypot(x - (cr.x + 0.5), y - (cr.y + 0.5)) < TOUCH.near);
  const openAt = (x, y) => inBounds(world, Math.floor(x), Math.floor(y)) && open(Math.floor(y) * W + Math.floor(x));

  function refuse(kind, at) {
    cat.em.irritation = TOUCH.afterRefuse;
    cat.em.grumpyUntil = t + EMOTION.grumpy;
    say(kind === 'brush' ? 'brush.enough' : 'pet.enough', {}, true);
    events.emit('refuse', { by: kind });
    cat.brain.force('refuse', { at }, cat);
    refreshActivity();
  }

  /** How a touch on a zone feels: adds irritation, pushes emotion. Returns whether it was liked. */
  function touch(zone, kind) {
    const c = cat, rolled = c.body.pose === 'roll', pref = TOUCH.rear[world.meta.catId] ?? 0, irr = TOUCH.irritation;
    const liked = zone === 'head' || zone === 'back' || (zone === 'rear' && pref >= 0) || (zone === 'belly' && rolled && level() >= 2);
    let add = zone === 'belly' ? (liked ? irr.bellyRolled : irr.belly) : zone === 'rear' ? (pref >= 0 ? irr.rearLiked : irr.rearDisliked) : irr[zone];
    if (kind === 'pat') add *= irr.pat / irr.back;
    if (c.asleepNow) add *= TOUCH.asleep;
    // one touch never jumps from calm straight to a swat: the tail always flicks first
    const cap = c.em.irritation < warnAt() ? refuseAt() - 0.01 : 1;
    c.em.irritation = Math.min(cap, c.em.irritation + add);
    c.feel(liked ? EMOTION.push.liked : EMOTION.push.disliked);
    return liked;
  }

  /** A pat or one stroke on a zone: the old pet rules, plus zones and irritation. */
  function pet(zone, kind, at) {
    const c = cat, id = c.brain.current?.id, lv = level();
    petLog = petLog.filter((s) => t - s < BOND_GAIN.patWindow); petLog.push(t);
    if (id === 'flee' || id === 'scared') {
      c.em.fear = 0; c.heart(MARK.heart); c.brain.force('petted', {}, c);
      say('pet.calm', {}, true); events.emit('pet', { zone, liked: true }); return;
    }
    if (grumpy(c.em, t)) { c.em.irritation = Math.min(1, c.em.irritation + 0.05); say('pet.grumpy', {}, true); events.emit('pet', { zone, liked: false }); return; }
    if (lv === 0 && rnd() >= TOUCH.shyPat + L.traits.affectionate * 0.5) {
      say('pet.shy', {}, true); c.bond(BOND_GAIN.shy); events.emit('pet', { zone, liked: false }); return;
    }
    const liked = touch(zone, kind);
    events.emit('pet', { zone, liked });
    if (c.em.irritation >= refuseAt()) { refuse('pet', at); return; }
    if (liked) {
      c.heart(MARK.heart);
      const gain = kind === 'pat' ? (needs.love > 85 ? GAIN.patLoveFull : GAIN.patLove) : GAIN.strokeLove * (zone === 'head' ? 1 : 0.7);
      needs.love = clamp100(needs.love + gain);
      if (petLog.length <= BOND_GAIN.patFirst) c.bond(BOND_GAIN.pat);
      c.likeSpot(0.5);
      wishProgress('pets', WISH.progress.pets);
    }
    refreshActivity();
    if (c.asleepNow) { if (liked) say('pet.asleep', {}, true); return; }
    if (id === 'stalk' || id === 'ball') return;
    if (id === 'petted') { const k = c.brain.run.tasks?.[0]; if (k) k.left = Math.max(k.left, TIME.petted); return; }
    if (liked && lv >= 2 && rnd() < TOUCH.rollOdds) { c.brain.force('petted', { roll: true }, c); say('pet.roll', {}, true); return; }
    c.brain.force('petted', {}, c);
    if (liked) say('pet', {}, true);
  }

  function brushStroke(at) {
    const c = cat;
    if (catScared() || grumpy(c.em, t)) return;
    if (level() === 0 && brushStrokes === 0 && rnd() >= TOUCH.shyBrush + L.traits.affectionate * 0.5) { say('brush.shy', {}, true); brushAcc = 0; return; }
    brushStrokes++;
    c.mark('sparkle', MARK.sparkle);
    c.em.irritation = Math.min(1, c.em.irritation + TOUCH.irritation.brush * (c.asleepNow ? TOUCH.asleep : 1));
    if (c.em.irritation >= refuseAt()) { brushStrokes = 0; refuse('brush', at); return; }
    const id = c.brain.current?.id;
    if (!c.asleepNow && !['stalk', 'ball', 'chase'].includes(id)) {
      if (id === 'brushed') { const k = c.brain.run.tasks?.[0]; if (k) k.left = Math.max(k.left, TIME.brushed); }
      else c.brain.force('brushed', {}, c);
    }
    if (brushStrokes % 3 === 0) {
      needs.love = clamp100(needs.love + GAIN.brushLove); c.heart(1.5); c.feel(EMOTION.push.liked);
      wishProgress('pets', WISH.progress.brush); say('brush', {}, true);
    }
    if (brushStrokes % BOND_GAIN.brushEvery === 0) { c.bond(BOND_GAIN.brush); say('brush.shine', {}, true); }
    refreshActivity();
  }

  /* ---------- views ---------- */

  const view = { t: 0, light, cat: null, carrying: null, creatures: [], treat: null, ball: null, feather: null, gifts: [] };
  const catView = { x: 0, y: 0, face: 1, sprite: null, step: 0, marks: [] };

  function marksOf(c) {
    const out = [];
    for (const [kind, m] of Object.entries(c.marks)) out.push({ kind, t: Math.min(1, 1 - (m.until - t) / m.dur) });
    const cyc = (sec) => (t % sec) / sec;
    if (c.asleepNow) out.push({ kind: 'zzz', t: cyc(MARK.zzzCycle) });
    if (tailFlick()) out.push({ kind: 'tail', t: cyc(MARK.tailCycle) });
    if (wish && !c.marks.heart && !c.asleepNow && !catScared()) out.push({ kind: `wish-${wish.kind}`, t: cyc(MARK.wishCycle) });
    return out;
  }

  const sim = {
    /** Advance by dtSeconds (capped at MAX_FRAME); runs whole STEPs and keeps the remainder for interpolation. */
    update(dt) {
      if (paused || !(dt > 0)) return;
      acc += Math.min(dt, MAX_FRAME);
      while (acc >= STEP) { acc -= STEP; tick(); }
    },

    get paused() { return paused; },
    set paused(v) {
      paused = !!v;
      if (!cat) return;
      if (paused) { cat.mood.id = 'paused'; cat.mood.since = t; events.emit('mood', moodView()); } else cat.mood.since = -Infinity;
    },

    /** Read-only view for the renderer. Every position is a centre in tile units (cell 3 → 3.5), interpolated between steps. */
    get state() {
      const a = paused ? 1 : acc / STEP, lerp = (p, q) => p + (q - p) * a;
      view.t = t + (paused ? 0 : acc); view.light = light;
      if (cat) {
        const b = cat.body, pose = b.pose === 'walk' && !(b.v > 0 || cat.moved > 0) ? 'sit' : b.pose;
        catView.x = lerp(cat.px, b.x); catView.y = lerp(cat.py, b.y); catView.face = b.face;
        catView.step = stepOf(b);
        catView.sprite = poseSprite(world, pose, catView.step);
        catView.marks = marksOf(cat);
        view.cat = catView;
      } else view.cat = null;
      view.carrying = cat?.carry || null;
      view.creatures.length = creatures.length;
      creatures.forEach((cr, i) => {
        const v = view.creatures[i] || (view.creatures[i] = {});
        v.sprite = cr.sprite; v.x = lerp(cr.px ?? cr.x, cr.x) + 0.5; v.y = lerp(cr.py ?? cr.y, cr.y) + 0.5; v.face = cr.face; v.frame = cr.frame;
      });
      view.treat = items.treat ? { x: items.treat.x + 0.5, y: items.treat.y + 0.5 } : null;
      const bl = items.ball;
      view.ball = bl ? { x: bl.cx + 0.5 + (bl.rolling ? bl.dx * Math.min(1, bl.prog) : 0), y: bl.cy + 0.5 + (bl.rolling ? bl.dy * Math.min(1, bl.prog) : 0) } : null;
      view.feather = items.feather && !items.feather.gone ? { x: items.feather.x, y: items.feather.y } : null;
      view.gifts = gifts.map((g) => ({ kind: g.kind, x: g.x + 0.5, y: g.y + 0.5 }));
      return view;
    },

    /** Read-only view of the cat for the UI (null when the world has no cat). */
    get cat() {
      if (!cat) return null;
      const r = (v) => Math.round(v);
      return {
        name: name(), catId: world.meta.catId,
        mood: moodView(), activity: activityView(),
        needs: { energy: r(needs.energy), hunger: r(needs.hunger), thirst: r(needs.thirst), fun: r(needs.fun), love: r(needs.love) },
        pins: { thirst: !targets.water.length, hunger: !targets.food.length && !items.treat },
        bond: { value: L.bond, level: level(), label: levelLabel(level()) },
        traits: { ...L.traits }, words: traitWords(L.traits),
        wish: wish ? { kind: wish.kind, left: Math.max(0, wish.until - t) } : null,
        bowl: Math.round(L.bowl), gifts: { ...L.gifts },
      };
    },

    /** Where the pointer is over the world (tile coords), or null when it leaves. */
    pointer(x, y) {
      if (x == null) {
        pointer = null;
        if (items.feather) { items.feather.moved = Math.min(items.feather.moved, t - TOY.featherLeave); items.feather.gone = true; }
        return;
      }
      pointer = { x, y, t };
    },

    /** Click on the cat with Pet. @returns {boolean} true if it landed on the cat */
    pat(x, y) {
      if (!nearCat(x, y)) return false;
      pointer = { x, y, t };
      pet(touchZone(cat.body, x, y, cat.body.pose === 'roll'), 'pat', { x, y });
      return true;
    },

    /** One drag segment with Pet. @returns {boolean} true if any of it crossed the cat */
    stroke(x0, y0, x1, y1) {
      if (!cat) return false;
      const b = cat.body, hit = clip(x0, y0, x1, y1, b.x - 0.5, b.y - 0.5, b.x + 0.5, b.y + 0.5);
      pointer = { x: x1, y: y1, t };
      if (!hit) return false;
      const len = Math.hypot(x1 - x0, y1 - y0) * (hit[1] - hit[0]), m = (hit[0] + hit[1]) / 2;
      const mx = x0 + (x1 - x0) * m, my = y0 + (y1 - y0) * m;
      strokeAcc += len;
      while (cat && strokeAcc >= TOUCH.strokeLen) {
        strokeAcc -= TOUCH.strokeLen;
        pet(touchZone(b, mx, my, b.pose === 'roll'), 'stroke', { x: x1, y: y1 });
      }
      return true;
    },

    /** Click open ground with Pet. @returns {boolean} true if the cat comes */
    call(x, y) {
      if (!cat || !openAt(x, y)) return false;
      pointer = { x, y, t };
      if (t - calledAt < CALL_COOLDOWN) { say('call.again', {}, true); return false; }
      calledAt = t;
      const id = cat.brain.current?.id;
      if (id === 'flee' || id === 'scared') return false;
      if (cat.asleepNow) { say('call.asleep', {}, true); return false; }
      if (['eat', 'drink', 'treat', 'carry', 'stalk', 'ball'].includes(id)) { say('call.busy', {}, true); return false; }
      if (rnd() >= CALL_ODDS[level()] * (0.7 + L.traits.affectionate * 0.5)) { say('call.ignore', {}, true); return false; }
      return cat.brain.force('come', { x, y }, cat);
    },

    /** Drop a treat on open ground. */
    dropTreat(x, y) {
      if (!openAt(x, y)) return false;
      items.treat = { x: Math.floor(x), y: Math.floor(y) };
      treatLog = treatLog.filter((s) => t - s < BOND_GAIN.treatWindow); treatLog.push(t);
      if (cat) {
        if (cat.asleepNow) say('treat.wake', {}, true);
        if (cat.brain.current?.id !== 'flee') cat.brain.interrupt(cat);
      }
      return true;
    },

    /** The feather is at (x, y); null when the pointer leaves the world. */
    feather(x, y) {
      if (x == null) {
        if (items.feather) { items.feather.moved = Math.min(items.feather.moved, t - TOY.featherLeave); items.feather.gone = true; }
        return;
      }
      const fx = Math.max(0, Math.min(W - 0.01, x)), fy = Math.max(0, Math.min(H - 0.01, y)), f = items.feather;
      pointer = { x, y, t };
      if (f && Math.hypot(f.x - fx, f.y - fy) < 0.15) { f.x = fx; f.y = fy; f.gone = false; return; }
      items.feather = { x: fx, y: fy, moved: t };
    },

    /** Toss the ball onto open ground. */
    tossBall(x, y) {
      if (!openAt(x, y)) return false;
      const cx = Math.floor(x), cy = Math.floor(y);
      items.ball = { cx, cy, dx: 0, dy: 0, rolling: 0, prog: 0, idle: t };
      items.bats = 0;
      if (cat?.brain.current?.id === 'ball') cat.brain.interrupt(cat);
      say('ball.toss', {}, true);
      return true;
    },

    /** One drag segment with the brush. @returns {boolean} true if it was over the cat */
    brush(x0, y0, x1, y1) {
      if (!cat || segDist(cat.body.x, cat.body.y, x0, y0, x1, y1) >= TOUCH.near) return false;
      pointer = { x: x1, y: y1, t };
      brushAcc += Math.hypot(x1 - x0, y1 - y0);
      while (cat && brushAcc >= TOUCH.brushLen) { brushAcc -= TOUCH.brushLen; brushStroke({ x: x1, y: y1 }); }
      return true;
    },

    /** @returns {'filled'|'full'|'no-bowl'} */
    fillBowl() {
      if (!targets.food.length) { say('bowl.none', {}, true); return 'no-bowl'; }
      if (L.bowl >= 99) { say('bowl.full', {}, true); return 'full'; }
      const wasEmpty = L.bowl <= 0;
      L.bowl = 100;
      if (cat) {
        if (wasEmpty && wish?.kind !== 'food') cat.bond(BOND_GAIN.bowlEmpty);
        if (wish?.kind === 'food') fulfilWish(); else say('bowl.filled', {}, true);
      }
      return 'filled';
    },

    /** What is at a point, without side effects. */
    tapAt(x, y) {
      if (giftAt(x, y)) return 'gift';
      if (nearCat(x, y)) return 'cat';
      if (creatureAt(x, y)) return 'creature';
      if (!inBounds(world, Math.floor(x), Math.floor(y))) return 'blocked';
      if (hasTag(sprite(world, world.map[Math.floor(y) * W + Math.floor(x)]), 'food')) return 'food';
      return openAt(x, y) ? 'ground' : 'blocked';
    },

    /** Keep a gift lying at a point. */
    collectAt(x, y) {
      const g = giftAt(x, y);
      if (!g) return false;
      gifts = gifts.filter((o) => o !== g);
      keepGift(L, g.kind);
      const total = Object.values(L.gifts).reduce((a, b) => a + b, 0);
      if (cat) { cat.bond(BOND_GAIN.gift); cat.feel(EMOTION.push.gift); }
      say(total === 1 ? 'gift.keptFirst' : 'gift.kept', { gift: GIFT_NAMES[g.kind], total }, true);
      events.emit('collect', { kind: g.kind });
      return true;
    },

    /** Shoo a creature at a point. */
    shooAt(x, y) {
      const cr = creatureAt(x, y);
      if (!cr) return false;
      say(shoo(cr), { creature: (sprite(world, cr.sprite)?.name || 'creature').toLowerCase() }, true);
      return true;
    },

    /** Call after any edit: re-reads tags, habitats and actors; a curious cat goes to sniff what is new. */
    worldChanged() {
      const resized = world.width !== W || world.height !== H;
      if (world.meta.catId !== lifeCat) {           /* another cat moved in (a switch, or undoing one): take up its life */
        lifeCat = world.meta.catId;
        L = world.meta.life = normLife(world.meta.life); Object.assign(needs, L.needs); dropWish();
      } else world.meta.life = L;                   /* same cat: the live record stays the truth */
      readWorld();
      const key = JSON.stringify(world.actors);
      if (resized || key !== actorsKey) {
        actorsKey = key;
        creatures = createCreatures(world, rnd);
        placeCat();
      } else refreshCreatures(world, creatures);
      const fresh = [];
      if (!resized) for (let i = 0; i < W * H; i++) if (world.map[i] && world.map[i] !== lastMap[i]) fresh.push(i);
      lastMap = world.map.slice();
      gifts = gifts.filter((g) => openAt(g.x, g.y));
      if (items.ball && !openAt(items.ball.cx, items.ball.cy)) items.ball = null;
      if (items.treat && !openAt(items.treat.x, items.treat.y)) items.treat = null;
      if (!cat) return;
      for (let i = fresh.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [fresh[i], fresh[j]] = [fresh[j], fresh[i]]; }
      if (resized) cat.novel = [];                  /* old cell numbers point elsewhere now */
      if (fresh.length) cat.novel = fresh.slice(0, 3);
      if (!open(cat.cell())) unstick();
      if (!cat.asleepNow) { cat.brain.interrupt(cat); stop(cat.body); }
    },

    /**
     * Bring the cat's life record up to date (needs, time) and return it. It is world.meta.life itself, updated
     * in place, so `world.meta.life = sim.life()` is harmless and toJSON(world) saves it; copy it before keeping it.
     * worldChanged() tells a cat switch by world.meta.catId, not by this object.
     */
    life() {
      return Object.assign(L, lifeRecord(L, needs, now()));
    },

    /** Subscribe to an event; returns an off function. */
    on: (event, fn) => events.on(event, fn),
  };

  return sim;
}
