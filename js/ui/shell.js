// The play view around the world: top bar (mark, world name, clock), the field-notebook frame (ruler ticks, corner
// readouts), the cat readout and card, the care dock, toasts and the screen-reader live region. Also sizes the
// world to the largest whole-number scale that fits.

import { bakePixels } from '../render/bake.js';
import { activePalette } from '../world/format.js';
import { renameCat } from '../world/edit.js';
import { traitWords } from '../world/cats.js';
import { line } from '../content/lines.js';
import { glyphSvg } from './glyph.js';

export const TOOLS = ['pet', 'treat', 'feather', 'ball', 'brush'];
const NEEDS = [
  { key: 'energy', label: 'Energy', warn: (v) => v < 25 },
  { key: 'hunger', label: 'Hunger', warn: (v) => v > 75 },
  { key: 'thirst', label: 'Thirst', warn: (v) => v > 75 },
  { key: 'fun', label: 'Fun', warn: (v) => v < 25 },
  { key: 'love', label: 'Love', warn: (v) => v < 25 },
];
const PHONE = 720, WIDE = 900;
const TOAST_MS = 3000, SAY_SHOW_MS = 9000, LIVE_GAP_MS = 4000;
const $ = (sel, root = document) => root.querySelector(sel);
const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };

/** Is the viewport phone-sized (no builder)? */
export const isPhone = () => innerWidth < PHONE;

/**
 * @param {Object} app
 * @returns {{tool:string, setTool(name:string):void, layout():void, tick():void, setCoord(c:{x:number,y:number}|null):void,
 *   toggleCard(open?:boolean):void, onTool(fn):void, readonly cssTile:number}}
 */
