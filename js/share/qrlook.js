// The garden look of a QR code: dark modules become ponds, light modules meadow, a planted border, and the cat
// in a plain square in the middle. Ported unchanged from the old engine (checked with several decoders); only
// where the art comes from changed: the starter worlds and the given cat, never the open world. Pure: no DOM.

import STARTERS from "../content/starters.js";
import { qrMatrix } from "./qr.js";
import { activePalette } from "../world/format.js";

const T = 8;

/* What makes a picture scannable is brightness alone. So the dark modules are ponds, the real water sprites with their hue kept but
   deepened (YD), and the light modules are meadow, the world's own ground with its trees, houses and flowers, in natural hue but kept
   close to the ground's brightness (at most DROP below it), with the colour pushed up (CHROMA) so they still read as a garden.
   Scanners judge small blocks of pixels against their own average, so the picture is saved at a whole-number scale that lines those blocks
   up with the sprite pixels. Each look is one starter world. The border is outside what scanners read, so its sprites keep their own colours. */
export const YD = 64, RIPPLE = 14, DROP = 22, CHROMA = 3, LIGHTEST = 205;  // pond brightness, how far its ripples stray, then the meadow's limits
export const QR_LOOKS = [
  { name: "Garden", world: 0, ground: "k", frame: "k", darkGround: null, dark: ["water"],
    light: ["house", "roundY", "roundO", "roundR", "pine", "flower", "flower", "grass", "rock", "fly", "flyPink", null],
    border: ["pine", "roundO", "roundY", "roundR", "flower", "flower", "grass", "rock", "house"] },
  { name: "Bog", world: 1, ground: "l", frame: "k", darkGround: "k", dark: ["stump", "willow", "cypress", "bog", "murk", "lilypad", "snag"],
    light: ["lily", "toadstool", "reeds", "cattail", "firefly", "dragonfly", null],
    border: ["willow", "cypress", "reeds", "reeds", "lily", "toadstool", "cattail", "stump", "hut"] },
  { name: "Shore", world: 2, ground: "k", frame: "k", darkGround: null, dark: ["sea", "sea", "wave"],
    light: ["hut", "maple", "ginkgo", "pine", "lantern", "iris", "spiderlily", "dunegrass", "pebble", "shell", "crab", "swallowtail", null],
    border: ["pine", "maple", "ginkgo", "iris", "spiderlily", "dunegrass", "rock", "lantern", "hut"] }
];
export const qrScale = w => [8, 4, 2, 1].find(f => w * f <= 4096);  // 4096 px is as big as a phone's canvas goes
/* The picture, one pixel to a sprite pixel: ponds and meadow in the pattern of the code, the world's own cat in a plain square of ground in the middle, a planted border */
export function qrPixels(bytes, look, opt = {}) {
  const d = STARTERS[look.world], hex = Object.fromEntries(d.palette.map(p => [p.key, p.hex]));
  const rgb = k => { const v = parseInt(hex[k].slice(1, 7), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
  const luma = c => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const tint = (c, y, boost = 1) => {  // the hue of c at brightness y, its colour pushed up by boost, or as far as keeps the brightness true
    const i0 = 0.596 * c[0] - 0.274 * c[1] - 0.322 * c[2], q0 = 0.211 * c[0] - 0.523 * c[1] + 0.312 * c[2];
    for (let b = boost; ; b = Math.max(0, b - 0.2)) {
      const out = [y + b * (0.956 * i0 + 0.621 * q0), y - b * (0.272 * i0 + 0.647 * q0), y - b * (1.106 * i0 - 1.703 * q0)].map(v => Math.max(0, Math.min(255, Math.round(v))));
      if (b === 0 || Math.abs(luma(out) - y) < 4) return out;  // a colour too strong for its brightness runs out of range and comes out darker
    }
  };
  const cells = id => [...d.sprites.find(s => s.id === id).rows.join("")];
  const own = rgb(look.ground), ground = tint(own, Math.max(luma(own), LIGHTEST)), frame = look.frame === look.ground ? ground : rgb(look.frame), yG = luma(ground);
  const pond = id => {  // the sprite's own hues, its brightness squeezed into YD to YD + RIPPLE
    const cs = cells(id), ys = cs.filter(c => c !== ".").map(c => luma(rgb(c))), lo = Math.min(...ys), hi = Math.max(...ys);
    return cs.map(c => (c === "." ? tint(rgb(look.darkGround), YD) : tint(rgb(c), YD + (hi > lo ? (luma(rgb(c)) - lo) / (hi - lo) : 0) * RIPPLE)));
  };
  const meadow = id => (id ? cells(id) : Array(64).fill(".")).map(c => {  // the sprite on the ground, no more than DROP darker, the darkest natural pixels dropping most
    if (c === ".") return ground;
    const col = rgb(c);
    return tint(col, yG - DROP * Math.min(1, Math.max(0, (yG - luma(col)) / (yG / 2))), CHROMA);
  });
  const wild = id => (id ? cells(id).map(c => (c === "." ? frame : rgb(c))) : Array(64).fill(frame));
  const cat = opt.cat || cells("cat").map(c => (c === "." ? null : rgb(c)));  // the world's own cat, in its own colours: white Kedi, orange Milo, cream Tama
  const m = qrMatrix(bytes), n = m.length, Q = 8, S = n + 2 * Q, w = S * T, tiles = {};
  const spoils = p => {  // the most bytes any one block loses if a p by p square in the middle is wrong, all of it
    const hit = new Set(), lost = {}, a = (n - p) / 2;
    for (let y = a; y < a + p; y++) for (let x = a; x < a + p; x++) { const c = m.own[y][x]; if (c >= 0 && !hit.has(c)) { hit.add(c); lost[m.blk[c]] = (lost[m.blk[c]] || 0) + 1; } }
    return Math.max(0, ...Object.values(lost));
  };
  let k = 1; while (k + 4 <= n && spoils(k + 4) <= m.fix / 2) k += 2;  // the cat is k modules wide, in a plain square one module wider all round: no block loses over half of what it can repair
  const o = Q + (n - k) / 2, flat = Array(64).fill(ground), ink = pond(look.dark[0])[0], data = new Uint8ClampedArray(w * w * 4);
  const hash = (x, y) => { const h = Math.imul(x + 99, 2654435761) ^ Math.imul(y + 99, 40503); return (h ^ (h >>> 15)) >>> 0; };
  const pick = (list, h) => list[h % list.length];
  const tileAt = (mx, my) => {  // the 64 colours of one module
    const cx = mx - Q, cy = my - Q, h = hash(mx, my);
    if (cx >= 0 && cx < n && cy >= 0 && cy < n && !(mx >= o - 1 && mx <= o + k && my >= o - 1 && my <= o + k)) {
      const dark = m[cy][cx], id = pick(dark ? look.dark : look.light, h >>> 3), key = `${dark}${id}`;
      return tiles[key] || (tiles[key] = dark ? pond(id) : meadow(id));
    }
    if (mx >= Q - 4 && mx < n + Q + 4 && my >= Q - 4 && my < n + Q + 4) return flat;  // the quiet zone and the cat's square stay plain: nothing of the code in them
    return wild(h % 3 ? pick(look.border, h >>> 3) : null);
  };
  const grid = Array.from({ length: S * S }, (_, i) => tileAt(i % S, (i / S) | 0));
  const catAt = (x, y) => {  // the cat's colour at a pixel, if the cat is there
    const cx = Math.floor((x - o * T) / k), cy = Math.floor((y - o * T) / k);
    return cx >= 0 && cx < T && cy >= 0 && cy < T ? cat[cy * T + cx] : null;
  };
  const edge = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && catAt(x + dx, y + dy)) return true; return false; };
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const near = x >= o * T - 1 && x <= (o + k) * T && y >= o * T - 1 && y <= (o + k) * T;
    const c = catAt(x, y) || (near && edge(x, y) && ink) || grid[((y / T) | 0) * S + ((x / T) | 0)][(y % T) * T + (x % T)];
    const j = (y * w + x) * 4;
    data[j] = c[0]; data[j + 1] = c[1]; data[j + 2] = c[2]; data[j + 3] = 255;
  }
  return { w, data, cat: k };
}
/**
 * The look of the starter whose sprite ids overlap this world's most (first wins a tie): Garden, Bog or Shore.
 * @param {{sprites:{id:string}[]}} world
 */
export function closestLook(world) {
  const ids = new Set(world.sprites.map((s) => s.id));
  let best = 0, bestN = -1;
  STARTERS.forEach((st, i) => { const n = st.sprites.filter((s) => ids.has(s.id)).length; if (n > bestN) { bestN = n; best = i; } });
  return QR_LOOKS.find((l) => l.world === best) || QR_LOOKS[0];
}

/**
 * The world's own cat (its sit pose) in its active colours, as qrPixels' opt.cat: 64 entries of [r, g, b] or null.
 * @returns {(number[]|null)[]|null}
 */
export function worldCat(world) {
  const s = world.byId.get(world.cat?.sit) || world.sprites.find((x) => x.actor === "cat");
  if (!s) return null;
  const hex = activePalette(world).hex, rgb = (h) => { const v = parseInt(h.slice(1, 7), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
  return s.px.map((k) => (k && hex[k] ? rgb(hex[k]) : null));
}
