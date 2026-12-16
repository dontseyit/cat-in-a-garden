// Grid helpers shared by the generator, the editor and the simulation.
// Cells are flat indices: idx = y * w + x. This is the one breadth-first search in the code base.

export const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export const toIdx = (w, x, y) => y * w + x;
export const toXY = (w, i) => [i % w, Math.floor(i / w)];
export const inGrid = (w, h, x, y) => x >= 0 && y >= 0 && x < w && y < h;

/**
 * Breadth-first search over 4-neighbours (or 8 with dirs = N8).
 * @param {number} w @param {number} h
 * @param {number|number[]} starts start index or indices
 * @param {(i:number)=>boolean} passable may a cell be entered (starts are always entered)
 * @param {number} [limit=Infinity] stop expanding beyond this distance
 * @param {number[][]} [dirs=N4] neighbour offsets
 * @returns {{dist:Int32Array, prev:Int32Array, order:number[]}} dist -1 = unreached
 */
export function bfs(w, h, starts, passable, limit = Infinity, dirs = N4) {
  const n = w * h;
  const dist = new Int32Array(n).fill(-1);
  const prev = new Int32Array(n).fill(-1);
  const order = [];
  const queue = [];
  for (const s of [].concat(starts)) {
    if (s < 0 || s >= n || dist[s] !== -1) continue;
    dist[s] = 0; queue.push(s);
  }
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head];
    order.push(i);
    if (dist[i] >= limit) continue;
    const x = i % w, y = (i - x) / w;
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      if (!inGrid(w, h, nx, ny)) continue;
      const j = ny * w + nx;
      if (dist[j] !== -1 || !passable(j)) continue;
      dist[j] = dist[i] + 1; prev[j] = i; queue.push(j);
    }
  }
  return { dist, prev, order };
}

/** Walk prev links back from `to`; returns indices from the first step to `to`, or null. */
export function pathFrom(prev, from, to) {
  if (from === to) return [];
  const out = [];
  for (let i = to; i !== from; i = prev[i]) {
    if (i === -1) return null;
    out.push(i);
  }
  return out.reverse();
}

/** 4-connected flood of cells whose value equals the start cell's value. */
export function floodSame(w, h, values, start) {
  const target = values[start];
  return bfs(w, h, start, (j) => values[j] === target).order;
}

/** Cells on the Bresenham line from (x0,y0) to (x1,y1), both ends included. */
export function lineCells(x0, y0, x1, y1) {
  const out = [];
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    out.push([x0, y0]);
    if (x0 === x1 && y0 === y1) return out;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
