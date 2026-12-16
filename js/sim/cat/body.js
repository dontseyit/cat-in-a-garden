// The cat's body: a continuous position in tiles, gaits with easing, facing, the pose it holds,
// and where on the body a touch lands (head, back, rear, belly).

import { GAIT, EASE, STRIDE } from './tuning.js';

/**
 * @param {number} cx centre x in tiles @param {number} cy centre y
 * @returns {{x:number,y:number,face:1|-1,route:number[][],gait:string,v:number,dist:number,pose:string,pause:number}}
 */
export function createBody(cx, cy) {
  return { x: cx, y: cy, face: 1, route: [], gait: 'walk', v: 0, dist: 0, pose: 'sit', pause: 0 };
}

/** Start following waypoints at a gait. Keeps the current speed so a re-route does not jolt. */
export function setRoute(body, points, gait = 'walk') {
  body.route = points;
  body.gait = gait;
  body.pause = 0;
}

/** Stand still: drop the route and the speed. */
export function stop(body) {
  body.route = [];
  body.v = 0;
  body.pause = 0;
}

/**
 * Advance along the route. Speed eases in over EASE seconds and brakes so it stops on the last point.
 * @returns {number} tiles travelled this step
 */
export function advance(body, dt) {
  if (body.pause > 0) { body.pause -= dt; body.v = 0; return 0; }
  if (!body.route.length) { body.v = 0; return 0; }
  const top = GAIT[body.gait] || GAIT.walk, acc = top / EASE;
  let left = 0, px = body.x, py = body.y;
  for (const [x, y] of body.route) { left += Math.hypot(x - px, y - py); px = x; py = y; }
  body.v = Math.min(body.v + acc * dt, top, Math.max(Math.sqrt(2 * acc * left), top * 0.2));
  let budget = body.v * dt, moved = 0;
  while (budget > 0 && body.route.length) {
    const [tx, ty] = body.route[0], dx = tx - body.x, dy = ty - body.y, d = Math.hypot(dx, dy);
    if (Math.abs(dx) > 0.02) body.face = dx > 0 ? 1 : -1;
    if (d <= budget) { body.x = tx; body.y = ty; budget -= d; moved += d; body.route.shift(); continue; }
    body.x += (dx / d) * budget; body.y += (dy / d) * budget; moved += budget; budget = 0;
  }
  if (!body.route.length) body.v = 0;
  body.dist += moved;
  return moved;
}

/** Walk frame number, advanced by distance travelled. */
export const stepOf = (body) => Math.floor(body.dist / STRIDE);

/** Turn to face a point horizontally. */
export function lookAt(body, x) {
  if (Math.abs(x - body.x) > 0.05) body.face = x > body.x ? 1 : -1;
}

/**
 * Where a touch at (x, y) lands on the cat's 1×1 tile box (centre at body.x, body.y), split by facing:
 * the front third is the head, the middle the back, the back third the rear (tail base). A rolled-over
 * cat shows its belly in the middle; otherwise the low middle strip is the belly.
 * @returns {'head'|'back'|'rear'|'belly'}
 */
export function touchZone(body, x, y, rolled = false) {
  const along = (x - (body.x - 0.5)) * body.face;           // 0..1 from the tail end when facing right
  const u = body.face === 1 ? along : 1 + along;           // normalise for facing left
  const low = y - (body.y - 0.5) > 0.72;
  if (u > 2 / 3) return 'head';
  if (u < 1 / 3) return 'rear';
  return rolled || low ? 'belly' : 'back';
}
