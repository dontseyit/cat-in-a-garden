// The postcard (product.md 9): one 1080×1350 face on paper with a ruled ink frame, the world live from the sim,
// a specimen block about the cat beside a garden QR code to the homepage (drawn at 1×, never scaled), and the
// pixel signature.
// Draws into a canvas it returns; waits for the fonts so the type is right.

import { drawFocus } from '../render/closeup.js';
import { activePalette, fileStem } from '../world/format.js';
import { qrBytes } from './qr.js';
import { qrPixels, closestLook, worldCat } from './qrlook.js';
import { drawPixelText } from './pixelfont.js';
import { ICONS } from '../content/icons.js';
import { makeCanvas } from '../render/bake.js';

export const SITE = 'https://dontseyit.github.io/cat-in-a-garden/';
export const POSTCARD_W = 1080, POSTCARD_H = 1350;

const PAPER = '#EFEBE2', INK = '#1C1B19', INK_2 = '#4A4741', MUTED = '#6B675F', EMPTY = '#C9C3B6', RULE = '#ACA8A2';
const INSET = 40, P = 44, VIEW = 20, VIEW_H = 15;  /* frame inset; px per tile; tiles across and down the window */
const WIN_X = (POSTCARD_W - VIEW * P) / 2, WIN_Y = 104, WIN_R = WIN_X + VIEW * P, WIN_B = WIN_Y + VIEW_H * P;
const LOW_Y = WIN_B + 8 + 40;                      /* top of the specimen block and the QR code */
const BASE_Y = POSTCARD_H - INSET - 32;            /* the bottom line: signature left, QR caption right */
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const UI = '"Urbanist", system-ui, sans-serif', MONO = '"DM Mono", ui-monospace, Menlo, monospace';

/** Fonts the postcard draws with, loaded (or given up on) before drawing. */
async function fontsReady() {
  if (!globalThis.document?.fonts) return;
  await Promise.all([`500 64px ${UI}`, `400 28px ${UI}`, `400 18px ${MONO}`, `500 20px ${MONO}`]
    .map((f) => document.fonts.load(f).catch(() => null)));
  await document.fonts.ready;
}

/** Spaced capitals, as the mono labels are set (canvas letterSpacing where the browser has it). Returns the width. */
function mono(ctx, text, x, y, { size = 18, weight = 400, color = MUTED, align = 'left', draw = true } = {}) {
  ctx.font = `${weight} ${size}px ${MONO}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(size * 0.12).toFixed(1)}px`;
  const w = ctx.measureText(text.toUpperCase()).width;
  if (draw) ctx.fillText(text.toUpperCase(), x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  return w;
}

/** Urbanist at the largest size from `size` down to `min` that fits `maxW` (long cat and world names). */
function fitText(ctx, text, x, y, maxW, size, min, weight, color) {
  ctx.font = `${weight} ${size}px ${UI}`;
  while (size > min && ctx.measureText(text).width > maxW) ctx.font = `${weight} ${--size}px ${UI}`;
  ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y, maxW);
}

function frame(ctx) {
  const x0 = INSET + 0.5, y0 = INSET + 0.5, x1 = POSTCARD_W - INSET - 0.5, y1 = POSTCARD_H - INSET - 0.5;
  ctx.strokeStyle = INK; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  ctx.beginPath();                               /* ruler ticks on the top edge, one a tile, every fifth longer */
  for (let i = 0; i <= VIEW; i++) {
    const x = Math.round(WIN_X + i * P) + 0.5, l = i % 5 ? 8 : 16;
    ctx.moveTo(x, y0); ctx.lineTo(x, y0 + l);
  }
  ctx.stroke();
}

