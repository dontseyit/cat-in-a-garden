// Undo and redo for edits, as snapshots of everything an edit can change (up to UNDO_MAX each way).
// The cat's life is never part of a snapshot: undo keeps every cat's current life (bond, needs, gifts, favourite
// spots) and the world's bowl, even when it undoes a cat switch.

import { rebuildIndex, normLife } from './format.js';
import { CATS } from '../content/catlib.js';

export const UNDO_MAX = 100;
const FIELDS = ['width', 'height', 'background', 'slots', 'palettes', 'activePalette', 'sprites', 'cat', 'zones', 'zoneMap', 'map', 'actors', 'recipe'];

/** The world's editable state as a string, without any cat's life. */
function snapshot(world) {
  const { life, cats, ...meta } = world.meta;
  const otherCats = Object.fromEntries(Object.entries(cats || {}).map(([id, { life: _, ...rest }]) => [id, rest]));
  const o = { meta: { ...meta, cats: otherCats } };
  FIELDS.forEach((k) => { o[k] = world[k]; });
  return JSON.stringify(o);
}

function restore(world, raw) {
  const s = JSON.parse(raw), cur = world.meta;
  /* every cat's life as it is now, by cat id */
  const lives = { [cur.catId]: cur.life };
  const names = { [cur.catId]: cur.catName };
  Object.entries(cur.cats || {}).forEach(([id, c]) => { lives[id] = c.life; names[id] = c.name; });
  const lifeOf = (id) => lives[id] || normLife({ traits: CATS[id]?.traits, bond: 12 });
  const meta = s.meta;
  meta.life = lifeOf(meta.catId);
  meta.life.bowl = cur.life.bowl;                      /* the bowl belongs to the world, and to now */
  meta.cats = meta.cats || {};
  Object.keys(meta.cats).forEach((id) => { meta.cats[id].life = lifeOf(id); });
  Object.keys(lives).forEach((id) => {                 /* a cat that lived here since keeps its life for its return */
    if (id !== meta.catId && !meta.cats[id]) meta.cats[id] = { name: names[id], life: lives[id] };
  });
  world.meta = meta;
  FIELDS.forEach((k) => { world[k] = s[k]; });
  rebuildIndex(world);
}

/**
 * One world's undo history. Call push(world) before each edit.
 * @returns {{push(world):void, undo(world):boolean, redo(world):boolean, clear():void, readonly canUndo:boolean, readonly canRedo:boolean}}
 */
export function createHistory(max = UNDO_MAX) {
  let undoStack = [], redoStack = [];
  return {
    push(world) {
      undoStack.push(snapshot(world));
      if (undoStack.length > max) undoStack.shift();
      redoStack = [];
    },
    undo(world) {
      if (!undoStack.length) return false;
      redoStack.push(snapshot(world)); restore(world, undoStack.pop());
      return true;
    },
    redo(world) {
      if (!redoStack.length) return false;
      undoStack.push(snapshot(world)); restore(world, redoStack.pop());
      return true;
    },
    clear() { undoStack = []; redoStack = []; },
    get canUndo() { return undoStack.length > 0; },
    get canRedo() { return redoStack.length > 0; },
  };
}
