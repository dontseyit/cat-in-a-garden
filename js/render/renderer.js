// Draws a world on a canvas: ground, animated terrain, then either the editing overlays (cat spots, actors at
// their start, grid, hover) or the live scene from sim.state (treat, gifts, ball, creatures and the cat sorted by
// depth, the cat's marks, the feather, the day light). Whole-number tile scale, smoothing off, DPR aware.
//
// Coordinates: every position in `state` is in tiles and names the CENTRE of the thing (the middle of cell 3 is
// 3.5), the same as the sim's body. cellAt() returns float tile coordinates (cell 3 spans 3.0 to 4.0).

import { createBaker, bakeIcon } from './bake.js';
import { activePalette } from '../world/format.js';
import { frameOf } from '../world/query.js';
import { ICONS, GIFT_ICONS, WISH_ICONS } from '../content/icons.js';

const T = 8;
/** Seconds per animation frame of terrain and creatures (the old 400 ms tick). */
export const FRAME_S = 0.4;

const prefersReduced = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Draw a baked 8×8 image with its top-left at tile (x, y), size in tiles, mirrored when flip. */
function blit(ctx, img, x, y, P, flip = false, size = 1) {
  if (!img) return;
  const s = P * size;
  if (!flip) { ctx.drawImage(img, x * P, y * P, s, s); return; }
  ctx.save(); ctx.translate(x * P + s, y * P); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, s, s); ctx.restore();
}

/**
 * Paint a whole world with its top-left at the context origin, P device px per tile.
 * Shared by the renderer and the close-ups (postcard).
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} world
 * @param {Object|null} state sim.state, or null to show actors at their start positions
 * @param {number} P px per tile
 * @param {{editing?:boolean, grid?:boolean, spots?:'off'|'faint'|'strong', hover?:{x:number,y:number}|null,
 *   marker?:{x:number,y:number}|null, light?:{tint:string, alpha:number}|null, t?:number, reduced?:boolean}} opts
 * @param {ReturnType<typeof createBaker>} baker
 */
export function paintWorld(ctx, world, state, P, opts, baker) {
  const { width: W, height: H } = world, hex = activePalette(world).hex;
  const { editing = false, grid = false, spots = 'off', hover = null, marker = null } = opts;
  const reduced = opts.reduced ?? prefersReduced();
  const live = !editing && state;
  const t = (live ? state.t : opts.t) || 0, tick = Math.floor(t / FRAME_S);
  const img = (id) => (id ? baker.get(world, id) : null);
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = hex[world.background] || '#000000';
  ctx.fillRect(0, 0, W * P, H * P);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const s = world.byId.get(world.map[y * W + x]);
    if (s) blit(ctx, img(frameOf(world, s, tick)), x, y, P);
  }

  if (editing && spots !== 'off' && world.zones.length) {
    const col = Object.fromEntries(world.zones.map((z) => [z.id, z.color]));
    ctx.globalAlpha = spots === 'strong' ? 0.5 : 0.18;
    world.zoneMap.forEach((z, i) => { if (z && col[z]) { ctx.fillStyle = col[z]; ctx.fillRect((i % W) * P, ((i / W) | 0) * P, P, P); } });
    ctx.globalAlpha = 1;
  }
  if (!live) {
    world.actors.forEach((a) => blit(ctx, img(frameOf(world, world.byId.get(a.sprite), tick)), a.x, a.y, P));
  } else {
    drawLive(ctx, world, state, P, tick, reduced, img);
  }
  if (editing && grid) {
    ctx.strokeStyle = 'rgba(28,27,25,0.18)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 1; x < W; x++) { ctx.moveTo(x * P + 0.5, 0); ctx.lineTo(x * P + 0.5, H * P); }
    for (let y = 1; y < H; y++) { ctx.moveTo(0, y * P + 0.5); ctx.lineTo(W * P, y * P + 0.5); }
    ctx.stroke();
  }
  const mark = marker || hover;
  if (editing && mark) {
    const lw = Math.max(2, Math.round(P / 12));
    ctx.strokeStyle = '#f2c230'; ctx.lineWidth = lw;
    ctx.strokeRect(Math.floor(mark.x) * P + lw / 2, Math.floor(mark.y) * P + lw / 2, P - lw, P - lw);
  }
  const light = opts.light === undefined ? (live ? state.light : null) : opts.light;
  if (light && light.alpha > 0) {
    ctx.globalAlpha = Math.min(0.35, light.alpha); ctx.fillStyle = light.tint;
    ctx.fillRect(0, 0, W * P, H * P);
    ctx.globalAlpha = 1;
  }
}

