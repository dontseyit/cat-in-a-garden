// The cat's behaviours (ported from the old decide/arrive/activity code, then extended): each one scores
// itself from the cat's needs, traits, emotion and surroundings, and runs as a short list of tasks
// (walk somewhere, hold a pose, do something on arrival). Scores ≥ BRAIN.urgent interrupt at once.

import { GAIN, URGENT, TIME, RANGE, TOY, GIFT, BRAIN, DAY, POINTER, BEAT, BOND_GAIN, EMOTION, MARK } from './tuning.js';
import { nearest } from '../nav.js';
import { GIFT_NAMES } from '../../content/lines.js';
import { lookAt, stop } from './body.js';
import { amuse } from './needs.js';

const U = BRAIN.urgent;
const between = (ctx, [a, b]) => a + ctx.rnd() * (b - a);
const chance = (ctx, p) => ctx.rnd() < p;
const pickOne = (ctx, list) => list[Math.floor(ctx.rnd() * list.length)];

/** Is any of the cells reachable within r steps (no randomness, safe to call while scoring)? */
const within = (dist, cells, r = Infinity) => cells.some((i) => dist[i] > 0 ? dist[i] <= r : dist[i] === 0);
const crep = (ctx) => (ctx.phase === 'dawn' || ctx.phase === 'dusk' ? DAY.playDawnDusk : 1);
const zest = (ctx) => 0.7 + ctx.em.arousal * 0.6;
const content = (n) => n.fun > 50 && n.love > 45 && n.hunger < 60 && n.thirst < 60;

/* ---------- tasks: walk, hold a pose, do something ---------- */

const go = (cell, gait = 'walk', more) => ({ go: cell, gait, ...more });
const act = (pose, dur, more) => ({ pose, dur, ...more });
const run = (fn) => ({ fn });

/** Run a behaviour's task list. Tasks: {go, gait, pauses, fun, say}, {pose, dur, every, say, label}, {fn}. */
function tasks(ctx, r, dt) {
  for (let guard = 0; guard < 12; guard++) {
    const k = r.tasks[0];
    if (!k) return 'done';
    if (!k.begun) {
      k.begun = true; k.left = k.dur; k.t = 0;
      if (k.label) r.label = k.label;
      if (k.say && k.go == null) ctx.say(...[].concat(k.say));
      if (k.fn) {
        r.tasks.shift();
        const out = k.fn(ctx, r);
        if (out === false) return 'failed';
        if (Array.isArray(out)) r.tasks.unshift(...out);
        continue;
      }
      if (k.go != null) {
        if (!ctx.walkTo(k.go, k.gait)) return 'failed';
        if (k.say && ctx.body.route.length) ctx.say(...[].concat(k.say));  // no "heads over" when already there
      }
    }
    if (k.go != null) {
      const res = ctx.walk(dt, k);
      if (res === 'blocked') return 'failed';
      if (res === 'moving') return 'running';
      r.tasks.shift();
      continue;
    }
    k.t += dt; k.left -= dt;
    const poses = [].concat(k.pose);
    ctx.body.pose = poses[Math.floor(k.t / BEAT) % poses.length];
    const res = k.every?.(ctx, r, dt, k);
    if (res === 'stop') return 'done';
    if (res === 'done' || k.left <= 0) r.tasks.shift();
    return 'running';
  }
  return 'running';
}

/** A behaviour made of tasks. `plan(ctx, run)` returns the task list or false. */
function planned(id, label, score, plan, more = {}) {
  return {
    id, label, score, interruptible: true, ...more,
    start(ctx, r) { const list = plan(ctx, r); if (!list) return false; r.tasks = list; return true; },
    step: (ctx, r, dt) => tasks(ctx, r, dt),
  };
}

