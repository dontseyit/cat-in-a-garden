// Close-ups of a world for pictures (the postcard): any rectangle or circle of the world at a whole-number tile
// size, centred on a tile point, drawn live from sim.state or with actors at their start.

import { paintWorld } from './renderer.js';
import { createBaker } from './bake.js';

let sharedBaker = null;

/**
 * Draw the world P px a tile so that tile point (fx, fy) sits in the middle of box. A round box clips to a circle.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{x:number, y:number, w:number, h:number, round?:boolean}} box in canvas px
 * @param {number} P px per tile (whole number, so tiles meet without seams)
 * @param {number} fx @param {number} fy tile point (the middle of cell 3 is 3.5)
 * @param {Object} world
 * @param {Object|null} state sim.state for a live picture, or null for start positions
 * @param {{light?:Object|null, t?:number, reduced?:boolean, background?:string, baker?:Object}} [opts]
 *   background: fill outside the world (default the paper colour)
 */
export function drawFocus(ctx, box, P, fx, fy, world, state, opts = {}) {
  const { x, y, w, h, round } = box;
  const baker = opts.baker || (sharedBaker ||= createBaker());
  ctx.save();
  ctx.beginPath();
  if (round) ctx.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2); else ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = opts.background || '#EFEBE2';
  ctx.fillRect(x, y, w, h);
  ctx.translate(Math.round(x + w / 2 - fx * P), Math.round(y + h / 2 - fy * P));
  paintWorld(ctx, world, state, P, { reduced: true, t: opts.t, light: opts.light }, baker);
  ctx.restore();
}

/** The middle of the cat in tiles: where it is now when live, else where it starts, else the map's middle. */
export function catSpot(world, state) {
  if (state?.cat) return [state.cat.x, state.cat.y];
  const a = world.actors.find((k) => k.type === 'cat');
  return a ? [a.x + 0.5, a.y + 0.5] : [world.width / 2, world.height / 2];
}
