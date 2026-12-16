// Pixel icon art as data: 8 rows of 8 characters, "." transparent, every other character a key into `colors`.
// ICONS and GIFT_ICONS are the game's overlay art (ported); GLYPHS are 1-bit ink glyphs for the interface.
// Data only: draw with render/bake.js bakeIcon(), or as CSS/SVG in the UI.

export const INK = '#1c1b19';
const OUTLINE = '#17140a';

/** Overlay art drawn in the world. */
export const ICONS = {
  treat: { rows: ['........', '........', '..oo...o', '.oooo.oo', 'oowoooo.', '.oooo.oo', '..oo...o', '........'], colors: { o: '#e27c28', w: OUTLINE } },
  fright: { rows: ['...kk...', '..kyyk..', '..kyyk..', '..kyyk..', '..kyyk..', '...kk...', '..kyyk..', '...kk...'], colors: { y: '#ffd166', k: OUTLINE } },
  heart: { rows: ['........', '.pp.pp..', 'ppppppp.', 'ppppppp.', '.ppppp..', '..ppp...', '...p....', '........'], colors: { p: '#ff7eb6' } },
  bubble: { rows: ['........', '.wwwwww.', 'wwwwwwww', 'wwwwwwww', 'wwwwwwww', '.wwwwww.', '..ww....', '.w......'], colors: { w: '#f8f6ee' } },
  bowl: { rows: ['........', '........', '..o.o...', '........', '.bbbbbb.', '.bbbbbb.', '..bbbb..', '........'], colors: { b: '#7fa5ff', o: '#f39a5b' } },
  ball: { rows: ['........', '........', '...rr...', '..rwrr..', '..rrrr..', '...rr...', '........', '........'], colors: { r: '#e2574c', w: '#ffd0c8' } },
  feather: { rows: ['......pp', '.....ppp', '....pwpp', '...pppp.', '..pppp..', '.npp....', 'n.......', '........'], colors: { p: '#ff8fc0', w: '#ffe1ef', n: '#6b4a2e' } },
  brush: { rows: ['........', '........', '.nnnnnn.', '.nnnnnn.', '.llllll.', '.l.l.l..', '........', '........'], colors: { n: '#a5764a', l: '#e9e4d8' } },
  sparkle: { rows: ['........', '...y....', '...y....', '.yywyy..', '...y....', '...y....', '........', '........'], colors: { y: '#ffe58a', w: '#ffffff' } },
  /* new marks: a flicking tail (irritation warning) and a greeting */
  tail: { rows: ['........', '.....kk.', '....k..k', '....k...', '.....k..', '......k.', '.....k..', '...kk...'], colors: { k: OUTLINE } },
  greet: { rows: ['......o.', '...o...o', '.o..o..o', 'o.o.o..o', '.o..o..o', '...o...o', '......o.', '........'], colors: { o: '#e27c28' } },
};

/** Gifts the cat brings, by kind. */
export const GIFT_ICONS = {
  leaf: { rows: ['........', '......gg', '....gggg', '...ggGgg', '..gGgggg', '..ggggg.', '.g.ggg..', 'g.......'], colors: { g: '#7fb550', G: '#4f7f2e' } },
  feather: { rows: ['........', '......ww', '.....www', '....wwgw', '...wwww.', '..wwww..', '.gww....', 'g.......'], colors: { w: '#f1f1ea', g: '#b9b4a6' } },
  flower: { rows: ['........', '..p.p...', '.ppypp..', '..ppp...', '...g....', '...gg...', '...g....', '........'], colors: { p: '#ff8fc0', y: '#ffd166', g: '#5f9a3c' } },
  pebble: { rows: ['........', '........', '........', '..lll...', '.lwlll..', '.lllLL..', '..LLL...', '........'], colors: { l: '#b9c3d0', L: '#7f8ea3', w: '#ffffff' } },
  stick: { rows: ['........', '.......n', '......n.', '....nn..', '...n.n..', '..n.....', '.n......', '........'], colors: { n: '#9a6a3d' } },
  shell: { rows: ['........', '...oo...', '..oyyo..', '.oyooyo.', '.oyyyoo.', '..oooo..', '........', '........'], colors: { o: '#d9a066', y: '#f6dcae' } },
};

/** The icon inside the thought bubble for each wish kind. */
export const WISH_ICONS = { food: ICONS.bowl, play: GIFT_ICONS.feather, pets: ICONS.heart };

/** 1-bit interface glyphs (ink only, key "k"). */
const ink = (rows) => ({ rows, colors: { k: INK } });
export const GLYPHS = {
  pet: ink(['..k.k...', '..k.k.k.', '.kk.k.k.', '.kkkkkk.', 'kkkkkkk.', '.kkkkkk.', '..kkkkk.', '...kkk..']),
  bowl: ink(['........', '...k.k..', '....k...', 'kkkkkkkk', '.kkkkkk.', '.kkkkkk.', '..kkkk..', '........']),
  postcard: ink(['........', 'kkkkkkkk', 'k....kkk', 'k.kk.kkk', 'k......k', 'k.kkk..k', 'kkkkkkkk', '........']),
  paint: ink(['......kk', '.....kkk', '....kkk.', '...kkk..', '..kkk...', '.kkk....', 'k.k.....', 'kk......']),
  erase: ink(['........', '....kk..', '...k..k.', '..k..k..', '.kkkk...', '.kkk....', '........', 'kkkkkkkk']),
  fill: ink(['...k....', '..k.k...', '.k...k..', 'k.....kk', '.k...k.k', '..k.k..k', '...k...k', '.......k']),
  grid: ink(['kkkkkkk.', 'k..k..k.', 'k..k..k.', 'kkkkkkk.', 'k..k..k.', 'k..k..k.', 'kkkkkkk.', '........']),
  spots: ink(['.kk..kk.', '.kk..kk.', '........', 'k..kk..k', '..kkkk..', '.kkkkkk.', '.kkkkkk.', '..k..k..']),
};

/** Any icon as a 1-bit ink glyph (every coloured pixel becomes ink), for the dock's treat, feather, ball, brush. */
export const inkGlyph = (icon) => ink(icon.rows.map((r) => r.replace(/[^.]/g, 'k')));