/** Idle extras while sitting or loafing: look at you when you are near, now and then a quick lick. */
function idle(ctx, r, dt, k) {
  const p = ctx.pointerFresh(POINTER.look);
  if (p && Math.max(Math.abs(p.x - ctx.body.x), Math.abs(p.y - ctx.body.y)) <= RANGE.pointerLook) lookAt(ctx.body, p.x);
  if (k.glance > 0) { k.glance -= dt; ctx.body.pose = 'groom'; } else if (k.pose === 'sit' && k.left > 0.8 && chance(ctx, 0.1 * dt)) k.glance = BEAT;
}

/* ---------- needs ---------- */

const drink = planned('drink', 'Drinking', (ctx) => {
  const t = ctx.needs.thirst, cells = ctx.targets('water');
  if (!cells.length || !within(ctx.dist(), cells)) return 0;
  return t > URGENT.thirst ? U + t / 100 : t > 45 ? t / 100 : 0;
}, (ctx) => {
  const g = nearest(ctx.dist(), ctx.targets('water'), ctx.rnd);
  if (g < 0) return false;
  return [go(g, 'walk', { say: 'go.drink' }), act('crouch', TIME.drinkMax, {
    say: 'drink', every: (c, r, dt) => { c.needs.thirst = Math.max(0, c.needs.thirst - GAIN.drink * dt); return c.needs.thirst <= 0 ? 'done' : null; },
  })];
}, { need: true });

const eat = planned('eat', 'Eating', (ctx) => {
  const h = ctx.needs.hunger, cells = ctx.targets('food');
  if (!cells.length || ctx.life.bowl <= 0 || !within(ctx.dist(), cells)) return 0;
  return h > URGENT.hunger ? U + h / 100 : h > 55 ? h / 100 : 0;
}, (ctx) => {
  const g = nearest(ctx.dist(), ctx.targets('food'), ctx.rnd);
  if (g < 0) return false;
  return [go(g, 'walk', { say: ['go.eat', { thing: ctx.thingAt(g) }] }), act('crouch', TIME.eatMax, {
    say: ctx.thingAt(g) ? ['eat.from', { thing: ctx.thingAt(g) }] : 'eat',
    every: (c, r, dt) => {
      const bite = Math.min(c.needs.hunger, GAIN.eat * dt, c.life.bowl / GAIN.bowlPerHunger);
      c.needs.hunger -= bite; c.life.bowl = Math.max(0, c.life.bowl - bite * GAIN.bowlPerHunger);
      if (c.needs.hunger > 0.01 && c.life.bowl > 0.01) return null;
      c.flags.groomSoon = true; c.emit('fed', { bowl: Math.round(c.life.bowl) });
      if (c.life.bowl <= 0.01) { c.life.bowl = 0; c.say('bowl.clean'); }
      return 'done';
    },
  })];
}, { need: true });

const askFood = planned('askFood', 'Asking for food', (ctx) => (ctx.wish?.kind === 'food' && ctx.targets('food').length ? 1.5 : 0), (ctx) => {
  const g = nearest(ctx.dist(), ctx.targets('food'), ctx.rnd, Infinity, 1);
  const wait = act('sit', TIME.askFood, {
    say: 'askfood.arrive',
    every: (c, r, dt, k) => {
      if (c.wish?.kind !== 'food') return 'done';
      if (Math.floor(k.t / TIME.meowEvery) !== Math.floor((k.t - dt) / TIME.meowEvery) && chance(c, 0.35)) c.say('bowl.wait');
      return null;
    },
  });
  return g >= 0 && ctx.dist()[g] > 0 ? [go(g, 'walk', { say: 'go.askfood' }), wait] : [wait];
}, { need: true });

function napSpot(ctx) {
  const dist = ctx.dist(), p = ctx.pointerFresh(POINTER.napNear);
  if (ctx.level() >= 3 && p && chance(ctx, 0.5)) {
    const g = nearest(dist, ctx.around(Math.floor(p.x), Math.floor(p.y)), ctx.rnd, RANGE.napNearYou, 1);
    if (g >= 0) return g;
  }
  const favs = ctx.favCells().filter((i) => dist[i] >= 0);
  if (favs.length && chance(ctx, 0.5)) { const g = nearest(dist, favs, ctx.rnd, 30, 1); if (g >= 0) return g; }
  const g = nearest(dist, ctx.targets('nap'), ctx.rnd);
  return g >= 0 ? g : ctx.cell();
}

