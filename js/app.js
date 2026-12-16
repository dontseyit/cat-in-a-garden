// App state: the open world and its sim, the mode (play | build), one undo history per world, save scheduling and
// switching worlds. No DOM: the interface listens to app.events and calls these methods.
//
// Events (app.events): 'world' (another world opened), 'changed' (an edit), 'mode' (play|build), 'paused' (bool), 'bowl' (fillBowl result),
// 'toast' (text), 'saved', 'guide' (replay the guide). Sim events reach the interface through app.onSim(name, fn), which survives world switches.

import { createEmitter } from './core/emitter.js';
import { fromJSON, toJSON } from './world/format.js';
import { createHistory } from './world/history.js';
import { growPreset } from './world/edit.js';
import { createSim } from './sim/sim.js';

const SIM_EVENTS = ['say', 'mood', 'activity', 'wish', 'wishDone', 'bond', 'pet', 'refuse', 'fed', 'treat', 'pounce', 'bat',
  'gift', 'collect', 'fright', 'greet'];
const SAVE_DELAY = 800;        /* ms after an edit */
const LIFE_EVERY = 20000;      /* ms between saves of the cat's life while playing */

/**
 * @param {{store:ReturnType<import('./world/store.js').createStore>, renderer:Object}} deps
 */
export function createApp({ store, renderer }) {
  const events = createEmitter(), simEvents = createEmitter(), histories = new Map();
  let id = null, world = null, sim = null, mode = 'play', userPaused = false, saveTimer = 0;

  const historyOf = (wid) => { if (!histories.has(wid)) histories.set(wid, createHistory()); return histories.get(wid); };
  const applyPause = () => { if (sim) sim.paused = userPaused || mode === 'build'; };

  function startSim() {
    sim = createSim(world);
    SIM_EVENTS.forEach((n) => sim.on(n, (p) => simEvents.emit(n, p)));
    applyPause();
  }

  const app = {
    store, renderer, events,
    get id() { return id; },
    get world() { return world; },
    get sim() { return sim; },
    get mode() { return mode; },
    get paused() { return userPaused; },
    /** Undo history of the open world (edits only; the cat's life is never rolled back). */
    get history() { return historyOf(id); },

    /** Listen to a sim event on whichever world is open. @returns {()=>void} off */
    onSim: (name, fn) => simEvents.on(name, fn),

    /**
     * Open a world by id (saving the one that is open). Returns false and leaves the open world when it can't be read.
     * @param {string} nextId
     */
    open(nextId) {
      const file = store.read(nextId);
      if (!file) { app.toast("That world couldn't be read."); return false; }
      let next;
      try { next = fromJSON(file); } catch (err) { app.toast(err.message || "That world couldn't be read."); return false; }
      if (world) app.save();
      id = nextId; world = next; store.active = id;
      startSim();
      renderer.invalidate();
      events.emit('world', world);
      return true;
    },

    /** Save the open world now (with the cat's life). */
    save() {
      clearTimeout(saveTimer); saveTimer = 0;
      if (!world || !sim) return;
      world.meta.life = sim.life();
      store.save(id, toJSON(world));
      events.emit('saved');
    },
    /** Save soon (after edits settle). */
    scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(() => app.save(), SAVE_DELAY); },

    /**
     * Make an edit: a history snapshot first, then fn(world), then the sim and renderer catch up and a save is scheduled.
     * @template T @param {(world:Object)=>T} fn @returns {T}
     */
    edit(fn) {
      sim.life();                      /* the leaving cat's needs are current if fn switches cats */
      historyOf(id).push(world);
      const out = fn(world);
      app.changed();
      return out;
    },
    /** Tell everyone the world changed (after an edit made without edit(), e.g. a builder drag that pushed once). */
    changed() {
      sim.worldChanged();
      renderer.invalidate();
      app.scheduleSave();
      events.emit('changed', world);
    },
    undo() { if (historyOf(id).undo(world)) { app.changed(); return true; } return false; },
    redo() { if (historyOf(id).redo(world)) { app.changed(); return true; } return false; },

    /** Switch between play and build. Build pauses the sim; play resumes it unless the player paused it. */
    setMode(next) {
      if (next === mode || (next !== 'play' && next !== 'build')) return;
      mode = next;
      if (mode === 'play') sim.worldChanged();
      applyPause();
      app.scheduleSave();
      events.emit('mode', mode);
    },
    /** The player's pause (key P, the menu). */
    setPaused(on) { userPaused = !!on; applyPause(); events.emit('paused', userPaused); },

    /** Grow a new world from a starter preset (0 Garden, 1 Bog, 2 Shore), add it after the open one and open it. */
    growNew(index) {
      const fresh = growPreset(index);
      const nid = store.add(toJSON(fresh), { after: id });
      app.open(nid);
      return nid;
    },
    /** Fill the food bowl; emits 'bowl' with the result for the guide. @returns {'filled'|'full'|'no-bowl'} */
    fillBowl() {
      const r = sim.fillBowl();
      events.emit('bowl', r);          /* the sim says the line for each result */
      if (r === 'filled') app.scheduleSave();
      return r;
    },
    /** After the store renamed the open world, keep the name in memory too. */
    renamed(wid, name) { if (wid === id) { world.meta.name = name; events.emit('changed', world); } },

    /** Show a one-line message. */
    toast(text) { events.emit('toast', text); },
  };

  /** Called every LIFE_EVERY ms by the page: keeps the cat's life saved while playing. */
  app.lifeTick = () => { if (mode === 'play') app.save(); };
  app.LIFE_EVERY = LIFE_EVERY;
  return app;
}
