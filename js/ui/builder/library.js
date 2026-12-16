// The library tab: every visible element, grouped (Creatures, Home, Water, Trees and rocks, Plants). A click picks it
// as the paint brush; a double click or Enter opens it in Sprite. Drag one onto the map to place it (a mouse after
// 5 px, a finger after holding 230 ms).

import { el, button, section } from '../sheet.js';
import { GROUPS, groupOf, roleOf, ROLES } from '../../world/roles.js';
import { MAX_SPRITES } from '../../world/format.js';
import { thumb, rebuild } from './kit.js';

const DRAG_PX = 5, HOLD_MS = 230;
const roleLabel = (world, s) => ROLES.find((r) => r.id === roleOf(world, s))?.label || '';

/**
 * @param {Object} b the builder context
 * @param {{drop(cx:number, cy:number, id:string):void, cellAt(cx:number, cy:number):Object|null}} tools
 * @returns {{el:HTMLElement, refresh():void}}
 */
export function createLibrary(b, tools) {
  const root = el('div', { class: 'b-panel__body' });
  let drag = null;

  /* ---------- dragging an element onto the map ---------- */

  function startDrag(d) {
    d.on = true;
    d.ghost = thumb(b.app.world, d.id, 40);
    d.ghost.classList.add('b-ghost');
    document.body.append(d.ghost);
    document.body.classList.add('is-dragging');
  }
  function moveGhost(d, e) {
    d.ghost.style.transform = `translate(${e.clientX - 20}px, ${e.clientY - 20}px)`;
    b.hover(tools.cellAt(e.clientX, e.clientY));
  }
  /** A press on a tile: becomes a drag after DRAG_PX (mouse) or HOLD_MS (touch); followed on the document. */
  function press(e, id, t) {
    if (e.button > 0) return;
    const d = drag = { id, x: e.clientX, y: e.clientY, on: false, touch: e.pointerType !== 'mouse', pointer: e.pointerId };
    const move = (ev) => {
      if (ev.pointerId !== d.pointer) return;
      if (!d.on) {
        if (Math.hypot(ev.clientX - d.x, ev.clientY - d.y) <= DRAG_PX) return;
        if (d.touch) { stop(ev, false); return; }                /* a finger that moves before the hold scrolls */
        startDrag(d);
      }
      moveGhost(d, ev);
    };
    const up = (ev) => { if (ev.pointerId === d.pointer) stop(ev, ev.type === 'pointerup'); };
    const offs = ['pointermove', 'pointerup', 'pointercancel'].map((type) => {
      const fn = type === 'pointermove' ? move : up;
      document.addEventListener(type, fn);
      return () => document.removeEventListener(type, fn);
    });
    function stop(ev, dropIt) {
      offs.forEach((off) => off());
      clearTimeout(d.timer);
      drag = null;
      if (!d.on) return;
      d.ghost.remove();
      document.body.classList.remove('is-dragging');
      b.hover(null);
      if (dropIt) tools.drop(ev.clientX, ev.clientY, d.id);
      t.dataset.dragged = '1';                                 /* the click that may follow a drag is not a pick */
      setTimeout(() => { delete t.dataset.dragged; });
    }
    if (d.touch) d.timer = setTimeout(() => { startDrag(d); moveGhost(d, { clientX: d.x, clientY: d.y }); }, HOLD_MS);
  }
  const blockScroll = (e) => { if (drag?.on) e.preventDefault(); };
  root.addEventListener('touchmove', blockScroll, { passive: false });

  function tile(world, s) {
    const label = `${s.name}, ${roleLabel(world, s)}`;
    const t = el('button', { type: 'button', class: 'b-tile', 'aria-pressed': String(b.state.brush === s.id), 'aria-label': label,
      title: s.name, 'data-k': `lib-${s.id}` }, thumb(world, s.id, 32));
    t.addEventListener('click', () => {
      if (t.dataset.dragged) { delete t.dataset.dragged; return; }
      b.select(s.id);
    });
    t.addEventListener('dblclick', () => b.openSprite(s.id));
    t.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); b.openSprite(s.id); } });
    t.addEventListener('pointerdown', (e) => press(e, s.id, t));
    return t;
  }

  function refresh() {
    const world = b.app.world, shown = world.sprites.filter((s) => !s.hidden);
    const sel = world.byId.get(b.state.brush);
    const head = el('div', { class: 'b-lib__head' },
      el('p', { class: 'b-lib__picked' }, sel
        ? [el('span', { class: 'b-lib__name', text: sel.name }), el('span', { class: 'label', text: roleLabel(world, sel) })]
        : el('span', { class: 'note', text: 'Pick an element to paint with, or drag one onto the map.' })),
      el('div', { class: 'row' },
        button('Draw a new element', () => b.newSprite(), 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'lib-new' }),
        el('span', { class: 'label b-lib__count', text: `${world.sprites.length} / ${MAX_SPRITES}`, title: 'Elements in this world, frames and poses included' })));
    const groups = GROUPS.map((g) => {
      const list = shown.filter((s) => groupOf(s) === g);
      return list.length ? section(g, el('div', { class: 'b-tiles', role: 'group', 'aria-label': g }, list.map((s) => tile(world, s)))) : null;
    });
    rebuild(root, [head, ...groups]);
  }

  return { el: root, refresh };
}