const nap = planned('nap', 'Getting sleepy', (ctx) => {
  const e = ctx.needs.energy, T = ctx.traits, night = ctx.phase === 'night';
  if (e < URGENT.energyBase + T.lazy * URGENT.energyLazy) return U + (1 - e / 100);
  if (e >= (night ? 70 : 55)) return 0;
  return (1 - e / 100) * (0.25 + T.lazy) * (night ? DAY.napNight : 1) * (1.2 - ctx.em.arousal * 0.4);
}, (ctx) => {
  const sleep = [
    run((c, r) => { r.only = ['treat', 'stalk']; r.asleep = true; c.likeSpot(1); c.sayAt('nap.start', 'nap'); }),
    act('sleep', TIME.napMax, { label: 'Napping', every: (c) => (c.needs.energy >= 100 ? 'done' : null) }),
    run((c, r) => { r.only = null; r.asleep = false; c.say('wake'); c.flags.groomSoon = chance(c, 0.5); }),
    act('stretch', TIME.stretch, { label: 'Stretching' }),
  ];
  return [go(napSpot(ctx), 'walk', { say: 'go.nap' }), run((c) => {
    if (c.level() >= 1 && !c.flags.kneaded && chance(c, 0.5)) {
      c.flags.kneaded = true;
      return [act(['crouch', 'loaf'], TIME.knead, { label: 'Kneading', say: 'knead' }), ...sleep];
    }
    c.flags.kneaded = false;
    return sleep;
  })];
}, { need: true });

/* ---------- resting ---------- */

const groom = planned('groom', 'Grooming', (ctx) => (ctx.flags.groomSoon ? 0.7 : 0.1), (ctx) => {
  ctx.flags.groomSoon = false;
  return [act(['groom', 'sit'], between(ctx, TIME.groom), { say: 'groom' })];
});

const loaf = planned('loaf', 'Loafing', (ctx) => (content(ctx.needs) ? 0.15 + ctx.traits.lazy * 0.5 : 0.1),
  (ctx, r) => { r.loafing = true; return [act('loaf', between(ctx, TIME.loaf), { say: 'loaf', every: idle })]; });

const sit = planned('sit', 'Sitting', () => 0.15, (ctx) => {
  const shade = ctx.thingBy('hide');
  return [act('sit', between(ctx, TIME.sit), { say: shade ? ['sit.by', { thing: shade }] : 'sit', every: idle })];
});

const sitBy = planned('sitBy', 'Resting', (ctx) => {
  const cells = ctx.targets('hide');
  return cells.length && within(ctx.dist(), cells, RANGE.hide) ? 0.12 + ctx.traits.affectionate * 0.12 : 0;
}, (ctx, r) => {
  const g = nearest(ctx.dist(), ctx.targets('hide'), ctx.rnd, RANGE.hide);
  if (g < 0) return false;
  const thing = ctx.besideName(g, 'hide');
  if (chance(ctx, 0.5)) {
    r.label = 'Cheek rubbing';
    return [go(g, 'walk', { say: ['go.rub', { thing }] }), act(['loaf', 'sit'], TIME.rub, { say: ['rub', { thing }] }), run((c) => { c.likeSpot(1); })];
  }
  return [go(g, 'walk', { say: ['go.sit', { thing }] }), act('sit', between(ctx, TIME.sitBy), { say: ['sit.arrive', { thing }], every: idle })];
});

