// Builder mode: the top bar ("Building {world}", undo, redo, size, regrow, world check, Done), the left rail of map
// tools, and the right panel with five tabs (Library, Sprite, Colours, Recipe, Spots). Holds the builder's state
// (tool, brush, frame, spot, pen) and the shared actions the panels call; keys B E F G S, Delete, Esc.
// Contract: mountBuilder(app) is called when the app enters build mode and returns {unmount(), draw()}.

import { el, button, segmented } from '../sheet.js';
import { regrow, resize, newSprite, duplicateSprite, deleteSprite, isLocked, catUses, roomFor } from '../../world/edit.js';
import { createTools } from './tools.js';
import { createLibrary } from './library.js';
import { createSprite } from './sprite.js';
import { createColours } from './colours.js';
import { createRecipe } from './recipe.js';
import { createSpots } from './spots.js';
import { createCheck } from './check.js';
import { FULL } from './kit.js';

const TABS = [
  { id: 'library', label: 'Library' },
  { id: 'sprite', label: 'Sprite' },
  { id: 'colours', label: 'Colours' },
  { id: 'recipe', label: 'Recipe' },
  { id: 'spots', label: 'Spots' },
];
const ARM_MS = 4000;
const typing = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/**
 * Enter build mode: builds the builder's interface and returns how to leave it and how to draw the world.
 * @param {Object} app see js/app.js
 * @returns {{unmount():void, draw():void}}
 */