export function createShell(app) {
  const canvas = $('[data-world]'), frame = $('[data-frame]'), stage = $('[data-stage]'), ruler = $('[data-ruler]');
  const toolBtns = [...document.querySelectorAll('[data-tool]')], bar = $('[data-tool-bar]');
  const card = $('[data-card]'), toggle = $('[data-readout-toggle]');
  const toastEl = $('[data-toast]'), live = $('[data-live]'), sayEl = $('[data-say]');
  let tool = 'pet', cssTile = 16, toastTimer = 0, sayTimer = 0, liveQueued = '', liveAt = 0, liveTimer = 0, lastMinute = '';
  const toolListeners = [];

  /* ---------- the world's size and frame ---------- */

  function layout() {
    const world = app.world; if (!world) return;
    const dpr = devicePixelRatio || 1, phone = isPhone();
    const gutter = phone ? 22 : 44;                       /* frame gap + ticks + corner labels, each side */
    const availW = (phone ? innerWidth - 16 : stage.clientWidth) - gutter * 2;
    const availH = phone ? Math.min(innerHeight * 0.56, innerWidth) - gutter : stage.clientHeight - gutter * 2;
    const { cssW, cssH, tilePx } = app.renderer.fit(world, Math.max(40, availW), Math.max(40, availH), dpr);
    cssTile = tilePx / dpr;
    frame.style.width = `${cssW + 16}px`;
    frame.style.height = `${cssH + 16}px`;
    drawRuler(world.width, world.height, cssW, cssH);
    setText($('[data-size]'), `${world.width} × ${world.height}`);
    shiftForSheet();
  }

  /* on a wide screen an open sheet slides the world left so the cat stays in view */
  function shiftForSheet() {
    let shift = 0;
    if (document.body.classList.contains('has-sheet') && innerWidth >= WIDE) {
      const sheetW = 400, room = innerWidth - sheetW - 24, r = frame.getBoundingClientRect();
      const right = r.right + Number(frame.dataset.shift || 0);
      if (right > room) shift = Math.min(right - room, r.left + Number(frame.dataset.shift || 0) - 24);
    }
    frame.dataset.shift = shift;
    frame.style.setProperty('--shift', `${-Math.max(0, shift)}px`);
  }

  function drawRuler(W, H, cssW, cssH) {
    const NS = 'http://www.w3.org/2000/svg', off = 8, t = cssW / W;
    const w = cssW + off * 2, h = cssH + off * 2;
    ruler.setAttribute('viewBox', `-12 -12 ${w + 12} ${h + 12}`);
    ruler.setAttribute('width', w + 12); ruler.setAttribute('height', h + 12);
    let d = '';
    for (let i = 0; i <= W; i++) { const x = Math.round(off + i * t) + 0.5, l = i % 5 ? 4 : 8; d += `M${x} 0V${-l}`; }
    for (let j = 0; j <= H; j++) { const y = Math.round(off + j * (cssH / H)) + 0.5, l = j % 5 ? 4 : 8; d += `M0 ${y}H${-l}`; }
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    ruler.replaceChildren(p);
  }

  /* ---------- top bar ---------- */

  function paintMark() {
    const world = app.world, mark = $('[data-mark]');
    const s = world.byId.get(world.cat?.sit) || world.sprites.find((x) => x.actor === 'cat');
    const ctx = mark.getContext('2d');
    ctx.clearRect(0, 0, 8, 8);
    if (s) ctx.drawImage(bakePixels(s.px, activePalette(world).hex), 0, 0);
  }

  function paintNames() {
    const world = app.world;
    setText($('[data-world-name]'), world.meta.name);
    setText($('[data-cat-name]'), world.meta.catName);
    $('[data-open="worlds"]').setAttribute('aria-label', `Open your worlds. Open now: ${world.meta.name}`);
  }

  function clock() {
    const d = new Date(), hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const phase = (app.sim?.state?.light?.phase || 'day').toUpperCase();
    const text = `${hm} · ${phase}`;
    if (text !== lastMinute) { lastMinute = text; $('[data-clock]').textContent = text; }
  }

  /* ---------- the readout and the cat card ---------- */

  const gauges = $('[data-gauges]');
  const rows = NEEDS.map((n) => {
    const fill = Object.assign(document.createElement('span'), { className: 'gauge__fill' });
    const num = Object.assign(document.createElement('span'), { className: 'label gauge__num' });
    const lab = Object.assign(document.createElement('span'), { className: 'label gauge__label', textContent: n.label });
    const track = Object.assign(document.createElement('span'), { className: 'gauge__track' });
    track.append(fill);
    const row = Object.assign(document.createElement('div'), { className: 'gauge' });
    row.append(lab, track, num);
    gauges.append(row);
    return { ...n, row, fill, num };
  });

  function paintReadout() {
    const c = app.sim?.cat; if (!c) return;
    setText($('[data-cat-state]'), `${c.mood.label} · ${c.activity.label}`);
    if (card.hidden) return;
    rows.forEach((r) => {
      const pinned = (r.key === 'thirst' && c.pins.thirst) || (r.key === 'hunger' && c.pins.hunger);
      const v = Math.round(c.needs[r.key]);
      r.fill.style.transform = `scaleX(${pinned ? 0 : v / 100})`;
      setText(r.num, pinned ? 'OFF' : String(v));
      r.row.classList.toggle('is-warn', !pinned && r.warn(v));
      r.row.title = pinned ? (r.key === 'thirst' ? 'No water in this world' : 'No food in this world') : '';
    });
    $('[data-bowl-fill]').style.transform = `scaleX(${c.bowl / 100})`;
    setText($('[data-bowl-num]'), String(Math.round(c.bowl)));
    paintBond(c.bond);
    setText($('[data-traits]'), (c.words || traitWords(c.traits)).join(', '));
    paintGifts(c.gifts);
  }

  let bondKey = '';
  function paintBond(b) {
    const key = `${b.level}|${b.label}|${Math.round(b.value)}`; if (key === bondKey) return; bondKey = key;
    const dd = $('[data-bond]'), hearts = document.createElement('span');
    hearts.className = 'hearts';
    for (let i = 0; i < 4; i++) { const g = glyphSvg('heart'); g.classList.add(i <= b.level ? 'on' : 'off'); hearts.append(g); }
    dd.replaceChildren(hearts, document.createTextNode(` ${b.label}`));
  }

  let giftKey = '';
  function paintGifts(gifts = {}) {
    const list = Object.entries(gifts).filter(([, n]) => n > 0), key = JSON.stringify(list);
    if (key === giftKey) return; giftKey = key;
    const dd = $('[data-gifts]');
    if (!list.length) { dd.textContent = 'None yet'; return; }
    dd.replaceChildren(...list.map(([kind, n]) => {
      const chip = document.createElement('span'); chip.className = 'chip'; chip.title = kind;
      chip.append(glyphSvg(`gift-${kind}`), document.createTextNode(String(n)));
      chip.setAttribute('aria-label', `${n} ${kind}${n === 1 ? '' : 's'}`);
      return chip;
    }));
  }

  /* on a phone the gauges and bond stay in view under the world; opening adds the rest */
  let cardOpen = false;
  function toggleCard(open = !cardOpen) {
    cardOpen = open;
    card.hidden = !open && !isPhone();
    card.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('has-card', open);
    if (!open) { $('[data-rename-form]').hidden = true; }
    paintReadout();
  }

  function paintWish() {
    const kind = app.sim?.cat?.wish?.kind || null;
    document.querySelectorAll('[data-wish-dot]').forEach((d) => {
      const k = d.dataset.wishDot;
      d.hidden = !(k === kind || (k === 'food-head' && kind === 'food' && !cardOpen));
    });
  }

  function canvasLabel() {
    const c = app.sim?.cat, w = app.world;
    if (!w) return;
    const text = c ? `${w.meta.name}. ${c.name} is ${c.mood.label.toLowerCase()}, ${c.activity.label.toLowerCase()}. Press Enter to pet ${c.name}.` : `${w.meta.name}.`;
    if (canvas.getAttribute('aria-label') !== text) canvas.setAttribute('aria-label', text);
  }

  /* ---------- dock ---------- */

  function setTool(name) {
    if (!TOOLS.includes(name) || name === tool) return;
    const prev = tool; tool = name;
    toolBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === name)));
    moveBar();
    toolListeners.forEach((fn) => fn(name, prev));
  }
  function moveBar() {
    const b = toolBtns.find((x) => x.dataset.tool === tool);
    bar.style.transform = `translateX(${b.offsetLeft}px)`;
  }

  /* ---------- toasts, the cat's lines, the live region ---------- */

  function toast(text) {
    clearTimeout(toastTimer);
    toastEl.textContent = text; toastEl.hidden = false;
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, TOAST_MS);
  }
  function say(text) {
    sayEl.textContent = text;
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => { sayEl.textContent = ''; }, SAY_SHOW_MS);
    liveQueued = text;                 /* the live region reads the latest line, at most one every few seconds */
    const wait = Math.max(0, liveAt + LIVE_GAP_MS - Date.now());
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => { live.textContent = liveQueued; liveAt = Date.now(); }, wait);
  }

  /* ---------- wiring ---------- */

  toolBtns.forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool)));
  toggle.addEventListener('click', () => toggleCard());
  $('[data-fill]').addEventListener('click', () => app.fillBowl());
  $('[data-rename]').addEventListener('click', () => {
    const form = $('[data-rename-form]'), input = $('#cat-name');
    form.hidden = !form.hidden;
    if (!form.hidden) { input.value = app.world.meta.catName; input.focus(); input.select(); }
  });
  $('[data-rename-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = app.edit((w) => renameCat(w, $('#cat-name').value));
    $('[data-rename-form]').hidden = true;
    toast(line('rename', { name }));
  });
  $('[data-build]').addEventListener('click', () => {
    if (isPhone()) toast('The builder needs a screen at least 720 px wide.');
    else app.setMode('build');
  });

  app.events.on('toast', toast);
  app.events.on('world', () => { bondKey = giftKey = ''; $('[data-rename-form]').hidden = true; paintMark(); paintNames(); layout(); paintReadout(); canvasLabel(); });
  app.events.on('changed', () => { paintMark(); paintNames(); layout(); canvasLabel(); });
  app.events.on('paused', (on) => { $('[data-paused]').hidden = !on; });
  app.onSim('say', ({ text }) => say(text));
  app.onSim('mood', canvasLabel);
  app.onSim('activity', canvasLabel);
  addEventListener('resize', () => { layout(); moveBar(); toggleCard(cardOpen); });
  toggleCard(false);

  let slow = 0;
  return {
    get tool() { return tool; },
    get cssTile() { return cssTile; },
    setTool, layout, toggleCard, toast, shiftForSheet,
    onTool: (fn) => toolListeners.push(fn),
    setCoord(c) {
      const pad = (v) => String(Math.floor(v)).padStart(2, '0');
      setText($('[data-coord]'), c ? `X ${pad(c.x)} · Y ${pad(c.y)}` : 'X -- · Y --');
    },
    /** Once a frame: cheap DOM updates, the heavier ones four times a second. */
    tick() {
      const now = performance.now();
      if (now - slow < 250) return;
      slow = now;
      paintReadout(); paintWish(); clock();
    },
    moveBar,
  };
}