const fav = planned('fav', 'Favourite spot', (ctx) => {
  const d = ctx.dist();
  return ctx.favCells().some((i) => d[i] > 0 && d[i] < RANGE.fav) ? (content(ctx.needs) ? 0.3 : 0.15) : 0;
}, (ctx, r) => {
  const d = ctx.dist(), favs = ctx.favCells().filter((i) => d[i] > 0 && d[i] < RANGE.fav);
  if (!favs.length) return false;
  const g = pickOne(ctx, favs), thing = ctx.besideName(g, 'hide') || ctx.besideName(g, 'nap');
  return [go(g, 'walk', { say: thing ? ['go.favBy', { thing }] : 'go.fav' }), run((c) => { c.likeSpot(0.5); r.loafing = true; }),
    act('loaf', between(ctx, TIME.loaf), { say: thing ? ['fav.arriveBy', { thing }] : 'fav.arrive', every: idle })];
});

/* ---------- play and curiosity ---------- */

const toy = planned('toy', 'Playing', (ctx) => {
  const cells = ctx.targets('toy'), n = ctx.needs;
  if (!cells.length || n.energy <= 25 || !within(ctx.dist(), cells, RANGE.toy)) return 0;
  return (1 - n.fun / 100) * (0.25 + ctx.traits.playful) * 0.8 * crep(ctx) * zest(ctx);
}, (ctx, r) => {
  const g = nearest(ctx.dist(), ctx.targets('toy'), ctx.rnd, RANGE.toy);
  if (g < 0) return false;
  r.play = true;
  return [go(g, 'trot', { say: 'go.play' }), act(['crouch', 'pounce'], TIME.toy, {
    say: ['play', { thing: ctx.thingBy('toy') || ctx.besideName(g, 'toy') }],
    every: (c, rr, dt, k) => {
      amuse(c.needs, GAIN.toy * dt);
      if (Math.floor(k.t / (BEAT * 2)) !== Math.floor((k.t - dt) / (BEAT * 2))) c.body.face = -c.body.face;
      return null;
    },
  }), run((c) => { c.feel(EMOTION.push.play); })];
});

const fish = planned('fish', 'Fishing', (ctx) => {
  const n = ctx.needs, cells = ctx.targets('water');
  if (n.energy <= 30 || !cells.length || !within(ctx.dist(), cells, RANGE.shore)) return 0;
  return (0.15 + ctx.traits.curious * ctx.traits.playful) * (1 - n.fun / 120) * crep(ctx);
}, (ctx, r) => {
  const g = nearest(ctx.dist(), ctx.targets('water'), ctx.rnd, RANGE.shore);
  if (g < 0) return false;
  r.play = true;
  return [go(g, 'sneak', { say: 'go.fish' }), act(['crouch', 'pounce'], between(ctx, TIME.fish), {
    say: 'fish', every: (c, rr, dt) => { amuse(c.needs, GAIN.fish * dt); return null; },
  }), run((c, rr) => { if (!c.maybeGift(GIFT.fishOdds, rr)) c.say('fish.miss'); })];
});

const closeCreatures = (ctx) => ctx.creatures.filter((c) => !c.scary && Math.abs(c.cx - ctx.cx()) + Math.abs(c.cy - ctx.cy()) <= RANGE.creature);

const watch = planned('watch', 'Watching', (ctx) => (ctx.em.fear < 0.3 && closeCreatures(ctx).length ? 0.12 + ctx.traits.curious * 0.2 : 0), (ctx, r) => {
  const list = closeCreatures(ctx);
  if (!list.length) return false;
  const c = pickOne(ctx, list), name = ctx.creatureName(c);
  r.label = `Watching the ${name}`;
  return [act('crouch', between(ctx, TIME.watch), {
    say: ['watch', { creature: name }],
    every: (cc, rr, dt) => { lookAt(cc.body, c.x + 0.5); amuse(cc.needs, GAIN.watch * dt); return null; },
  }), run((cc, rr) => {
    if (cc.creatures.includes(c) && chance(cc, 0.3 + cc.traits.playful * 0.4)) rr.next = { id: 'chase', data: c };
  })];
});

