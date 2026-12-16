// Sprite and icon art baked into 8×8 canvases, cached per world palette. Canvases are made only when asked for,
// so importing this module is safe anywhere.

import { activePalette } from '../world/format.js';

const T = 8;

/** A canvas of the given size: a DOM canvas in a page, an OffscreenCanvas elsewhere. */
export function makeCanvas(w, h) {
  if (globalThis.document?.createElement) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  return new OffscreenCanvas(w, h);
}

/** 64 palette keys (or null) painted with a key → hex map into a new 8×8 canvas. */
export function bakePixels(px, hex) {
  const c = makeCanvas(T, T), x = c.getContext('2d');
  px.forEach((k, i) => { if (k && hex[k]) { x.fillStyle = hex[k]; x.fillRect(i % T, (i / T) | 0, 1, 1); } });
  return c;
}

const iconCache = new WeakMap();
/** An icon from content/icons.js ({rows, colors}) as an 8×8 canvas, made once. */
export function bakeIcon(icon) {
  let c = iconCache.get(icon);
  if (!c) {
    c = makeCanvas(T, T);
    const x = c.getContext('2d');
    icon.rows.forEach((r, y) => [...r].forEach((ch, i) => { if (icon.colors[ch]) { x.fillStyle = icon.colors[ch]; x.fillRect(i, y, 1, 1); } }));
    iconCache.set(icon, c);
  }
  return c;
}

/**
 * Baked sprites of one world in its active palette. The cache empties itself when the world or its active
 * palette changes; call clear() after editing pixels or colours.
 * @returns {{get(world:Object, id:string):(HTMLCanvasElement|OffscreenCanvas|null), clear():void}}
 */
export function createBaker() {
  let cache = new Map(), forWorld = null, forPalette = null;
  return {
    get(world, id) {
      if (world !== forWorld || world.activePalette !== forPalette) { cache = new Map(); forWorld = world; forPalette = world.activePalette; }
      let c = cache.get(id);
      if (c === undefined) {
        const s = world.byId.get(id);
        c = s ? bakePixels(s.px, activePalette(world).hex) : null;
        cache.set(id, c);
      }
      return c;
    },
    clear() { cache = new Map(); },
  };
}