function drawLive(ctx, world, state, P, tick, reduced, img) {
  const t = state.t || 0, icon = (i) => bakeIcon(i);
  if (state.treat) blit(ctx, icon(ICONS.treat), state.treat.x - 0.5, state.treat.y - 0.5, P);
  (state.gifts || []).forEach((g) => {               /* gifts bob gently so they catch the eye */
    const x = g.x - 0.5, y = g.y - 0.5, bob = reduced ? 0 : Math.sin(t * 2.5 + g.x) * 0.06;
    ctx.globalAlpha = 0.55; ctx.fillStyle = '#fff8e0';
    ctx.beginPath(); ctx.ellipse((x + 0.5) * P, (y + 0.82) * P, P * 0.38, P * 0.14, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    if (GIFT_ICONS[g.kind]) blit(ctx, icon(GIFT_ICONS[g.kind]), x + 0.05, y - 0.05 + bob, P, false, 0.9);
  });
  if (state.ball) blit(ctx, icon(ICONS.ball), state.ball.x - 0.5, state.ball.y - 0.5, P);

  /* creatures and the cat, back to front by depth */
  const bodies = (state.creatures || []).map((c) => ({ y: c.y, draw: () => {
    const s = world.byId.get(c.sprite);
    const id = typeof c.frame === 'string' ? c.frame : frameOf(world, s, c.frame ?? tick);
    blit(ctx, img(id), c.x - 0.5, c.y - 0.5, P, c.face < 0);
  } }));
  if (state.cat) bodies.push({ y: state.cat.y + 0.001, draw: () => drawCat(ctx, world, state, P, tick, reduced, img) });
  bodies.sort((a, b) => a.y - b.y).forEach((b) => b.draw());

  if (state.feather) {
    const sway = reduced ? 0 : Math.sin(t * 6.25) * 0.08;
    blit(ctx, icon(ICONS.feather), state.feather.x - 0.35 + sway, state.feather.y - 0.6, P, false, 0.9);
  }
}

function drawCat(ctx, world, state, P, tick, reduced, img) {
  const cat = state.cat, x = cat.x - 0.5, y = cat.y - 0.5, left = cat.face < 0, t = state.t || 0;
  blit(ctx, img(cat.sprite), x, y, P, left);
  if (state.carrying && GIFT_ICONS[state.carrying]) blit(ctx, bakeIcon(GIFT_ICONS[state.carrying]), x + (left ? -0.05 : 0.55), y + 0.25, P, false, 0.5);
  const marks = cat.marks || [], has = (k) => marks.some((m) => m.kind === k);
  marks.forEach(({ kind, t: k = 0 }) => {
    if (kind === 'zzz') {
      if (world.cat?.zzz && (reduced || tick % 4 !== 3)) blit(ctx, img(world.cat.zzz), x + (left ? -0.35 : 0.35), Math.max(0, y - 0.9), P);
    } else if (kind === 'fright') {
      if (reduced || Math.floor(k * 13) % 4 !== 3) blit(ctx, bakeIcon(ICONS.fright), x + 0.12, y - 0.95, P, false, 0.75);
    } else if (kind === 'sparkle') {
      const n = reduced ? 1 : Math.floor(k * 6) % 3;
      blit(ctx, bakeIcon(ICONS.sparkle), x - 0.15 + n * 0.35, y - 0.3 + (n % 2) * 0.4, P, false, 0.5);
    } else if (kind === 'heart' || kind === 'greet') {
      ctx.globalAlpha = Math.max(0, Math.min(1, (1 - k) * 4));
      const rise = reduced ? 0 : k * 0.5;
      if (kind === 'heart') blit(ctx, bakeIcon(ICONS.heart), x + (left ? -0.1 : 0.45), y - 0.55 - rise, P, false, 0.65);
      else blit(ctx, bakeIcon(ICONS.greet), x + (left ? -0.2 : 0.6), y - 0.45 - rise, P, false, 0.6);
      ctx.globalAlpha = 1;
    } else if (kind === 'tail') {
      const flick = !reduced && Math.floor(t * 4) % 2 === 1;
      blit(ctx, bakeIcon(ICONS.tail), x + (left ? 0.75 : -0.35), y - 0.25, P, left !== flick, 0.6);
    } else if (kind.startsWith('wish-') && !has('heart')) {   /* the thought bubble: what the cat wants from you */
      const w = WISH_ICONS[kind.slice(5)]; if (!w) return;
      const bob = reduced ? 0 : Math.sin(t / 0.35) * 0.05, bx = x + 0.45, by = Math.max(0, y - 1.05) + bob;
      blit(ctx, bakeIcon(ICONS.bubble), bx, by, P, false, 0.95);
      blit(ctx, bakeIcon(w), bx + 0.16, by + 0.1, P, false, 0.62);
    }
  });
}

/**
 * A renderer bound to one canvas.
 * @param {HTMLCanvasElement} canvas
 */
export function createRenderer(canvas) {
  const baker = createBaker();
  let P = 8, dpr = 1, W = 0, H = 0;
  return {
    /** px per tile on the device (a multiple of 8 whenever the room allows). */
    get tilePx() { return P; },
    /**
     * Size the canvas to the largest whole-number tile scale that fits the room.
     * @returns {{cssW:number, cssH:number, tilePx:number}} tilePx in device px
     */
    fit(world, availCssW, availCssH, dprIn = globalThis.devicePixelRatio || 1) {
      dpr = dprIn; W = world.width; H = world.height;
      const fit = Math.floor(Math.min(availCssW * dpr / W, availCssH * dpr / H));
      P = fit >= T ? fit - (fit % T) : Math.max(1, fit);
      const cw = W * P, ch = H * P;
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      const cssW = cw / dpr, cssH = ch / dpr;
      if (canvas.style) { canvas.style.width = `${cssW}px`; canvas.style.height = `${cssH}px`; }
      return { cssW, cssH, tilePx: P };
    },
    /** Draw a frame. See paintWorld for opts. */
    draw(world, state, opts = {}) {
      if (world.width !== W || world.height !== H) this.fit(world, canvas.width / dpr, canvas.height / dpr, dpr);
      paintWorld(canvas.getContext('2d'), world, state, P, opts, baker);
    },
    /** Float tile coordinates under a client point (may fall outside the map). */
    cellAt(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      return { x: (clientX - r.left) / r.width * W, y: (clientY - r.top) / r.height * H };
    },
    /** Forget baked sprites: call after editing pixels or colours. */
    invalidate() { baker.clear(); },
    /** The baker, for close-ups that draw the same world elsewhere. */
    baker,
  };
}