const chase = {
  id: 'chase', label: 'Stalking', interruptible: true,
  score: (ctx) => (ctx.em.fear < 0.3 && ctx.needs.energy > 30 && closeCreatures(ctx).length
    ? (1 - ctx.needs.fun / 100) * (0.35 + ctx.traits.playful) * crep(ctx) * zest(ctx) : 0),
  start(ctx, r) {
    const c = r.data || pickOne(ctx, closeCreatures(ctx));
    if (!c) return false;
    r.c = c; r.name = ctx.creatureName(c); r.label = `Stalking the ${r.name}`; r.repath = 0; r.play = true;
    ctx.say('chase.start', { creature: r.name });
    return true;
  },
  step(ctx, r, dt) {
    const c = r.c, body = ctx.body;
    if (r.pounced != null) { r.pounced -= dt; body.pose = 'pounce'; return r.pounced > 0 ? 'running' : 'done'; }
    if (!ctx.creatures.includes(c)) return 'done';
    const cx = ctx.cx(), cy = ctx.cy();
    if (Math.abs(c.cx - cx) + Math.abs(c.cy - cy) <= 1) {
      stop(body); lookAt(body, c.x + 0.5); body.pose = 'pounce'; r.pounced = TIME.pounce;
      c.flee = 4; amuse(ctx.needs, GAIN.creaturePounce); ctx.feel(EMOTION.push.play);
      ctx.say('pounce', { creature: r.name }); ctx.emit('pounce', { on: 'creature' });
      return 'running';
    }
    if (ctx.t - r.t0 > TIME.chaseGiveUp) { ctx.say('chase.bored', { creature: r.name }); r.next = { id: 'sit' }; return 'done'; }
    const d = Math.abs(c.cx - cx) + Math.abs(c.cy - cy);
    if (d <= RANGE.crouchAt && r.crouched === undefined) { r.crouched = BEAT; stop(body); }
    if (r.crouched > 0) { r.crouched -= dt; body.pose = 'crouch'; return 'running'; }
    r.repath -= dt;
    if (r.repath <= 0) {
      r.repath = TIME.chaseRepath;
      const g = nearest(ctx.dist(), [c.cy * ctx.w + c.cx, ...ctx.around(c.cx, c.cy)], ctx.rnd, Infinity, 1);
      if (g < 0 || !ctx.walkTo(g, d <= RANGE.crouchAt ? 'sneak' : 'trot')) { ctx.say('chase.unreachable', { creature: r.name }); return 'failed'; }
    }
    return ctx.walk(dt, {}) === 'blocked' ? 'failed' : 'running';
  },
};

const zoomies = planned('zoomies', 'Zoomies', (ctx) => {
  const n = ctx.needs;
  return n.energy > 70 && n.fun < 75 ? ctx.traits.playful * 0.18 * crep(ctx) * zest(ctx) : 0;
}, (ctx, r) => {
  const d = ctx.dist(), far = ctx.reachable().filter((i) => d[i] >= RANGE.zoomies[0] && d[i] <= RANGE.zoomies[1]);
  if (!far.length) return false;
  r.play = true;
  return [go(pickOne(ctx, far), 'dash', { say: 'zoomies', funPerSec: GAIN.zoomies }), act('sit', TIME.zoomiesStop, { say: 'zoomies.end' })];
});

const wander = planned('wander', 'Exploring', (ctx) => 0.15 + ctx.traits.curious * 0.45, (ctx, r) => {
  const d = ctx.dist(), max = RANGE.wanderMax + Math.round(ctx.traits.curious * RANGE.wanderCurious);
  const cells = ctx.reachable().filter((i) => d[i] >= RANGE.wanderMin && d[i] <= max && ctx.safe(i));
  if (!cells.length) return false;
  return [go(pickOne(ctx, cells), 'walk', { say: 'go.wander', pauses: true, funPerTile: GAIN.wanderTile }), run((c) => {
    if (c.maybeGift(GIFT.wanderOdds, r)) return [];
    if (chance(c, 0.3 + c.traits.curious * 0.3)) return [act('crouch', TIME.sniffShort, { say: 'sniff', label: 'Sniffing' })];
    return [act('sit', between(c, TIME.wanderEnd), { every: idle })];
  })];
});

