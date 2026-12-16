// Colour slots and palettes of one world: every palette fills the same slots, so switching recolours everything.
// Pure: mutates the world in place, no DOM. Slot keys w m e h (the cat's coat) and the background are reserved.

import { CAT_KEYS } from '../content/catlib.js';
import { activePalette, newPaletteId, toHex6, MAX_SLOTS, MAX_PALETTES } from './format.js';
import { uniqueIn } from './edit.js';

export { activePalette, toHex6 };
/** Alphabet for new slot keys; the first one no palette uses is taken. */
export const KEY_ALPHABET = 'abcefhijmqstuvxzACDEFHIJKMNOPQRSTUVWXYZ0123456789';
export const MISSING = '#ff00ff';

/** key → "#rrggbb" of the active palette. */
export const activeHex = (world) => activePalette(world).hex;
/** "#rrggbb" → [r, g, b]. */
export const hexToRgb = (h) => { const v = parseInt(toHex6(h || '#000000').slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
/** Sprites that use a slot key. */
export const spritesUsing = (world, key) => world.sprites.filter((s) => s.px.includes(key));
const palNameTaken = (world, except) => (n) => world.palettes.some((p) => p !== except && p.name === n);

/** A one-character key no slot or palette uses yet, or null when the alphabet is used up. */
export function freeKey(world) {
  const taken = new Set(world.slots.map((s) => s.key));
  world.palettes.forEach((p) => Object.keys(p.hex).forEach((k) => taken.add(k)));
  return KEY_ALPHABET.split('').find((c) => !taken.has(c)) || null;
}

/**
 * Add a slot named "Color N" to every palette, starting from the colour of slot `from` (or white).
 * @returns {string|null} the new key, null when MAX_SLOTS is reached or no key is free
 */
export function addSlot(world, from = null) {
  const key = world.slots.length < MAX_SLOTS ? freeKey(world) : null; if (!key) return null;
  let n = world.slots.length + 1; while (world.slots.some((s) => s.name === `Color ${n}`)) n++;
  world.slots.push({ key, name: `Color ${n}` });
  const act = activePalette(world), start = (from && act.hex[from]) || '#ffffff';
  world.palettes.forEach((p) => { p.hex[key] = p === act ? start : (from && p.hex[from]) || start; });
  return key;
}

/**
 * Why a slot can't be removed, or null when it can: the background, the cat's slots, used by a sprite, the last slot.
 * @returns {'background'|'cat'|'used'|'last'|null}
 */
export function slotLock(world, key) {
  if (key === world.background) return 'background';
  if (CAT_KEYS.includes(key)) return 'cat';
  if (spritesUsing(world, key).length) return 'used';
  if (world.slots.length < 2) return 'last';
  return null;
}
/** Remove a slot from every palette (refused when slotLock says why). */
export function removeSlot(world, key) {
  if (slotLock(world, key) || !world.slots.some((s) => s.key === key)) return false;
  world.slots = world.slots.filter((s) => s.key !== key);
  world.palettes.forEach((p) => { delete p.hex[key]; });
  return true;
}
export function renameSlot(world, key, name) {
  const s = world.slots.find((x) => x.key === key);
  if (s) s.name = String(name || '').trim().slice(0, 24) || key;
}
/** Change a slot's colour in the active palette only. */
export function setSlotColor(world, key, hex) {
  if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(hex)) activeHex(world)[key] = toHex6(hex).toLowerCase();
}

/** Switch palette; slots it lacks are filled with magenta so they show up. */
export function usePalette(world, id) {
  const p = world.palettes.find((x) => x.id === id);
  if (!p || id === world.activePalette) return false;
  world.activePalette = id;
  world.slots.forEach(({ key }) => { if (!(key in p.hex)) p.hex[key] = MISSING; });
  return true;
}
/** A copy of the active palette, placed after it and made active. @returns {Object|null} null at MAX_PALETTES */
export function duplicatePalette(world, rnd = Math.random) {
  if (world.palettes.length >= MAX_PALETTES) return null;
  const a = activePalette(world);
  const p = { id: newPaletteId(world), name: uniqueIn(palNameTaken(world), a.name, 24, rnd), hex: { ...a.hex } };
  world.palettes.splice(world.palettes.indexOf(a) + 1, 0, p);
  world.activePalette = p.id;
  return p;
}
/** Rename: at most 24 characters, unique. @returns {string} the name given */
export function renamePalette(world, id, name, rnd = Math.random) {
  const p = world.palettes.find((x) => x.id === id); if (!p) return '';
  p.name = uniqueIn(palNameTaken(world, p), String(name || '').trim() || 'Palette', 24, rnd);
  return p.name;
}
/** Delete a palette; at least one stays. Deleting the active one activates its neighbour. */
export function deletePalette(world, id) {
  const at = world.palettes.findIndex((p) => p.id === id);
  if (at < 0 || world.palettes.length < 2) return false;
  world.palettes.splice(at, 1);
  if (world.activePalette === id) usePalette(world, world.palettes[Math.max(0, at - 1)].id);
  return true;
}
