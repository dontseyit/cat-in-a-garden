// The sprite tab: the 8×8 pixel editor (pencil, eraser, eyedropper, flip, shift with wrap, clear), the frames strip
// with a moving preview, the cat's poses strip with walk steps, the element's name and its role (with creature
// options and free tags), and new / duplicate / delete.

import { el, button, section, segmented, note, twoStep } from '../sheet.js';
import { ROLES, roleOf, applyRole } from '../../world/roles.js';
import { MOVE_TAGS, HABITAT_TAGS, CREATURE_TAGS, hasTag, habitatOf, moveOf } from '../../world/query.js';
import { setPixel, flipH, flipV, shiftPixels, clearPixels, renameSprite, animOwner, framesOf, addFrame, deleteFrame,
  catPoseList, addWalkStep, deleteWalkStep, catUses, roomFor } from '../../world/edit.js';
import { cleanTags, T, MAX_FRAMES, MAX_WALK } from '../../world/format.js';
import { activeHex } from '../../world/palette.js';
import { lineCells } from '../../core/grid.js';
import { FRAME_S } from '../../render/renderer.js';
import { bakePixels } from '../../render/bake.js';
import { thumb, rebuild, named, textField, inkier, FULL } from './kit.js';

const PX = 36;                                    /* css px per pixel: 8 × 36 = 288 */
const ROLE_TAGS = new Set([...ROLES.flatMap((r) => r.tags), ...CREATURE_TAGS]);
const MOVE_WORD = { fly: 'Flies', hop: 'Hops', walk: 'Walks' };
const HABITAT_WORD = { '': 'Any', pond: 'Water', flowers: 'Flowers', woods: 'Trees' };

/**
 * @param {Object} b the builder context
 * @returns {{el:HTMLElement, refresh():void, tick(t:number):void}}
 */