const sniffNew = planned('sniffNew', 'Sniffing', (ctx) => (ctx.novel.length ? 0.6 + ctx.traits.curious : 0), (ctx) => {
  const i = ctx.novel.shift();
  if (i == null) return false;
  const x = i % ctx.w, y = Math.floor(i / ctx.w), around = ctx.around(x, y);
  if (ctx.open(i)) around.push(i);
  const g = nearest(ctx.dist(), around, ctx.rnd, 30, 1);
  if (g < 0) return false;
  const thing = ctx.thingAt(i) || 'spot';
  return [go(g, 'walk', { say: 'go.sniff' }), run((c) => { lookAt(c.body, x + 0.5); amuse(c.needs, GAIN.sniffNew); }),
    act('crouch', TIME.sniff, { say: ['sniff.new', { thing }] })];
});

/* ---------- you ---------- */

/** Walk beside a point and sit with you: visits, coming when called, greetings. */
function toYou(kind, gait, sayGo, saySit, extra) {
  return (ctx, r) => {
    const p = r.data || ctx.pointerFresh(POINTER.visit);
    if (!p) return false;
    const g = ctx.approach(Math.floor(p.x), Math.floor(p.y), RANGE.comeWithin);
    if (g < 0) { if (kind === 'come') ctx.say('call.blocked'); return false; }
    return [go(g, gait, { say: sayGo }), run((c) => {
      lookAt(c.body, p.x);
      c.needs.love = Math.min(100, c.needs.love + GAIN.visitLove); c.bond(BOND_GAIN.visit);
      extra?.(c);
    }), act('sit', kind === 'greet' ? TIME.greet : TIME.visit, { say: saySit, every: idle })];
  };
}

const youOk = (ctx) => (1 + ctx.em.valence * 0.5) * (1 - ctx.em.irritation);

const visit = planned('visit', 'Visiting you', (ctx) => (ctx.pointerFresh(POINTER.visit) && ctx.level() >= 2 ? (0.25 + ctx.traits.affectionate * 0.4) * youOk(ctx) : 0),
  toYou('visit', 'walk', 'go.visit', 'visit.arrive'));

const lonely = planned('lonely', 'Coming to you', (ctx) => (ctx.pointerFresh(POINTER.visit) && ctx.level() >= 1 && ctx.needs.love < 45
  ? (1 - ctx.needs.love / 100) * ctx.traits.affectionate * youOk(ctx) : 0), toYou('lonely', 'walk', 'go.come', 'come.arrive'), { need: true });

const come = planned('come', 'Coming', () => 0, toYou('come', 'trot', 'go.come', 'come.arrive'), { interruptible: false });

const greet = planned('greet', 'Greeting you', () => 0, toYou('greet', 'trot', null, 'visit.arrive', (c) => {
  c.heart(MARK.heartLong); c.mark('greet', MARK.greet); c.emit('greet', {});
}), { interruptible: false });

/* ---------- your toys and treats ---------- */

