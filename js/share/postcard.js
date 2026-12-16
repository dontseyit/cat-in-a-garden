// The postcard (product.md 9): one 1080×1350 face on paper with a ruled ink frame, the world live from the sim,
// a specimen block about the cat, a garden QR code to the homepage and the pixel signature.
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

const PAPER = '#EFEBE2', INK = '#1C1B19', MUTED = '#6B675F', EMPTY = '#C9C3B6';
const INSET = 40, P = 40, VIEW = 20;            /* frame inset; px per tile; tiles across the window */
const WIN_X = (POSTCARD_W - VIEW * P) / 2, WIN_Y = 104;
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const UI = '"Urbanist", system-ui, sans-serif', MONO = '"DM Mono", ui-monospace, Menlo, monospace';

/** Fonts the postcard draws with, loaded (or given up on) before drawing. */
async function fontsReady() {
  if (!globalThis.document?.fonts) return;
  await Promise.all([`500 64px ${UI}`, `400 28px ${UI}`, `400 20px ${MONO}`, `500 20px ${MONO}`]
    .map((f) => document.fonts.load(f).catch(() => null)));
  await document.fonts.ready;
}

/** Spaced capitals, as the mono labels are set (canvas letterSpacing where the browser has it). */
function mono(ctx, text, x, y, { size = 20, weight = 400, color = MUTED, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px ${MONO}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(size * 0.12).toFixed(1)}px`;
  ctx.fillText(text.toUpperCase(), x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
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

/** The world window: the whole world when it fits, else a crop centred on the cat, kept inside the map. */
function world(ctx, w, sim) {
  const state = sim?.state || null;
  const [cx, cy] = state?.cat ? [state.cat.x, state.cat.y] : [w.width / 2, w.height / 2];
  const half = VIEW / 2, clampC = (v, n) => (n <= VIEW ? n / 2 : Math.max(half, Math.min(n - half, v)));
  const fx = clampC(cx, w.width), fy = clampC(cy, w.height);
  const box = { x: WIN_X, y: WIN_Y, w: VIEW * P, h: VIEW * P };
  drawFocus(ctx, box, P, fx, fy, w, state, { light: state?.light ?? null, t: state?.t, background: activePalette(w).hex[w.background] || PAPER });
  ctx.strokeStyle = INK; ctx.lineWidth = 1;
  ctx.strokeRect(box.x - 8.5, box.y - 8.5, box.w + 17, box.h + 17);
}

function hearts(ctx, x, y, level, size = 3) {
  const rows = ICONS.heart.rows;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i <= level ? INK : EMPTY;
    rows.forEach((r, ry) => [...r].forEach((ch, rx) => { if (ch !== '.') ctx.fillRect(x + i * 9 * size + rx * size, y + ry * size, size, size); }));
  }
  return 4 * 9 * size;
}

function specimen(ctx, w, sim, date) {
  const cat = sim?.cat, x = WIN_X, top = WIN_Y + VIEW * P + 8 + 76;
  ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.font = `500 64px ${UI}`;
  ctx.fillText(w.meta.catName, x, top);
  ctx.font = `400 28px ${UI}`; ctx.fillStyle = '#4A4741';
  ctx.fillText(`lives in ${w.meta.name}`, x, top + 42);
  const p2 = (n) => String(n).padStart(2, '0');
  const rows = [
    ['Personality', (cat?.words || []).join(', ')],
    ['Bond', null],
    ['Mood', cat?.mood?.label || ''],
    ['Date', `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`],
    ['Time', `${p2(date.getHours())}:${p2(date.getMinutes())}`],
  ];
  const vx = x + 190;
  rows.forEach(([label, value], i) => {
    const y = top + 96 + i * 34;
    mono(ctx, label, x, y);
    if (label === 'Bond') {
      const wd = hearts(ctx, vx, y - 18, cat?.bond?.level ?? 0);
      mono(ctx, cat?.bond?.label || '', vx + wd + 8, y, { color: INK, weight: 500 });
    } else mono(ctx, value, vx, y, { color: INK, weight: 500 });
  });
}

function qr(ctx, w) {
  const look = closestLook(w), { w: size, data } = qrPixels(qrBytes(SITE), look, { cat: worldCat(w) });
  const img = makeCanvas(size, size);
  img.getContext('2d').putImageData(new ImageData(data, size, size), 0, 0);
  const S = Math.round(size / 2);                /* half size: every module 4 px, averaged so brightness holds */
  const x = WIN_X + VIEW * P - S, y = POSTCARD_H - INSET - 40 - S;   /* right edge on the window's */
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, x, y, S, S);
  ctx.imageSmoothingEnabled = false;
  mono(ctx, 'Scan the garden', x - 20, y + S - 26, { align: 'right', color: INK, weight: 500, size: 18 });
  mono(ctx, 'to play', x - 20, y + S, { align: 'right', color: INK, weight: 500, size: 18 });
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
  specimen(ctx, w, sim, date);
  qr(ctx, w);
  drawPixelText(ctx, 'POSTCARDS FROM KEDI', WIN_X, POSTCARD_H - INSET - 40 - 21, 3, INK);
  return c;
}

/** "kedis-garden-postcard.png" */
export const postcardName = (w) => `${fileStem(w)}-postcard.png`;
