// QR code encoder: byte mode, error correction level H, versions 5 to 40, best of the 8 masks.
// Ported unchanged from the old engine, where it was checked bit for bit and with several decoders.
// The matrix also carries own (codeword per module), blk (block per codeword) and fix (bytes a block can repair),
// which the garden look uses to size the cat in the middle. Pure: no DOM.

export const QR_MAX = 250;
export const QR_BLOCKS = [0, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81];  // blocks, by version
export const QR_ECC = [0, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30];  // check bytes per block
export const QR_MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => ((x / 3 | 0) + (y >> 1)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
const QR_FINDER = [[1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1]];
function qrRaw(v) {  // whole bytes a version can hold, data and check bytes together
  let n = (16 * v + 128) * v + 64;
  if (v > 1) { const a = (v / 7 | 0) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; }
  return n >> 3;
}
const gfMul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) z = (z << 1) ^ ((z >>> 7) * 0x11d) ^ (((y >>> i) & 1) * x); return z; };
function rsEcc(data, n) {  // Reed-Solomon check bytes
  const div = Array(n).fill(0), rem = Array(n).fill(0); div[n - 1] = 1;
  for (let i = 0, r = 1; i < n; i++, r = gfMul(r, 2)) for (let j = 0; j < n; j++) { div[j] = gfMul(div[j], r); if (j + 1 < n) div[j] ^= div[j + 1]; }
  data.forEach(b => { const f = b ^ rem.shift(); rem.push(0); div.forEach((c, i) => { rem[i] ^= gfMul(c, f); }); });
  return rem;
}
function qrCodewords(bytes, v) {
  const raw = qrRaw(v), nb = QR_BLOCKS[v], ne = QR_ECC[v], cap = raw - ne * nb, bits = [], data = [], blocks = [], out = [];
  const put = (x, len) => { for (let i = len - 1; i >= 0; i--) bits.push((x >>> i) & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
  put(0, Math.min(4, cap * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b));
  for (let pad = 0xec; data.length < cap; pad ^= 0xfd) data.push(pad);
  const short = nb - raw % nb, len = raw / nb | 0;  // the first blocks are one byte shorter than the rest
  for (let i = 0, k = 0; i < nb; i++) {
    const end = k + len - ne + (i < short ? 0 : 1), d = data.slice(k, end);
    k = end;
    blocks.push(d.concat(i < short ? [0] : [], rsEcc(d, ne)));
  }
  out.blk = [];  // which block each byte belongs to: a block can only repair so many of its own
  for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== len - ne || j >= short) { out.push(b[i]); out.blk.push(j); } });
  return out;
}
function qrPenalty(m) {  // lower is easier to scan
  const n = m.length; let p = 0, dark = 0;
  for (let t = 0; t < 2; t++) for (let a = 0; a < n; a++) {
    const at = b => (b >= 0 && b < n ? (t ? m[b][a] : m[a][b]) : 0);
    for (let b = 0, run = 0; b < n; b++) { run = b && at(b) === at(b - 1) ? run + 1 : 1; if (run === 5) p += 3; else if (run > 5) p++; }
    for (let b = -4; b <= n - 7; b++) QR_FINDER.forEach(f => { if (f.every((v, i) => at(b + i) === v)) p += 40; });
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    dark += m[y][x];
    if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) p += 3;
  }
  return p + (Math.ceil(Math.abs(dark * 20 - n * n * 10) / (n * n)) - 1) * 10;
}
/* The finished code as rows of 0 and 1. Starts at version 5, so even a short link makes a code with room for a proper cat in the middle.
   `force` picks one mask instead of the best one, for checking against other encoders. */
export function qrMatrix(bytes, force) {
  let v = 5;
  while (v <= 40 && 4 + (v < 10 ? 8 : 16) + 8 * bytes.length > 8 * (qrRaw(v) - QR_ECC[v] * QR_BLOCKS[v])) v++;
  if (v > 40) throw new Error("That is too long for a QR code.");
  const n = 4 * v + 17, cw = qrCodewords(bytes, v), m = Array.from({ length: n }, () => Array(n).fill(0)), fn = m.map(r => r.slice()), own = m.map(r => r.map(() => -1));
  const set = (x, y, d) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = +d; fn[y][x] = 1; } };
  const fmt = (put, mask) => {
    let r = (2 << 3) | mask;  // level H is 2 in the format bits
    const d = r; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412, g = i => (b >>> i) & 1;
    for (let i = 0; i <= 5; i++) put(8, i, g(i));
    put(8, 7, g(6)); put(8, 8, g(7)); put(7, 8, g(8));
    for (let i = 9; i < 15; i++) put(14 - i, 8, g(i));
    for (let i = 0; i < 8; i++) put(n - 1 - i, 8, g(i));
    for (let i = 8; i < 15; i++) put(8, n - 15 + i, g(i));
    put(8, n - 8, 1);
  };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  [[3, 3], [n - 4, 3], [3, n - 4]].forEach(([x, y]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const r = Math.max(Math.abs(dx), Math.abs(dy)); set(x + dx, y + dy, r !== 2 && r !== 4); } });
  const na = (v / 7 | 0) + 2, step = v === 32 ? 26 : Math.ceil((4 * v + 4) / (na * 2 - 2)) * 2, ap = [6];
  for (let p = n - 7; ap.length < na; p -= step) ap.splice(1, 0, p);
  ap.forEach((x, i) => ap.forEach((y, j) => {
    if ((i === 0 && (j === 0 || j === na - 1)) || (i === na - 1 && j === 0)) return;  // those three sit on the big corner squares
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  fmt(set, 0);
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, c = i / 3 | 0; set(a, c, (b >>> i) & 1); set(c, a, (b >>> i) & 1); } }
  for (let right = n - 1, k = 0; right >= 1; right -= 2) {  // the bytes zig-zag up and down two columns at a time
    if (right === 6) right = 5;
    for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, y = ((right + 1) & 2) === 0 ? n - 1 - vert : vert;
      if (!fn[y][x] && k < cw.length * 8) { m[y][x] = (cw[k >> 3] >>> (7 - (k & 7))) & 1; own[y][x] = k >> 3; k++; }
    }
  }
  let best = null, low = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    if (force !== undefined && mask !== force) continue;
    const c = m.map((row, y) => row.map((d, x) => (!fn[y][x] && QR_MASKS[mask](x, y) ? d ^ 1 : d)));
    fmt((x, y, d) => { c[y][x] = +d; }, mask);
    const p = qrPenalty(c);
    if (p < low) { low = p; best = c; }
  }
  Object.assign(best, { own, blk: cw.blk, fix: QR_ECC[v] >> 1 });  // which byte each module is in, which block each byte is in, how many bytes a block can repair
  return best;
}

/**
 * UTF-8 bytes of a text for a QR code; throws when it is empty or longer than QR_MAX bytes.
 * @param {string} text
 * @returns {Uint8Array}
 */
export function qrBytes(text) {
  const bytes = new TextEncoder().encode(String(text));
  if (!bytes.length) throw new Error("Type something for the code to hold.");
  if (bytes.length > QR_MAX) throw new Error(`That is ${bytes.length} bytes. A garden QR code holds up to ${QR_MAX}.`);
  return bytes;
}
