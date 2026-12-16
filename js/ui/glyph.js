// Pixel glyphs for the interface: the 12×12 ink glyphs from content/icons.js, plus 8×8 marks (menu, close, heart,
// gifts), as crisp inline SVG and as CSS cursors made at runtime. One icon style everywhere.

import { GLYPHS, ICONS, GIFT_ICONS, INK, inkGlyph } from '../content/icons.js';

const ink = (rows) => ({ rows, colors: { k: INK } });

/** Every glyph the interface uses, by name. */
export const UI_GLYPHS = {
  ...GLYPHS,
  heart: inkGlyph(ICONS.heart),
  menu: ink(['........', 'kkkkkkkk', '........', '........', 'kkkkkkkk', '........', '........', 'kkkkkkkk']),
  close: ink(['........', '.k....k.', '..k..k..', '...kk...', '...kk...', '..k..k..', '.k....k.', '........']),
  caret: ink(['........', '........', '........', '.kkkkk..', '..kkk...', '...k....', '........', '........']),
  dots: ink(['........', '........', '........', '.k..k..k', '.k..k..k', '........', '........', '........']),
  target: ink(['...k....', '...k....', '........', 'kk.k.kk.', '........', '...k....', '...k....', '........']),
  ...Object.fromEntries(Object.entries(GIFT_ICONS).map(([k, v]) => [`gift-${k}`, inkGlyph(v)])),
};

const NS = 'http://www.w3.org/2000/svg';

/** An inline SVG of a glyph, filled with currentColor, sized by CSS ([data-grid] says 8 or 12 cells). */
export function glyphSvg(name) {
  const g = UI_GLYPHS[name], n = g ? g.rows.length : 8;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${n} ${n}`);
  svg.dataset.grid = n;
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  if (!g) return svg;
  const path = document.createElementNS(NS, 'path');
  let d = '';
  g.rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') d += `M${x} ${y}h1v1h-1z`; }));
  path.setAttribute('d', d);
  path.setAttribute('fill', 'currentColor');
  svg.append(path);
  return svg;
}

/** Fill every [data-glyph] element under root with its SVG (once). */
export function paintGlyphs(root = document) {
  root.querySelectorAll('[data-glyph]').forEach((el) => {
    if (el.firstChild) return;
    el.append(glyphSvg(el.dataset.glyph));
  });
}

const cursorCache = new Map();
/**
 * A CSS cursor value of a glyph: ink pixels with a paper outline so it reads on any ground, about 24 px (8×8 at 3×,
 * 12×12 at 2×).
 * @param {string} name glyph name, or an icon object with rows and colors (drawn in its own colours)
 * @param {number} hx @param {number} hy hot spot in glyph pixels
 */
export function glyphCursor(name, hx = 4, hy = 4, fallback = 'pointer') {
  const key = `${typeof name === 'string' ? name : name.rows.join('')}|${hx}|${hy}`;
  if (cursorCache.has(key)) return cursorCache.get(key);
  const g = typeof name === 'string' ? UI_GLYPHS[name] : name, n = g.rows.length, S = n > 8 ? 2 : 3, pad = 1;
  const c = document.createElement('canvas');
  c.width = c.height = (n + pad * 2) * S;
  const x = c.getContext('2d');
  const on = (cx, cy) => g.rows[cy]?.[cx] && g.rows[cy][cx] !== '.';
  x.fillStyle = '#F7F5F0';
  for (let cy = -1; cy <= n; cy++) for (let cx = -1; cx <= n; cx++) {
    if (on(cx, cy)) continue;
    let near = false;
    for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (on(cx + dx, cy + dy)) { near = true; break; }
    if (near) x.fillRect((cx + pad) * S, (cy + pad) * S, S, S);
  }
  g.rows.forEach((row, cy) => [...row].forEach((ch, cx) => {
    if (ch === '.') return;
    x.fillStyle = g.colors[ch] || INK;
    x.fillRect((cx + pad) * S, (cy + pad) * S, S, S);
  }));
  const v = `url(${c.toDataURL()}) ${(hx + pad) * S} ${(hy + pad) * S}, ${fallback}`;
  cursorCache.set(key, v);
  return v;
}