const stalk = {
  id: 'stalk', label: 'Stalking the feather', interruptible: true,
  score(ctx) {
    if (!ctx.featherLive() || !ctx.wantsToy()) return 0;
    return 20;
  },
  start(ctx, r) {
    r.play = true; r.wiggle = 0; r.repath = 0;
    ctx.say(ctx.justWoke() ? 'feather.wake' : 'feather.spot');
    return true;
  },
  step(ctx, r, dt) {
    const f = ctx.items.feather, body = ctx.body;
    if (r.pounce > 0) { r.pounce -= dt; ctx.walk(dt, {}); body.pose = 'pounce'; return 'running'; }
    if (!f || !ctx.featherLive() || !ctx.wantsToy()) {
      ctx.say(ctx.needs.fun > 90 ? 'feather.enough' : 'feather.bored');
      r.next = { id: 'sit' };
      return 'done';
    }
    lookAt(body, f.x);
    const d = Math.max(Math.abs(f.x - body.x), Math.abs(f.y - body.y));
    if (d <= TOY.featherReach) {
      if (r.wiggle < TOY.wiggle) { stop(body); r.wiggle += dt; body.pose = 'crouch'; return 'running'; }
      r.wiggle = 0; r.pounce = TOY.pounce;
      const fi = Math.floor(f.y) * ctx.w + Math.floor(f.x);
      /* the lunge starts moving this step: a step without walk() stops the body and drops the route */
      if (ctx.open(fi) && fi !== ctx.cell() && ctx.walkTo(fi, 'dash')) ctx.walk(dt, {}); else stop(body);
      body.pose = 'pounce';
      ctx.needs.fun = Math.min(100, ctx.needs.fun + GAIN.featherPounce);
      ctx.needs.energy = Math.max(0, ctx.needs.energy - GAIN.featherEnergy);
      ctx.feel(EMOTION.push.play);
      ctx.pounced();
      return 'running';
    }
    r.wiggle = 0;
    r.repath -= dt;
    if (r.repath <= 0) {
      r.repath = TIME.chaseRepath;
      const fx = Math.floor(f.x), fy = Math.floor(f.y), around = ctx.around(fx, fy);
      if (ctx.open(fy * ctx.w + fx)) around.push(fy * ctx.w + fx);
      const g = nearest(ctx.dist(), around, ctx.rnd, Infinity, 1);
      if (g < 0 || !ctx.walkTo(g, d < 4 ? 'sneak' : 'trot')) { if (d > 2.5) body.pose = 'crouch'; return 'running'; }
    }
    if (ctx.walk(dt, {}) === 'arrived') body.pose = 'crouch';
    return 'running';
  },
};

const ball = {
  id: 'ball', label: 'Chasing the ball', interruptible: true,
  score: (ctx) => (ctx.items.ball && !ctx.items.ball.rolling && !ctx.asleepNow && ctx.wantsToy() ? 20 : 0),
  start(ctx, r) { r.play = true; r.repath = 0; ctx.say('ball.chase'); return true; },
  step(ctx, r, dt) {
    const b = ctx.items.ball, body = ctx.body;
    if (r.bat > 0) { r.bat -= dt; body.pose = 'pounce'; return 'running'; }
    if (!b || !ctx.wantsToy() || ctx.items.bats >= TOY.ballMaxBats) {
      if (b && ctx.items.bats >= TOY.ballMaxBats) { ctx.say('ball.over'); ctx.items.ball = null; }
      r.next = { id: 'sit' };
      return 'done';
    }
    if (!b.rolling && Math.abs(b.cx - ctx.cx()) + Math.abs(b.cy - ctx.cy()) <= 1) {
      stop(body); lookAt(body, b.cx + 0.5); body.pose = 'pounce'; r.bat = TOY.pounce;
      ctx.batBall();
      return 'running';
    }
    r.repath -= dt;
    if (r.repath <= 0) {
      r.repath = TIME.chaseRepath;
      const g = nearest(ctx.dist(), ctx.around(b.cx, b.cy), ctx.rnd, Infinity, 1);
      if (g < 0 || !ctx.walkTo(g, 'trot')) {
        if (b.rolling) return 'running';
        ctx.say('ball.unreachable'); ctx.items.ball = null; r.next = { id: 'sit' }; return 'done';
      }
    }
    ctx.walk(dt, {});
    return 'running';
  },
};

const treat = planned('treat', 'Getting the treat', (ctx) => (ctx.items.treat ? 30 : 0), (ctx, r) => {
  const tr = ctx.items.treat, i = tr.y * ctx.w + tr.x;
  if (ctx.dist()[i] < 0) { ctx.items.treat = null; ctx.say('treat.unreachable'); return false; }
  r.only = ['treat'];
  return [go(i, 'trot', { say: 'go.treat' }), run((c) => c.eatTreat()), act('crouch', TIME.treatEat, { label: 'Eating' })];
}, { need: true });