export function createSprite(b) {
  const { app } = b, root = el('div', { class: 'b-panel__body' });
  const dpr = Math.max(1, Math.round(devicePixelRatio || 1));
  const grid = el('canvas', { class: 'b-pixels', width: T * PX * dpr, height: T * PX * dpr, tabindex: '0', role: 'img', 'data-k': 'pixels' });
  grid.style.width = grid.style.height = `${T * PX}px`;
  const preview = el('canvas', { class: 'b-thumb b-preview', width: 8, height: 8, 'aria-hidden': 'true' });
  let cursor = { x: 0, y: 0 }, stroke = null, shown = '';

  const world = () => app.world;
  const editing = () => world().byId.get(b.state.frame) || world().byId.get(b.state.brush) || null;

  /* ---------- the pixel grid ---------- */

  function paintGrid() {
    const s = editing(), x = grid.getContext('2d'), P = PX * dpr, hex = activeHex(world());
    const ground = hex[world().background] || '#F7F5F0', check = inkier(ground, 0.07);
    x.clearRect(0, 0, grid.width, grid.height);
    for (let i = 0; i < T * T; i++) {
      const px = i % T, py = (i / T) | 0, k = s?.px[i];
      if (k && hex[k]) { x.fillStyle = hex[k]; x.fillRect(px * P, py * P, P, P); continue; }
      const h = P / 2;                                        /* transparent: the world's ground with a quiet check */
      x.fillStyle = ground; x.fillRect(px * P, py * P, P, P);
      x.fillStyle = check; x.fillRect(px * P, py * P, h, h); x.fillRect(px * P + h, py * P + h, h, h);
    }
    x.strokeStyle = 'rgba(28,27,25,0.14)'; x.lineWidth = 1; x.beginPath();
    for (let n = 1; n < T; n++) { const v = n * P + 0.5; x.moveTo(v, 0); x.lineTo(v, T * P); x.moveTo(0, v); x.lineTo(T * P, v); }
    x.stroke();
    if (document.activeElement === grid) {
      x.strokeStyle = '#F2C230'; x.lineWidth = 3 * dpr;
      x.strokeRect(cursor.x * P + 1.5 * dpr, cursor.y * P + 1.5 * dpr, P - 3 * dpr, P - 3 * dpr);
    }
    grid.setAttribute('aria-label', s ? `Pixels of ${s.name}. Arrow keys move, Space draws with the ${b.state.pen}.` : 'Pixels');
  }

  const valueFor = () => (b.state.pen === 'pencil' ? b.state.color : null);
  /** Use the pen on pixel i. Returns true when a pixel changed. */
  function usePen(i, push) {
    const s = editing(); if (!s) return false;
    if (b.state.pen === 'picker') {
      const k = s.px[i];
      b.set(k ? { color: k, pen: 'pencil' } : { pen: 'eraser' });
      return false;
    }
    if (s.px[i] === valueFor()) return false;
    push();
    setPixel(s, i, valueFor());
    app.renderer.invalidate();
    paintGrid();
    return true;
  }
  const pixelAt = (e) => {
    const r = grid.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * T), y = Math.floor((e.clientY - r.top) / r.height * T);
    return x >= 0 && y >= 0 && x < T && y < T ? { x, y } : null;
  };
  grid.addEventListener('pointerdown', (e) => {
    const p = pixelAt(e); if (!p || e.button > 0) return;
    grid.setPointerCapture(e.pointerId);
    stroke = { id: e.pointerId, last: p, pushed: false };
    usePen(p.y * T + p.x, pushOnce);
  });
  grid.addEventListener('pointermove', (e) => {
    if (!stroke || stroke.id !== e.pointerId) return;
    const p = pixelAt(e); if (!p) return;
    lineCells(stroke.last.x, stroke.last.y, p.x, p.y).slice(1).forEach(([x, y]) => usePen(y * T + x, pushOnce));
    stroke.last = p;
  });
  const endStroke = (e) => { if (stroke?.id !== e.pointerId) return; const pushed = stroke.pushed; stroke = null; if (pushed) app.changed(); };
  grid.addEventListener('pointerup', endStroke);
  grid.addEventListener('pointercancel', endStroke);
  function pushOnce() { if (!stroke.pushed) { app.history.push(world()); stroke.pushed = true; } }

  grid.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) { e.preventDefault(); cursor = { x: (cursor.x + d[0] + T) % T, y: (cursor.y + d[1] + T) % T }; paintGrid(); return; }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      let pushed = false;
      usePen(cursor.y * T + cursor.x, () => { if (!pushed) { app.history.push(world()); pushed = true; } });
      if (pushed) app.changed();
    }
  });
  grid.addEventListener('focus', paintGrid);
  grid.addEventListener('blur', paintGrid);

  /* ---------- parts of the tab ---------- */

  const editPx = (fn) => () => { const s = editing(); if (s) app.edit(() => fn(s)); };

  function penPart(w) {
    const hex = activeHex(w);
    const swatches = el('div', { class: 'b-swatches', role: 'group', 'aria-label': 'Colours' }, w.slots.map((slot) =>
      el('button', { type: 'button', class: 'b-swatch', 'aria-label': slot.name, title: slot.name, 'data-k': `sw-${slot.key}`,
        'aria-pressed': String(b.state.pen === 'pencil' && b.state.color === slot.key), style: `--c:${hex[slot.key] || '#000'}`,
        onclick: () => b.set({ color: slot.key, pen: 'pencil' }) })));
    const shift = (dx, dy, label, ch) => el('button', { type: 'button', class: 'btn btn--secondary btn--sm btn--square', 'aria-label': label, 'data-k': `sh-${label}`,
      onclick: editPx((s) => shiftPixels(s, dx, dy)) }, ch);
    const pen = segmented('Pen', [{ value: 'pencil', label: 'Pencil' }, { value: 'eraser', label: 'Eraser' }, { value: 'picker', label: 'Picker' }],
        b.state.pen, (v) => b.set({ pen: v }));
    pen.querySelector('legend').classList.add('sr-only');
    return [
      pen,
      swatches,
      el('div', { class: 'b-pixels__wrap' }, grid),
      el('div', { class: 'row row--wrap' },
        button('Flip sideways', editPx(flipH), 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'flip-h' }),
        button('Flip upside down', editPx(flipV), 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'flip-v' }),
        button('Clear pixels', editPx(clearPixels), 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'clear-px' })),
      el('div', { class: 'row b-shift' }, el('span', { class: 'label', text: 'Shift' }),
        shift(-1, 0, 'Shift left', '←'), shift(1, 0, 'Shift right', '→'), shift(0, -1, 'Shift up', '↑'), shift(0, 1, 'Shift down', '↓')),
    ];
  }

  function strip(w, items, label) {
    return el('div', { class: 'b-tiles b-tiles--strip', role: 'group', 'aria-label': label }, items.map((it) =>
      el('button', { type: 'button', class: 'b-tile', 'aria-pressed': String(it.id === b.state.frame), 'aria-label': it.label, title: it.label,
        'data-k': `fr-${it.id}`, onclick: () => b.set({ frame: it.id }) }, thumb(w, it.id, 32))));
  }

  function framesPart(w, owner) {
    const ids = framesOf(w, owner), cur = b.state.frame;
    const add = () => {
      if (!roomFor(w)) return b.toast(FULL.sprites);
      if (ids.length >= MAX_FRAMES) return b.toast(FULL.frames);
      const id = app.edit((world) => addFrame(world, ids.includes(cur) ? cur : owner.id));
      if (id) b.set({ frame: id });
    };
    const del = () => { if (cur !== owner.id && ids.includes(cur)) { app.edit((world) => deleteFrame(world, cur)); b.set({ frame: owner.id }); } };
    return section(`Frames · ${ids.length}`,
      el('div', { class: 'row b-frames' }, preview, strip(w, ids.map((id, i) => ({ id, label: `Frame ${i + 1}` })), 'Frames')),
      el('div', { class: 'row' },
        button('Add a frame', add, 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'fr-add' }),
        button('Delete this frame', del, 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'fr-del', disabled: cur === owner.id || !ids.includes(cur) })));
  }

  function posesPart(w) {
    const poses = catPoseList(w), cur = poses.find((p) => p.id === b.state.frame), walk = Array.isArray(w.cat?.walk) ? w.cat.walk : [];
    const add = () => {
      if (!roomFor(w)) return b.toast(FULL.sprites);
      if (walk.length >= MAX_WALK) return b.toast(FULL.walk);
      const id = app.edit((world) => addWalkStep(world, b.state.frame));
      if (id) b.set({ frame: id });
    };
    const del = () => { const id = b.state.frame; app.edit((world) => deleteWalkStep(world, id)); b.set({ frame: b.state.brush }); };
    return section(`Poses · ${cur ? cur.label : 'Sit'}`,
      el('div', { class: 'row b-frames' }, preview, strip(w, poses, 'Poses')),
      el('div', { class: 'row' },
        button('Add a walk step', add, 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'walk-add' }),
        button('Remove this step', del, 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'walk-del', disabled: !walk.includes(b.state.frame) || walk.length < 2 })));
  }

  function rolePart(w, s) {
    const cat = w.meta.catName, role = roleOf(w, s);
    if (s.actor === 'cat' || catUses(w, s.id)) {
      return section('Role', el('p', { class: 'b-role__name', text: 'The cat' }), note(`There is one ${cat}. Paint it on the map to move ${cat}.`));
    }
    const id = `role-${s.id}`;
    const pick = el('select', { class: 'field b-select', id, 'data-k': 'role' }, ROLES.filter((r) => r.selectable).map((r) =>
      el('option', { value: r.id, selected: r.id === role, text: r.label })));
    pick.addEventListener('change', () => app.edit((world) => applyRole(world, world.byId.get(s.id), pick.value)));
    const about = ROLES.find((r) => r.id === role)?.about || '';
    const parts = [el('label', { class: 'label sr-only', for: id, text: 'Role' }), pick, note(named(about, cat))];
    if (role === 'creature') {
      const set = (opts) => app.edit((world) => applyRole(world, world.byId.get(s.id), 'creature', opts));
      parts.push(
        segmented('Moves', MOVE_TAGS.map((m) => ({ value: m, label: MOVE_WORD[m] })), moveOf(s), (v) => set({ move: v })),
        segmented('Lives near', ['', ...HABITAT_TAGS].map((h) => ({ value: h, label: HABITAT_WORD[h] })), habitatOf(s) || '', (v) => set({ habitat: v || null })),
        el('label', { class: 'b-tick' },
          el('input', { type: 'checkbox', checked: hasTag(s, 'scary'), 'data-k': 'scary', onchange: (e) => set({ scary: e.target.checked }) }),
          el('span', { text: `Scares ${cat}` })));
    }
    const free = (s.tags || []).filter((t) => !ROLE_TAGS.has(t));
    const tags = textField('Free tags, separated by commas', free.join(', '), (v) => app.edit((world) => {
      const o = world.byId.get(s.id);
      o.tags = cleanTags([...v.split(','), ...o.tags.filter((t) => ROLE_TAGS.has(t))]);
    }), { k: 'tags', max: 200 });
    parts.push(el('details', { class: 'b-more', open: free.length > 0 || undefined },
      el('summary', { class: 'label', text: 'More tags' }), tags, note('Extra words kept with this element. The role adds its own.')));
    return section('Role', ...parts);
  }

  function managePart(w, s) {
    return section('Element', el('div', { class: 'row row--wrap' },
      button('Draw a new element', () => b.newSprite(), 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'new' }),
      button('Copy this element', () => b.duplicate(s.id), 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'dup' }),
      b.lockReason(s.id)
        ? button('Delete this element', () => b.toast(b.lockReason(s.id)), 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'del' })
        : Object.assign(twoStep('Delete this element', 'Delete for good', () => b.deleteSprite(s.id)), { className: 'btn btn--secondary btn--sm' })));
  }

  function refresh() {
    const w = world(), s = w.byId.get(b.state.brush);
    if (!s) {
      rebuild(root, [note('Pick an element in the library to draw it, or start a new one.'),
        button('Draw a new element', () => b.newSprite(), 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'new' })]);
      return;
    }
    const owner = animOwner(w, s), isCat = s.actor === 'cat' || catUses(w, s.id);
    const name = textField('Name', s.name, (v) => {
      const got = app.edit((world) => renameSprite(world, s.id, v));
      if (got !== v.trim() && v.trim()) b.toast(`That name is taken, so this one is ${got}.`);
    }, { k: 'name' });
    rebuild(root, [
      el('div', { class: 'b-sprite__head' }, thumb(w, s.id, 48), name),
      section('Pixels', ...penPart(w)),
      isCat ? posesPart(w) : framesPart(w, owner),
      rolePart(w, s),
      managePart(w, s),
    ]);
    shown = ''; paintGrid();
  }

  /** Keep the preview moving through the frames (or the walk steps) at the world's pace. */
  function tick(t) {
    const w = world(), s = w.byId.get(b.state.brush); if (!s || !preview.isConnected) return;
    const cat = s.actor === 'cat' || catUses(w, s.id);
    const ids = cat ? (Array.isArray(w.cat?.walk) && w.cat.walk.includes(b.state.frame) ? w.cat.walk : [b.state.frame]) : framesOf(w, animOwner(w, s));
    const id = ids[Math.floor(t / FRAME_S) % ids.length], key = `${id}|${w.activePalette}`;
    if (key === shown) return;
    shown = key;
    const x = preview.getContext('2d'), f = w.byId.get(id);
    preview.style.background = activeHex(w)[w.background] || '';
    x.clearRect(0, 0, 8, 8);
    if (f) x.drawImage(bakePixels(f.px, activeHex(w)), 0, 0);
  }
  preview.style.width = preview.style.height = '44px';

  return { el: root, refresh, tick, paint: paintGrid };
}
