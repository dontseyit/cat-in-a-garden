// Utility selection with commitment: score every behaviour each step, keep the current one unless it ends,
// fails or is clearly beaten, let urgent things interrupt, and pick among the top three by softmax.
// A short memory makes recent repeats score lower so the cat does not loop.

import { BRAIN } from './tuning.js';

/**
 * @typedef {object} Behaviour
 * @property {string} id
 * @property {string} label            activity words for the readout
 * @property {(ctx:object)=>number} score
 * @property {(ctx:object, run:object)=>boolean|void} start   false = cannot start
 * @property {(ctx:object, run:object, dt:number)=>'running'|'done'|'failed'} step
 * @property {(ctx:object, run:object)=>void} [stop]          called when interrupted
 * @property {boolean} [interruptible] default true
 * @property {boolean} [need]          exempt from the variety penalty
 * A run may set: run.only = [ids] (only these urgent rivals may interrupt; [] locks it),
 * run.next = {id, data} (start this behaviour when the run is done).
 */

/**
 * @param {Behaviour[]} list
 * @returns brain with step(ctx, dt), force(id, data, ctx), interrupt(ctx), current, run, memory
 */
export function createBrain(list) {
  const byId = new Map(list.map((b) => [b.id, b]));
  const brain = { current: null, run: null, since: 0, memory: [] };

  const remember = (id, t, failed = false) => {
    brain.memory.unshift({ id, t, failed });
    brain.memory.length = Math.min(brain.memory.length, BRAIN.memory);
  };
  const end = (ctx, interrupted, failed = false) => {
    if (!brain.current) return;
    if (interrupted) brain.current.stop?.(ctx, brain.run);
    remember(brain.current.id, ctx.t, failed);
    brain.current = null; brain.run = null;
  };
  const begin = (ctx, b, data, score = 0) => {
    const run = { data, t0: ctx.t, score };
    brain.current = b; brain.run = run; brain.since = ctx.t;
    if (b.start(ctx, run) === false) { brain.current = null; brain.run = null; remember(b.id, ctx.t, true); return false; }
    return true;
  };
  const scoreOf = (ctx, b) => {
    let s = b.score(ctx);
    if (!(s > 0)) return 0;
    if (brain.memory.some((m) => m.failed && m.id === b.id && ctx.t - m.t < BRAIN.retry)) return 0;
    if (!b.need && s < BRAIN.urgent && brain.memory.some((m) => m.id === b.id && ctx.t - m.t < BRAIN.variety)) s *= BRAIN.repeat;
    return s;
  };
  const choose = (ctx, scored) => {
    const top = scored.filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, 3);
    if (!top.length) return false;
    if (top[0][0] >= BRAIN.urgent) return begin(ctx, top[0][1], undefined, top[0][0]);
    const best = top[0][0], ws = top.map(([s]) => Math.exp((s - best) / BRAIN.temperature));
    let r = ctx.rnd() * ws.reduce((a, b) => a + b, 0);
    for (let k = 0; k < top.length; k++) {
      r -= ws[k];
      if (r <= 0 || k === top.length - 1) {
        if (begin(ctx, top[k][1], undefined, top[k][0])) return true;
        break;
      }
    }
    return false;
  };

  /** Advance the current behaviour, then decide whether to keep it. */
  brain.step = (ctx, dt) => {
    if (brain.current) {
      const run = brain.run, res = brain.current.step(ctx, run, dt);
      if (res !== 'running') {
        end(ctx, false, res === 'failed');
        if (res === 'done' && run.next && byId.has(run.next.id)) begin(ctx, byId.get(run.next.id), run.next.data);
      }
    }
    const scored = list.map((b) => [scoreOf(ctx, b), b]);
    if (!brain.current) {
      // a few tries: a behaviour that cannot start is skipped (it lands in memory and scores lower)
      for (let k = 0; k < 4 && !brain.current; k++) if (!choose(ctx, scored.map(([, b]) => [scoreOf(ctx, b), b]))) break;
      return;
    }
    const cur = brain.current, run = brain.run;
    let best = null;
    for (const [s, b] of scored) if (b !== cur && (!best || s > best[0])) best = [s, b];
    if (!best || best[0] <= 0) return;
    // commitment: the current behaviour holds with the score it started with, plus the inertia bonus
    const curScore = Math.max(cur.score(ctx), Math.min(run.score, BRAIN.urgent - 0.01)) * BRAIN.inertia;
    if (best[0] >= BRAIN.urgent && best[0] > curScore) {
      if (!run.only || run.only.includes(best[1].id)) { end(ctx, true); begin(ctx, best[1], undefined, best[0]); }
      return;
    }
    // a need that has grown (thirst, hunger, sleep, loneliness) may take over a pastime; pastimes never cut each other off
    const rival = scored.filter(([sc, b]) => b !== cur && b.need && sc > 0).sort((x, y) => y[0] - x[0])[0];
    if (rival && cur.interruptible !== false && !run.only && ctx.t - brain.since >= BRAIN.minCommit && rival[0] > curScore + BRAIN.margin) {
      end(ctx, true); begin(ctx, rival[1], undefined, rival[0]);
    }
  };

  /** Start a behaviour now (an event: a fright, a call, a pet). Returns false if it could not start. */
  brain.force = (id, data, ctx) => {
    const b = byId.get(id);
    if (!b) return false;
    end(ctx, true);
    return begin(ctx, b, data);
  };

  /** Drop the current behaviour (the world changed under it). */
  brain.interrupt = (ctx) => end(ctx, true);

  return brain;
}
