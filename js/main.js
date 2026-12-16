// Boot: storage → open world → sim → renderer → interface, then the frame loop.

import { createStore, NO_ROOM } from './world/store.js';
import { createRenderer } from './render/renderer.js';
import { createApp } from './app.js';
import { paintGlyphs } from './ui/glyph.js';
import { createShell } from './ui/shell.js';
import { createSheet } from './ui/sheet.js';
import { createInput } from './ui/input.js';
import { createGuide } from './ui/guide.js';
import { mountBuilder } from './ui/builder/builder.js';
import worlds from './ui/sheets/worlds.js';
import change from './ui/sheets/change.js';
import postcard from './ui/sheets/postcard.js';
import qr from './ui/sheets/qr.js';
import menu from './ui/sheets/menu.js';
import about from './ui/sheets/about.js';

const ENTER_MS = 900;
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');

let app = null;
const store = createStore({ onFull: () => app?.toast(NO_ROOM) });
const booted = store.boot();
const renderer = createRenderer(document.querySelector('[data-world]'));
app = createApp({ store, renderer });

paintGlyphs();
const shell = createShell(app);
const sheet = createSheet(app, { worlds, change, postcard, qr, menu, about });
createInput(app, shell, sheet);
const guide = createGuide(app, sheet);

/* buttons that open a sheet toggle it, and say whether it is open */
const openers = [...document.querySelectorAll('[data-open]')];
openers.forEach((b) => b.addEventListener('click', () => (sheet.current === b.dataset.open ? sheet.close() : sheet.open(b.dataset.open, b))));
sheet.onChange((name) => {
  openers.forEach((b) => b.setAttribute('aria-expanded', String(b.dataset.open === name)));
  shell.shiftForSheet();
});

/* ?debug exposes the parts to the console and to automated checks */
if (new URLSearchParams(location.search).has('debug')) globalThis.kedi = { app, shell, sheet, guide };

/* play | build */
let builder = null;
app.events.on('mode', (mode) => {
  document.body.dataset.mode = mode;
  if (mode === 'build') { sheet.close(); shell.toggleCard(false); builder = mountBuilder(app); }
  else { builder?.unmount(); builder = null; shell.layout(); document.querySelector('[data-build]').focus(); }
});

document.body.dataset.mode = 'play';
/* the active world, else any readable one, else fresh starter worlds */
if (!app.open(booted.active) && !store.list().some((e) => e.id !== booted.active && app.open(e.id))) app.open(store.addStarters()[0]);
if (booted.message) app.toast(booted.message);
else if (!store.ok) app.toast("This browser won't keep your worlds after you leave. Export everything to keep a copy.");

/* the first look: the world fades up, the bars rise (once a visit) */
document.body.classList.add('is-entering');
setTimeout(() => { document.body.classList.remove('is-entering'); guide.start(); }, ENTER_MS);

/* keep the cat's life saved */
setInterval(() => { if (!document.hidden) app.lifeTick(); }, app.LIFE_EVERY);
addEventListener('pagehide', () => app.save());
document.addEventListener('visibilitychange', () => { if (document.hidden) app.save(); });

/* reduced motion: the cat moves from tile to tile, without the in-between */
function shown(state) {
  if (!reducedQuery.matches || !state?.cat) return state;
  const snap = (v) => Math.floor(v) + 0.5;
  return { ...state, cat: { ...state.cat, x: snap(state.cat.x), y: snap(state.cat.y) } };
}

let last = performance.now(), failed = false;
function frame(now) {
  requestAnimationFrame(frame);                 /* first, so one bad frame never stops the world */
  const dt = Math.min(0.5, (now - last) / 1000);
  last = now;
  try { step(dt); } catch (err) { if (!failed) { failed = true; console.error(err); } }
}
function step(dt) {
  if (!app.sim) return;
  if (app.mode === 'play') {
    app.sim.update(dt);
    renderer.draw(app.world, shown(app.sim.state));
    shell.tick();
    guide.tick();
  } else if (builder?.draw) builder.draw();
  else renderer.draw(app.world, null, { editing: true });
}
requestAnimationFrame(frame);
