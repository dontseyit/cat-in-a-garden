// A 5×7 pixel font with just the letters of "POSTCARDS FROM KEDI", for the postcard signature.
// Ported from the old engine. Drawing touches only the canvas context it is given.

export const GLYPHS = {
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'], A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'], D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'], N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'], T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'], P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'], M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
};
const advance = (ch) => (ch === ' ' ? 3 : 6);

/** Size of a text in font pixels: {w, h}. */
export const pixelTextSize = (text) => ({ w: Math.max(0, [...text].reduce((w, ch) => w + advance(ch), 0) - 1), h: 7 });

/**
 * Draw text in the pixel font.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text upper-case letters from GLYPHS and spaces
 * @param {number} x @param {number} y top-left in canvas px
 * @param {number} scale canvas px per font pixel (whole number)
 * @param {string} color
 */
export function drawPixelText(ctx, text, x, y, scale, color) {
  ctx.fillStyle = color;
  let at = 0;
  [...text].forEach((ch) => {
    (GLYPHS[ch] || []).forEach((row, ry) => [...row].forEach((v, i) => { if (v === '#') ctx.fillRect(x + (at + i) * scale, y + ry * scale, scale, scale); }));
    at += advance(ch);
  });
}