export function mountBuilder(app) {
  const world = () => app.world;
  const first = world().sprites.find((s) => !s.hidden && !s.actor);
  const state = {
    tab: 'library', tool: 'paint', layer: false, grid: true, hover: null,
    brush: first?.id || null, frame: first?.id || null, spot: world().zones[0]?.id || null,
    pen: 'pencil', color: world().slots.find((s) => s.key !== world().background)?.key || world().slots[0]?.key,
  };

  /* ---------- the context every part shares ---------- */

  const b = {
    app, state,
    toast: (text) => app.toast(text),
    set(patch) { Object.assign(state, patch); refresh(); },
    hover(c) { state.hover = c; },
    select(id) {
      state.brush = id; state.frame = id; state.layer = false;
      if (state.tool === 'erase') state.tool = 'paint';
      refresh();
    },
    openSprite(id) { b.select(id); showTab('sprite'); },
    showTab: (id) => showTab(id),
    setLayer(on) {
      state.layer = on;
      if (on && !state.spot) state.spot = world().zones[0]?.id || null;
      if (on) showTab('spots'); else refresh();
    },
    setSpot(id) { state.spot = id; state.layer = !!id; refresh(); },
    newSprite() {
      if (!roomFor(world())) { b.toast(FULL.sprites); return; }
      const s = app.edit((w) => newSprite(w));
      if (s) { b.openSprite(s.id); state.pen = 'pencil'; }
    },
    duplicate(id) {
      if (!roomFor(world())) { b.toast(FULL.sprites); return; }
      const s = app.edit((w) => duplicateSprite(w, id));
      if (s) b.openSprite(s.id);
    },
    /** Why an element can't be deleted, or null. */
    lockReason(id) {
      const w = world(), s = w.byId.get(id);
      if (!s) return null;
      if (s.actor === 'cat' || catUses(w, id)) return `${w.meta.catName}'s poses stay. Draw over them instead.`;
      if (isLocked(w, s)) return `${s.name} is a frame of another element, so it stays.`;
      return null;
    },
    deleteSprite(id) {
      const why = b.lockReason(id), s = world().byId.get(id);
      if (!s) return;
      if (why) { b.toast(why); return; }
      if (app.edit((w) => deleteSprite(w, id))) b.toast(`Deleted ${s.name}. Undo brings it back.`);
    },
    regrow() {
      const { moved } = app.edit((w) => regrow(w));
      b.toast(moved.length ? `A new landscape grew. Moved: ${moved.join(', ')}.` : 'A new landscape grew from the recipe.');
    },
  };

  /* ---------- top bar ---------- */

  const title = el('h2', { class: 'b-bar__title' });
  const undo = button('Undo', () => app.undo(), 'secondary', { class: 'btn btn--secondary btn--sm', 'aria-keyshortcuts': 'Control+Z' });
  const redo = button('Redo', () => app.redo(), 'secondary', { class: 'btn btn--secondary btn--sm', 'aria-keyshortcuts': 'Control+Shift+Z' });
  const size = segmented('Size', [{ value: '20', label: '20' }, { value: '40', label: '40' }], String(world().width), (v) => {
    const r = app.edit((w) => resize(w, Number(v)));
    if (r?.moved.length) b.toast(`Brought back inside: ${r.moved.join(', ')}.`);
  });
  size.classList.add('b-size');
  size.querySelector('legend').classList.add('sr-only');
  size.querySelectorAll('.seg__opt').forEach((o) => o.setAttribute('title', `${o.textContent} × ${o.textContent} tiles`));
  const check = createCheck(b);
  const done = button('Done', () => app.setMode('play'), 'primary', { class: 'btn btn--primary btn--sm b-done' });
  const bar = el('div', { class: 'b-bar' }, title,
    el('div', { class: 'b-bar__tools' }, undo, redo, size,
      button('Regrow', () => b.regrow(), 'secondary', { class: 'btn btn--secondary btn--sm', title: 'Grow a new landscape from the recipe' }),
      check.el),
    done);
  document.querySelector('[data-top]').append(bar);

  function paintBar() {
    const w = world();
    title.textContent = `Building ${w.meta.name}`;
    undo.disabled = !app.history.canUndo;
    redo.disabled = !app.history.canRedo;
    size.querySelectorAll('input').forEach((i) => { i.checked = i.value === String(w.width); });
  }

  /* ---------- rail and panel ---------- */

  const tools = createTools(b);
  const parts = {
    library: createLibrary(b, tools), sprite: createSprite(b), colours: createColours(b), recipe: createRecipe(b), spots: createSpots(b),
  };
  const tabBar = el('span', { class: 'b-tabs__bar', 'aria-hidden': 'true' });
  const tabBtns = TABS.map((t, i) => el('button', { type: 'button', role: 'tab', class: 'b-tab', id: `b-tab-${t.id}`, 'aria-controls': `b-panel-${t.id}`,
    'aria-selected': 'false', tabindex: '-1', text: t.label, onclick: () => showTab(t.id),
    onkeydown: (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
      e.preventDefault();
      const n = TABS[(i + d + TABS.length) % TABS.length].id;
      showTab(n); document.getElementById(`b-tab-${n}`).focus();
    } }));
  TABS.forEach((t) => {
    const p = parts[t.id].el;
    p.id = `b-panel-${t.id}`;
    p.setAttribute('role', 'tabpanel');
    p.setAttribute('aria-labelledby', `b-tab-${t.id}`);
  });
  const panel = el('aside', { class: 'b-panel', 'aria-label': 'Builder panels' },
    el('div', { class: 'b-tabs', role: 'tablist', 'aria-label': 'Builder panels' }, tabBtns, tabBar),
    TABS.map((t) => parts[t.id].el));
  const narrow = el('div', { class: 'b-narrow', role: 'status' },
    el('p', { text: 'The builder needs a screen at least 720 px wide.' }),
    button('Done', () => app.setMode('play'), 'primary'));
  document.body.append(tools.el, panel, narrow);

  function showTab(id) {
    state.tab = id;
    TABS.forEach((t, i) => {
      const on = t.id === id;
      tabBtns[i].setAttribute('aria-selected', String(on));
      tabBtns[i].tabIndex = on ? 0 : -1;
      parts[t.id].el.hidden = !on;
    });
    refresh();
  }

  /* ---------- refreshing: never under a pressed pointer, so a click always lands on what was pressed ---------- */

  let pressed = false, pending = false, live = true;
  const down = () => { pressed = true; };
  const up = () => { pressed = false; if (pending) setTimeout(flush); };
  document.addEventListener('pointerdown', down, true);
  document.addEventListener('pointerup', up, true);
  document.addEventListener('pointercancel', up, true);

  function refresh() { pending = true; if (!pressed) flush(); }
  function flush() {
    if (!pending || !live) return;
    pending = false;
    const w = world();
    if (state.brush && !w.byId.get(state.brush)) state.brush = null;
    if (!w.byId.get(state.frame)) state.frame = state.brush;
    if (state.spot && !w.zones.some((z) => z.id === state.spot)) { state.spot = null; state.layer = false; }
    if (!w.slots.some((s) => s.key === state.color)) state.color = w.slots[0]?.key;
    paintBar();
    tools.refresh();
    check.refresh();
    parts[state.tab].refresh();
    const tab = tabBtns[TABS.findIndex((t) => t.id === state.tab)];
    tabBar.style.width = `${tab.offsetWidth}px`;
    tabBar.style.transform = `translateX(${tab.offsetLeft}px)`;
  }
  const offChanged = app.events.on('changed', refresh);

  /* ---------- keys ---------- */

  let armed = null;
  function onKey(e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') { if (check.close()) e.preventDefault(); return; }
    if (k === 'delete' || k === 'backspace') {
      const s = world().byId.get(state.brush); if (!s) return;
      e.preventDefault();
      const why = b.lockReason(s.id);
      if (why) { b.toast(why); return; }
      if (armed?.id === s.id && Date.now() - armed.at < ARM_MS) { armed = null; b.deleteSprite(s.id); return; }
      armed = { id: s.id, at: Date.now() };
      b.toast(`Press Delete again to delete ${s.name}.`);
      return;
    }
    const tool = { b: 'paint', e: 'erase', f: 'fill' }[k];
    if (tool) b.set({ tool });
    else if (k === 'g') b.set({ grid: !state.grid });
    else if (k === 's') b.setLayer(!state.layer);
  }
  document.addEventListener('keydown', onKey);

  /* ---------- start ---------- */

  showTab('library');
  dispatchEvent(new Event('resize'));          /* the shell fits the world into the room the rail and panel leave */
  done.focus();

  return {
    unmount() {
      live = false;
      offChanged();
      tools.detach(); check.detach();
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('pointerup', up, true);
      document.removeEventListener('pointercancel', up, true);
      bar.remove(); tools.el.remove(); panel.remove(); narrow.remove();
    },
    draw() {
      const t = performance.now() / 1000;
      app.renderer.draw(world(), null, { editing: true, grid: state.grid, spots: state.layer || state.tab === 'spots' ? 'strong' : 'faint', hover: state.hover, t });
      if (state.tab === 'sprite') parts.sprite.tick(t);
    },
  };
}
