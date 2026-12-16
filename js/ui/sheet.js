// The sheet: one panel at a time (right side on wide screens, from the bottom on phones). Opens a named sheet,
// keeps focus inside it while open, closes on Esc or the close button and gives focus back to what opened it.
//
// A sheet module default-exports {title, build(app, ui) → Element}. ui: {open(name), close(), onClose(fn), toast(text)}.

import { drawFocus, catSpot } from '../render/closeup.js';
import { createBaker } from '../render/bake.js';

const OUT_MS = 120;
const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * @param {Object} app
 * @param {Record<string, {title:string, build:Function}>} registry
 * @returns {{open(name:string, opener?:Element):void, close():void, readonly current:string|null, onChange(fn):void}}
 */
export function createSheet(app, registry) {
  const root = document.querySelector('[data-sheet]');
  const title = root.querySelector('[data-sheet-title]');
  const body = root.querySelector('[data-sheet-body]');
  let current = null, opener = null, cleanups = [], hideTimer = 0;
  const listeners = [];
  const changed = () => listeners.forEach((fn) => fn(current));

  function teardown() { cleanups.forEach((fn) => fn()); cleanups = []; body.replaceChildren(); }

  const ui = {
    open: (name) => sheet.open(name, opener),
    close: () => sheet.close(),
    onClose: (fn) => cleanups.push(fn),
    toast: (text) => app.toast(text),
  };

  const sheet = {
    get current() { return current; },
    onChange(fn) { listeners.push(fn); },
    open(name, from = document.activeElement) {
      const def = registry[name];
      if (!def) return;
      clearTimeout(hideTimer);
      teardown();                                  /* the open sheet, or one still closing */
      if (!current) opener = from;
      current = name;
      root.dataset.name = name;
      title.textContent = def.title;
      body.append(def.build(app, ui));
      body.scrollTop = 0;
      root.hidden = false;
      requestAnimationFrame(() => root.classList.add('is-open'));
      document.body.classList.add('has-sheet');
      (root.querySelector('[data-autofocus]') || title).focus({ preventScroll: true });
      changed();
    },
    close() {
      if (!current) return;
      current = null;
      root.classList.remove('is-open');
      document.body.classList.remove('has-sheet');
      hideTimer = setTimeout(() => { root.hidden = true; teardown(); }, OUT_MS);
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
      opener = null;
      changed();
    },
  };

  title.tabIndex = -1;
  root.querySelector('[data-sheet-close]').addEventListener('click', () => sheet.close());
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); sheet.close(); return; }
    if (e.key !== 'Tab') return;
    const items = [...root.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === title)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  return sheet;
}

/* ---------- small builders shared by the sheets ---------- */

/** An element with a class and children (strings become text nodes: never HTML). */
export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v == null || v === false) return;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  });
  e.append(...kids.flat().filter((k) => k != null && k !== false));
  return e;
}

/** A button. kind: 'primary' | 'secondary' | 'alert' | 'quiet'. */
export const button = (label, onclick, kind = 'secondary', attrs = {}) =>
  el('button', { type: 'button', class: `btn btn--${kind}`, onclick, ...attrs }, label);

/** A titled block inside a sheet. */
export const section = (heading, ...kids) => el('section', { class: 'sheet__section' }, el('h3', { class: 'label sheet__label', text: heading }), ...kids);

/** A short line of help text. */
export const note = (text, attrs = {}) => el('p', { class: 'note', text, ...attrs });

/**
 * A segmented choice made of radio buttons.
 * @param {string} legend @param {{value:string, label:string}[]} options @param {string} value
 * @param {(value:string)=>void} onchange
 */
export function segmented(legend, options, value, onchange) {
  const name = `seg-${Math.random().toString(36).slice(2, 8)}`;
  return el('fieldset', { class: 'seg' },
    el('legend', { class: 'label seg__legend', text: legend }),
    el('div', { class: 'seg__row' }, options.map((o) => el('label', { class: 'seg__opt' },
      el('input', { type: 'radio', name, value: o.value, checked: o.value === value, onchange: () => onchange(o.value) }),
      el('span', { text: o.label })))));
}

/**
 * A two-step button: the first press arms it ("Delete world" → "Delete for good" in the alert colour), the second
 * runs it. It disarms after 4 s or when focus leaves.
 */
export function twoStep(label, armedLabel, run) {
  let timer = 0;
  const b = button(label, () => {
    if (!b.classList.contains('is-armed')) {
      b.classList.add('is-armed', 'btn--alert'); b.textContent = armedLabel;
      timer = setTimeout(disarm, 4000);
      return;
    }
    disarm(); run();
  });
  function disarm() { clearTimeout(timer); b.classList.remove('is-armed', 'btn--alert'); b.textContent = label; }
  b.addEventListener('blur', () => setTimeout(disarm, 150));
  return b;
}

/**
 * A small pixel crop of a world around its cat, for lists.
 * @param {Object} world @param {Object|null} state sim.state for a live crop, or null for start positions
 * @param {{w?:number, h?:number, tile?:number, palette?:string}} [opts] css size, css px a tile, a palette id to show
 */
export function preview(world, state, { w = 72, h = 56, tile = 16, palette } = {}) {
  const dpr = Math.max(1, Math.round(devicePixelRatio || 1));
  const c = el('canvas', { class: 'crop', width: w * dpr, height: h * dpr, 'aria-hidden': 'true' });
  c.style.width = `${w}px`; c.style.height = `${h}px`;
  const shown = palette && palette !== world.activePalette ? { ...world, activePalette: palette } : world;
  const [fx, fy] = catSpot(world, state);
  drawFocus(c.getContext('2d'), { x: 0, y: 0, w: c.width, h: c.height }, tile * dpr, fx, fy, shown, state,
    { baker: createBaker(), light: null, t: state?.t });
  return c;
}

/** "just now", "4 min ago", "2 h ago", "3 days ago". */
export function ago(ms, now = Date.now()) {
  const s = Math.max(0, (now - ms) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86400);
  return `${d} ${d === 1 ? 'day' : 'days'} ago`;
}
