// The browser repository of worlds and preferences, on localStorage keys "garden-cat:*" (unchanged since 1.x, so
// existing players keep their worlds). Index, read/write, add/copy/rename/remove, starters, migrations,
// export everything and import. Works in memory when storage is unavailable. No DOM besides the storage object.

import STARTERS from '../content/starters.js';
import { fromJSON, toJSON, everythingText, fileKind, worldsIn, APP_NAME, MAX_FILE } from './format.js';

export const PREFIX = 'garden-cat:';
export const KEYS = {
  worlds: PREFIX + 'worlds', sets: PREFIX + 'sets', prefs: PREFIX + 'prefs',
  draft: PREFIX + 'draft', palettes: PREFIX + 'palettes', recipe: PREFIX + 'recipe', broken: PREFIX + 'draft-unreadable',
};
export const MAX_WORLDS = 60;
export { MAX_FILE };
export const NO_ROOM = "This browser is out of room for your worlds. Delete one you don't need, or use Export everything to keep a copy.";
export const TOO_MANY = `${APP_NAME} keeps up to ${MAX_WORLDS} worlds. Delete one first.`;
const worldKey = (id) => `${PREFIX}world:${id}`;
const andList = (list) => (list.length < 3 ? list.join(' and ') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** Is `size` (bytes) too big to import? Returns the message to show, or null. */
export const tooBig = (name, size) => (size > MAX_FILE ? `${name} is over 8 MB, which is too big to open here.` : null);

/**
 * Open the repository.
 * @param {{storage?:Storage|null, onFull?:()=>void, now?:()=>number, random?:()=>number}} [opts]
 *   storage: defaults to globalThis.localStorage; onFull: called when a write fails (out of room), at most once a minute
 */
export function createStore({ storage = globalThis.localStorage, onFull = () => {}, now = () => Date.now(), random = Math.random } = {}) {
  let ok = false;
  try { storage.setItem(PREFIX + 'test', '1'); storage.removeItem(PREFIX + 'test'); ok = true; } catch (_) { /* no storage: memory only */ }
  let fullWarned = -Infinity;
  const raw = (k) => { if (!ok) return null; try { return storage.getItem(k); } catch (_) { return null; } };
  const get = (k) => { const v = raw(k); if (v == null) return null; try { return JSON.parse(v); } catch (_) { return null; } };
  const set = (k, v) => {
    if (!ok) return false;
    try { storage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (_) {
      if (now() - fullWarned > 60000) { fullWarned = now(); onFull(); }
      return false;
    }
  };
  const remove = (k) => { try { if (ok) storage.removeItem(k); } catch (_) { /* nothing to do */ } };

  const cache = new Map();                 /* id → saved text: worlds still work for the visit without storage */
  let index = { active: null, list: [] };
  const known = new Set();                 /* every id this tab has listed, made or removed (see saveIndex) */
  let prefs = { intro: false, grid: true, ...(get(KEYS.prefs) || {}) };

  const entry = (id) => index.list.find((w) => w.id === id) || null;
  const newId = () => 'w' + now().toString(36) + random().toString(36).slice(2, 6);
  /**
   * Write the index. Another tab may have written it since: its worlds this tab has never seen (and whose file
   * still exists) are kept, so neither tab orphans the other's worlds; worlds this tab removed stay removed.
   * @returns {boolean} false when the write failed (true without storage: there is nothing to write)
   */
  function saveIndex() {
    if (!ok) return true;
    const stored = get(KEYS.worlds);
    (Array.isArray(stored?.list) ? stored.list : []).forEach((w) => {
      const id = w && String(w.id);
      if (!w?.id || known.has(id) || raw(worldKey(id)) == null) return;
      known.add(id);
      index.list.push({ id, name: String(w.name || 'Untitled world').slice(0, 60), at: Number(w.at) || 0 });
    });
    return set(KEYS.worlds, { v: 1, active: index.active, list: index.list });
  }
  /** The index write after adding `ids` failed: take them out again (files too) and report no room. */
  function commit(ids) {
    if (saveIndex()) return;
    index.list = index.list.filter((w) => !ids.includes(w.id));
    ids.forEach(drop);
    throw new Error(NO_ROOM);
  }
  function uniqueName(base, except) {
    base = String(base || '').trim().slice(0, 60) || 'Untitled world';
    const taken = (n) => index.list.some((w) => w.id !== except && w.name.toLowerCase() === n.toLowerCase());
    if (!taken(base)) return base;
    const stem = base.replace(/\s+\d+$/, '').slice(0, 56) || 'World';
    for (let i = 2; ; i++) if (!taken(`${stem} ${i}`)) return `${stem} ${i}`;
  }
  function readText(id) {
    let text = cache.get(id);
    if (text == null) { text = raw(worldKey(id)); if (text == null) return null; cache.set(id, text); }
    return text;
  }
  function writeText(id, text) {
    cache.set(id, text);
    return ok ? set(worldKey(id), text) : true;
  }
  function drop(id) { cache.delete(id); remove(worldKey(id)); }
  /* add a world file (validated through fromJSON) after `after`; throws on a bad file, too many worlds, no room */
  function add(d, { name, after, at } = {}) {
    if (index.list.length >= MAX_WORLDS) throw new Error(TOO_MANY);
    const file = toJSON(fromJSON(d));
    file.meta.name = uniqueName(name || file.meta.name);
    const id = newId();
    known.add(id);
    if (!writeText(id, JSON.stringify(file))) { drop(id); throw new Error(NO_ROOM); }
    const i = after ? index.list.findIndex((w) => w.id === after) : -1;
    index.list.splice(i >= 0 ? i + 1 : index.list.length, 0, { id, name: file.meta.name, at: at ?? now() });
    return id;
  }
  function seedStarters() { return STARTERS.map((st) => add(st, { at: 0 })); }

  /* Version 1.2 and earlier kept one garden (draft) with its palettes and recipe beside it: it becomes a world. */
  function migrateDraft() {
    const rawDraft = raw(KEYS.draft), draft = get(KEYS.draft), ids = [];
    let note = null, keep = false;
    if (rawDraft != null) {
      try {
        if (!draft || typeof draft !== 'object') throw new Error('unreadable');
        if (!prefs.kedi && draft.meta && typeof draft.meta === 'object') {   /* the default cat was called Mochi */
          if (draft.meta.catName === 'Mochi') draft.meta.catName = 'Kedi';
          if (draft.meta.name === "Mochi's garden") draft.meta.name = "Kedi's garden";
        }
        const oldPals = get(KEYS.palettes), oldRecipe = get(KEYS.recipe);
        if (oldPals && Array.isArray(oldPals.list) && Array.isArray(draft.palette)) {
          draft.palettes = oldPals.list.filter((p) => p && p.hex && typeof p.hex === 'object')
            .map((p) => ({ name: p.name, colors: draft.palette.map((c) => ({ key: c.key, name: c.name, hex: p.hex[c.key] || c.hex })) }));
          const act = oldPals.list.find((p) => p && p.id === oldPals.active);
          if (act) draft.activePalette = act.name;
        }
        draft.recipe = oldRecipe && typeof oldRecipe === 'object' ? oldRecipe : STARTERS[0].recipe;
        ids.push(add(draft)); note = 'migrated';
      } catch (_) { note = 'lost'; keep = !set(KEYS.broken, rawDraft); }
    }
    STARTERS.forEach((st, i) => { if (i || !ids.length) ids.push(add(st, { at: 0 })); });
    /* the old keys go only once the draft is a world or set aside; never before the new index is written */
    if (!keep && saveIndex()) [KEYS.draft, KEYS.palettes, KEYS.recipe].forEach(remove);
    return { ids, note };
  }

  return {
    /** false when the browser won't store anything (worlds then last for the visit). */
    get ok() { return ok; },
    get active() { return index.active; },
    set active(id) { if (entry(id)) { index.active = id; saveIndex(); } },
    /** [{id, name, at}], at = last edit in ms (0 for an untouched starter). A copy. */
    list: () => index.list.map((w) => ({ ...w })),
    entry: (id) => { const e = entry(id); return e ? { ...e } : null; },
    uniqueName,

    /**
     * Load the index; on a first visit migrate a ≤ 1.2 garden and add the starter worlds. The active world is one
     * that opens; when none does, the starters are added beside the others (nothing is deleted).
     * @returns {{active:string, note:null|'migrated'|'lost'|'fresh'|'unreadable', message:string|null}}
     */
    boot() {
      const idx = get(KEYS.worlds);
      let note = null, message = null;
      if (idx && Array.isArray(idx.list)) {
        const ids = new Set();
        index = { active: null, list: idx.list.filter((w) => w && w.id && !ids.has(String(w.id)) && ids.add(String(w.id)))
          .map((w) => ({ id: String(w.id), name: String(w.name || 'Untitled world').slice(0, 60), at: Number(w.at) || 0 })) };
        index.list.forEach((w) => known.add(w.id));
        const opens = (id) => { try { fromJSON(JSON.parse(readText(id))); return true; } catch (_) { return false; } };
        index.active = [String(idx.active), ...index.list.map((w) => w.id)].find((id) => entry(id) && opens(id)) || null;
      }
      if (!index.active) {
        const had = index.list.length;
        const r = migrateDraft();
        note = r.note || (had ? 'unreadable' : 'fresh');
        index.active = r.ids[0];
        if (note === 'unreadable') message = "Your worlds couldn't be opened, so the starter worlds were added beside them.";
        if (note === 'lost') message = "Your saved garden couldn't be read, so the starter worlds opened. Your old copy is set aside in this browser.";
        if (note === 'migrated') message = `Your garden is now a world of its own. ${andList(STARTERS.slice(1).map((st) => st.meta.name))} have joined it in Your worlds.`;
      }
      if (!prefs.kedi) { prefs.kedi = true; set(KEYS.prefs, prefs); }
      saveIndex();
      return { active: index.active, note, message };
    },

    /** A world's file object, or null when it can't be read. */
    read(id) { const t = readText(id); if (t == null) return null; try { return JSON.parse(t); } catch (_) { return null; } },
    /**
     * Save a world file under its id; updates its name and edit time in the index. Skips an unchanged world.
     * @returns {boolean} false when the browser had no room
     */
    save(id, file) {
      const e = entry(id); if (!e) return false;
      const text = JSON.stringify(file), name = file.meta?.name || 'Untitled world';
      if (text === cache.get(id) && e.name === name) return true;
      const done = writeText(id, text);
      e.name = name; e.at = now();
      saveIndex();
      return done;
    },
    /** Add a world file (validated) after `after`. Throws a plain Error on a bad file, too many worlds or no room. */
    add(file, opts = {}) { const id = add(file, opts); commit([id]); return id; },
    /** A copy of a world under a new unique name, right after it. @returns {string} new id */
    copy(id) {
      const d = this.read(id), src = entry(id);
      if (!d || !src) throw new Error("That world couldn't be read.");
      if (index.list.length >= MAX_WORLDS) throw new Error(TOO_MANY);
      const nid = newId(), name = uniqueName(src.name);
      known.add(nid);
      d.meta = { ...(d.meta || {}), name };
      if (!writeText(nid, JSON.stringify(d))) { drop(nid); throw new Error(NO_ROOM); }
      index.list.splice(index.list.indexOf(src) + 1, 0, { id: nid, name, at: now() });
      commit([nid]);
      return nid;
    },
    /** Rename a world (unique, case-insensitive; empty → "Untitled world"). @returns {string} the name given */
    rename(id, name) {
      const e = entry(id); if (!e) return '';
      const fixed = uniqueName(name, id), d = this.read(id);
      if (d) { d.meta = { ...(d.meta || {}), name: fixed }; writeText(id, JSON.stringify(d)); }
      e.name = fixed; saveIndex();
      return fixed;
    },
    /** Delete a world (at least one stays). If it was the active one, the next (or previous) becomes active. */
    remove(id) {
      const e = entry(id); if (!e || index.list.length < 2) return false;
      const at = index.list.indexOf(e), next = index.list[at + 1] || index.list[at - 1];
      index.list.splice(at, 1); drop(id);
      if (index.active === id) index.active = next.id;
      saveIndex();
      return true;
    },
    /** Fresh copies of the starter worlds, after the open one. @returns {string[]} ids */
    addStarters() {
      if (index.list.length + STARTERS.length > MAX_WORLDS) throw new Error(TOO_MANY);
      let after = index.active;
      const ids = [];
      try { STARTERS.forEach((st) => ids.push(after = add(st, { at: 0, after }))); } catch (err) { index.list = index.list.filter((w) => !ids.includes(w.id)); ids.forEach(drop); throw err; }
      commit(ids);
      return ids;
    },
    /** Clear every garden-cat key (worlds, old sets, prefs), then start again with the starters. @returns {string} active id */
    forget() {
      try {
        const keys = []; for (let i = 0; ok && i < storage.length; i++) keys.push(storage.key(i));
        keys.filter((k) => k && k.startsWith(PREFIX)).forEach(remove);
      } catch (_) { /* nothing to do */ }
      cache.clear();
      prefs = { intro: false, grid: true, kedi: true }; set(KEYS.prefs, prefs);
      index = { active: null, list: [] };
      index.active = seedStarters()[0];
      saveIndex();
      return index.active;
    },

    /** The text of a ≤ 1.2 garden that couldn't be read at boot (set aside, never deleted), or null. Offer it as a download. */
    recoverUnreadable: () => raw(KEYS.broken) ?? raw(KEYS.draft),

    /** Every world in one file (text, the v2 "everything" format). Save the open world first. */
    exportAll() {
      const files = index.list.map((w) => this.read(w.id)).filter(Boolean);
      return everythingText(files, Math.max(0, index.list.findIndex((w) => w.id === index.active)));
    },
    /**
     * Import a garden file (one world or everything): its worlds are added after the open one, never replacing.
     * Set and palette files are not supported any more.
     * @param {string|Object} data file text or parsed object
     * @returns {{added:string[], message:string}} message for a toast; throws a plain Error when nothing could be added
     */
    importFile(data, fname = 'The file') {
      if (typeof data === 'string') {
        const big = tooBig(fname, data.length); if (big) throw new Error(big);
        try { data = JSON.parse(data); } catch (_) { throw new Error(`${fname} isn't a JSON file.`); }
      }
      if (fileKind(data) !== 'garden') throw new Error(`${fname} isn't a world file from ${APP_NAME}.`);
      const list = worldsIn(data);
      if (!list.length) throw new Error(`${fname} has no worlds in it.`);
      if (index.list.length + list.length > MAX_WORLDS) throw new Error(`That would make more than ${MAX_WORLDS} worlds. Delete some first.`);
      const stem = String(fname).replace(/(\.catinagarden|\.kedi|\.gardencat)?\.json$/i, '').replace(/[-_]+/g, ' ').trim().slice(0, 60) || 'Imported world';
      const added = [], problems = [];
      list.forEach((w) => {
        try { added.push(add(w, { name: w?.meta?.name || stem, after: added[added.length - 1] || index.active })); }
        catch (err) { problems.push(err?.message || "A world couldn't be read."); }
      });
      if (!added.length) throw new Error(problems[0] || `Couldn't open ${fname}.`);
      commit(added);
      const names = added.map((id) => entry(id).name);
      const message = `Added ${names.length === 1 ? names[0] : `${names.length} worlds`} from ${fname}.`
        + (problems.length ? ` ${plural(problems.length, 'world', 'worlds')} couldn't be read.` : '');
      return { added, message };
    },

    /** Preferences: {grid, tour, tips, …}. A copy; change with savePrefs. */
    prefs: () => ({ ...prefs }),
    savePrefs(next) { prefs = { ...prefs, ...next }; return set(KEYS.prefs, prefs); },
  };
}