/* ---------- gifts and frights ---------- */

const carry = planned('carry', 'Carrying a gift', () => 0, (ctx, r) => {
  const kind = r.data?.kind;
  if (!kind) return false;
  ctx.carry = kind;
  const d = ctx.dist(), p = ctx.level() >= 2 ? ctx.pointerFresh(GIFT.pointerFresh) : null;
  let g = -1;
  if (p) g = nearest(d, ctx.around(Math.floor(p.x), Math.floor(p.y)), ctx.rnd, GIFT.toYouWithin, 1);
  r.toYou = g >= 0;
  if (g < 0) g = nearest(d, ctx.targets('home'), ctx.rnd, GIFT.homeWithin, 2);
  if (g < 0) g = ctx.cell();
  return [go(g, 'walk', { say: ['gift.found', { gift: GIFT_NAMES[kind] }] }), run((c) => {
    const home = r.toYou ? '' : c.thingBy('home');
    c.dropGift(r.toYou ? 'gift.drop.you' : home ? 'gift.drop.home' : 'gift.leave', home);
    c.heart(2); c.emit('gift', { kind });
  }), act('sit', TIME.gift, { every: idle })];
}, {
  interruptible: false,
  stop(ctx) { if (ctx.carry) ctx.dropGift('gift.leave'); },
});

const flee = planned('flee', 'Running away', () => 0, (ctx, r) => {
  r.only = [];
  const g = r.data?.cell ?? -1;
  if (g < 0) { r.next = { id: 'scared' }; return [run(() => [])]; }
  return [go(g, 'dash'), run((c, rr) => { rr.next = { id: 'scared', data: { where: r.data.where } }; })];
}, { interruptible: false });

const scared = planned('scared', 'Hiding', () => 0, (ctx, r) => {
  r.only = ['treat'];
  if (r.data?.where !== undefined) { if (r.data.where) ctx.say('flee.hideBy', { thing: r.data.where }); else ctx.sayAt('flee.hide', 'hide'); }
  return [act('loaf', TIME.scared, { every: (c) => (c.em.fear < 0.05 ? 'done' : null) }),
    run((c) => { c.em.fear = 0; }), act('sit', TIME.calm, { say: 'calm', label: 'Calming down' })];
}, { interruptible: false });

/* ---------- answers to your hand ---------- */

const petted = planned('petted', 'Purring', () => 0, (ctx, r) => (r.data?.roll
  ? (r.label = 'Rolling over', [act('roll', TIME.roll, { every: (c, rr, dt, k) => { if (Math.floor(k.t / 1.2) !== Math.floor((k.t - dt) / 1.2)) c.body.face = -c.body.face; return null; } })])
  : [act('sit', TIME.petted, { every: idle })]), { interruptible: false });

const brushed = planned('brushed', 'Being brushed', () => 0, () => [act(['loaf', 'sit'], TIME.brushed)], { interruptible: false });

const refuse = planned('refuse', 'Walking off', () => 0, (ctx, r) => {
  r.only = [];
  const p = r.data?.at;
  if (p) lookAt(ctx.body, p.x);
  const d = ctx.dist(), away = ctx.reachable().filter((i) => d[i] >= RANGE.away[0] && d[i] <= RANGE.away[1]);
  const list = [act('pounce', TIME.swat, { label: 'Swatting' })];
  if (away.length) list.push(go(pickOne(ctx, away), 'walk'));
  return list;
}, { interruptible: false });

/** Every behaviour, in no particular order (the brain scores them all). */
export const BEHAVIOURS = [
  drink, eat, askFood, nap, groom, loaf, sit, sitBy, fav, toy, fish, watch, chase, zoomies, wander, sniffNew,
  visit, lonely, come, greet, stalk, ball, treat, carry, flee, scared, petted, brushed, refuse,
];