/** The world window: the whole world width when it fits, else a crop centred on the cat, kept inside the map. */
function world(ctx, w, sim) {
  const state = sim?.state || null;
  const [cx, cy] = state?.cat ? [state.cat.x, state.cat.y] : [w.width / 2, w.height / 2];
  const clampC = (v, n, view) => (n <= view ? n / 2 : Math.max(view / 2, Math.min(n - view / 2, v)));
  const box = { x: WIN_X, y: WIN_Y, w: VIEW * P, h: VIEW_H * P };
  drawFocus(ctx, box, P, clampC(cx, w.width, VIEW), clampC(cy, w.height, VIEW_H), w, state,
    { light: state?.light ?? null, t: state?.t, background: activePalette(w).hex[w.background] || PAPER });
  ctx.strokeStyle = INK; ctx.lineWidth = 1;
  ctx.strokeRect(box.x - 8.5, box.y - 8.5, box.w + 17, box.h + 17);
}

function hearts(ctx, x, y, level, size = 2) {
  const rows = ICONS.heart.rows;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i <= level ? INK : EMPTY;
    rows.forEach((r, ry) => [...r].forEach((ch, rx) => { if (ch !== '.') ctx.fillRect(x + i * 9 * size + rx * size, y + ry * size, size, size); }));
  }
  return 4 * 9 * size;
}

/** Left of the QR code: the name block at its top, a ruled table of readings down to its bottom. */
function specimen(ctx, w, sim, date, right, bottom) {
  const cat = sim?.cat, x = WIN_X, maxW = right - x;
  fitText(ctx, w.meta.catName, x, LOW_Y + 46, maxW, 64, 32, 500, INK);
  fitText(ctx, `lives in ${w.meta.name}`, x, LOW_Y + 90, maxW, 28, 18, 400, INK_2);
  const p2 = (n) => String(n).padStart(2, '0');
  const rows = [
    ['Personality', (cat?.words || []).join(', ')],
    ['Bond', cat?.bond?.label || ''],
    ['Mood', cat?.mood?.label || ''],
    ['Date', `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`],
    ['Time', `${p2(date.getHours())}:${p2(date.getMinutes())}`],
  ];
  const RH = 40, top = bottom - rows.length * RH;
  const vx = x + Math.ceil(Math.max(...rows.map(([l]) => mono(ctx, l, 0, 0, { draw: false })))) + 24;
  ctx.fillStyle = RULE;
  for (let i = 0; i <= rows.length; i++) ctx.fillRect(x, top + i * RH - (i === rows.length ? 1 : 0), maxW, 1);
  rows.forEach(([label, value], i) => {
    const y = top + i * RH + 27;
    mono(ctx, label, x, y);
    let at = vx;
    if (label === 'Bond') at += hearts(ctx, vx, y - 13, cat?.bond?.level ?? 0) + 10;
    let size = 20;                               /* a long value steps down rather than run into the QR code */
    while (size > 14 && at + mono(ctx, value, 0, 0, { size, weight: 500, draw: false }) > right) size--;
    mono(ctx, value, at, y, { size, weight: 500, color: INK });
  });
}

/** The garden QR code at 1× (one picture px a sprite px, 8 px a module): scanners read it down to a small print. */
function qr(ctx, w) {
  const look = closestLook(w), { w: size, data } = qrPixels(qrBytes(SITE), look, { cat: worldCat(w) });
  const x = WIN_R - size, y = LOW_Y;
  ctx.putImageData(new ImageData(data, size, size), x, y);
  mono(ctx, 'Scan the garden to play', WIN_R, BASE_Y, { align: 'right', color: INK, weight: 500 });
  return { x, bottom: y + size };
}

/**
 * Render the postcard of this moment.
 * @param {Object} w the open world @param {Object} sim its sim (state and cat views)
 * @param {{date?:Date}} [opts]
 * @returns {Promise<HTMLCanvasElement>}
 */
export async function renderPostcard(w, sim, { date = new Date() } = {}) {
  await fontsReady();
  const c = makeCanvas(POSTCARD_W, POSTCARD_H), ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, POSTCARD_W, POSTCARD_H);
  frame(ctx);
  world(ctx, w, sim);
  const code = qr(ctx, w);
  specimen(ctx, w, sim, date, code.x - 40, code.bottom);
  drawPixelText(ctx, 'POSTCARDS FROM KEDI', WIN_X, BASE_Y - 21, 3, INK);
  return c;
}

/** "kedis-garden-postcard.png" */
export const postcardName = (w) => `${fileStem(w)}-postcard.png`;
