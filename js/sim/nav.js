// Navigation for the cat: A* over the tile grid (8 directions, octile cost, never cutting past a solid
// corner), then string pulling so routes run straight across open ground. Routes are tile-centre points.

import { BODY_R } from './cat/tuning.js';

const SQRT2 = Math.SQRT2;
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, SQRT2], [1, -1, SQRT2], [-1, 1, SQRT2], [-1, -1, SQRT2]];

/**
 * A* from one cell to another.
 * @param {number} w @param {number} h
 * @param {(i:number)=>boolean} open may a cell be walked on
 * @param {number} from start index @param {number} to goal index
 * @returns {number[]|null} cells after the start up to the goal ([] when from === to), or null
 */
export function astar(w, h, open, from, to) {
  if (from === to) return [];
  if (!open(to)) return null;
  const n = w * h, g = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), closed = new Uint8Array(n);
  const tx = to % w, ty = (to - tx) / w;
  const hOf = (i) => {
    const dx = Math.abs(i % w - tx), dy = Math.abs(((i - (i % w)) / w) - ty);
    return Math.max(dx, dy) + (SQRT2 - 1) * Math.min(dx, dy);
  };
  const heap = [];  // [f, i] binary min-heap
  const push = (f, i) => {
    heap.push([f, i]);
    for (let k = heap.length - 1; k > 0;) {
      const p = (k - 1) >> 1;
      if (heap[p][0] <= heap[k][0]) break;
      [heap[p], heap[k]] = [heap[k], heap[p]]; k = p;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let k = 0; ;) {
        const l = 2 * k + 1, r = l + 1;
        let m = k;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]]; k = m;
      }
    }
    return top;
  };
  g[from] = 0; push(hOf(from), from);
  while (heap.length) {
    const [, i] = pop();
    if (closed[i]) continue;
    if (i === to) break;
    closed[i] = 1;
    const x = i % w, y = (i - x) / w;
    for (const [dx, dy, cost] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (closed[j] || !open(j)) continue;
      if (dx && dy && (!open(y * w + nx) || !open(ny * w + x))) continue;  // no corner cutting
      const ng = g[i] + cost;
      if (ng < g[j]) { g[j] = ng; prev[j] = i; push(ng + hOf(j), j); }
    }
  }
  if (prev[to] === -1) return null;
  const out = [];
  for (let i = to; i !== from; i = prev[i]) out.push(i);
  return out.reverse();
}

/**
 * Is the straight line from (ax,ay) to (bx,by) clear for a body of half-width BODY_R? Points are in tile units
 * (a cell's centre is x + 0.5). Samples the segment densely and checks the body's four corners.
 */
export function clearLine(w, h, open, ax, ay, bx, by, r = BODY_R) {
  const len = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.ceil(len / 0.1));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps, px = ax + (bx - ax) * t, py = ay + (by - ay) * t;
    for (const [ox, oy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      const cx = Math.floor(px + ox), cy = Math.floor(py + oy);
      if (cx < 0 || cy < 0 || cx >= w || cy >= h || !open(cy * w + cx)) return false;
    }
  }
  return true;
}

/**
 * String pulling: from each anchor, skip ahead while the line stays clear.
 * @param {number[][]} pts points [[x,y],...], the first is the start
 * @returns {number[][]} the kept points, start excluded
 */
export function pull(w, h, open, pts) {
  const out = [];
  let a = 0;
  while (a < pts.length - 1) {
    let b = a + 1;
    while (b + 1 < pts.length && clearLine(w, h, open, pts[a][0], pts[a][1], pts[b + 1][0], pts[b + 1][1])) b++;
    out.push(pts[b]);
    a = b;
  }
  return out;
}

/**
 * A route for a body at (x, y) (tile units, centre) to the centre of cell `to`.
 * @returns {number[][]|null} waypoints [[x,y],...] ending at the goal centre; [] when already there
 */
export function route(w, h, open, x, y, to) {
  const from = Math.floor(y) * w + Math.floor(x);
  const cells = astar(w, h, open, from, to);
  if (!cells) return null;
  const pts = [[x, y], ...cells.map((i) => [i % w + 0.5, Math.floor(i / w) + 0.5])];
  if (pts.length === 1) {
    const gx = to % w + 0.5, gy = Math.floor(to / w) + 0.5;
    return Math.hypot(gx - x, gy - y) > 0.01 ? [[gx, gy]] : [];
  }
  return pull(w, h, open, pts);
}

/**
 * One of the `among` nearest reachable cells of a set, within `within` steps.
 * @param {Int32Array} dist walking distances (bfs from grid.js) @param {Iterable<number>} cells
 * @param {()=>number} rnd @returns {number} cell index or -1
 */
export function nearest(dist, cells, rnd, within = Infinity, among = 3) {
  const found = [...cells].filter((i) => dist[i] >= 0 && dist[i] <= within).sort((a, b) => dist[a] - dist[b] || a - b);
  return found.length ? found[Math.floor(rnd() * Math.min(among, found.length))] : -1;
}
