// The colours tab: this world's palettes (switch, new, rename, delete while one stays) and its colour slots (change
// a colour in the active palette, add one, remove one unless the engine says why it has to stay).

import { el, button, section, twoStep } from '../sheet.js';
import { glyphSvg } from '../glyph.js';
import { activePalette, activeHex, addSlot, slotLock, removeSlot, setSlotColor, spritesUsing, usePalette, duplicatePalette,
  renamePalette, deletePalette } from '../../world/palette.js';
import { MAX_PALETTES } from '../../world/format.js';
import { rebuild, textField, FULL } from './kit.js';

const STRIP = 8;

/** Why a slot stays, in a sentence. */
function lockText(world, key, why) {
  if (why === 'background') return 'The background colour stays.';
  if (why === 'cat') return `${world.meta.catName}'s coat uses this colour, so it stays.`;
  if (why === 'last') return 'One colour has to stay.';
  const names = spritesUsing(world, key).filter((s) => !s.hidden).map((s) => s.name);
  const list = names.length > 2 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(' and ') || 'a frame or pose';
  return `${list} ${names.length === 1 ? 'uses' : 'use'} this colour. Repaint those pixels first.`;
}

/**
 * @param {Object} b the builder context
 * @returns {{el:HTMLElement, refresh():void}}
 */
export function createColours(b) {
  const { app } = b, root = el('div', { class: 'b-panel__body' });
  let picking = false;                         /* one undo step for one visit to the colour picker */

  function slotRow(w, slot, hex) {
    const id = `slot-${slot.key}`;
    const input = el('input', { type: 'color', class: 'b-colour', id, value: hex[slot.key] || '#000000', 'data-k': id });
    input.addEventListener('input', () => {
      if (!picking) { app.history.push(app.world); picking = true; }
      setSlotColor(app.world, slot.key, input.value);
      app.renderer.invalidate();
    });
    input.addEventListener('change', () => { if (picking) { picking = false; app.changed(); } });
    const remove = el('button', { type: 'button', class: 'icon-btn', 'aria-label': `Remove ${slot.name}`, 'data-k': `rm-${slot.key}`,
      onclick: () => {
        const why = slotLock(app.world, slot.key);
        if (why) b.toast(lockText(app.world, slot.key, why));
        else app.edit((world) => removeSlot(world, slot.key));
      } }, el('span', { class: 'glyph', 'aria-hidden': 'true' }, glyphSvg('close')));
    return el('li', { class: 'rows__item b-slot' },
      input,
      el('label', { class: 'b-slot__name', for: id, text: slot.name }),
      el('span', { class: 'label', text: (hex[slot.key] || '').toUpperCase() }),
      remove);
  }

  function paletteRow(w, p) {
    const keys = w.slots.map((s) => s.key).slice(0, STRIP);
    return el('li', { class: 'rows__item' }, el('button', { type: 'button', class: 'row__main b-pal', 'aria-pressed': String(p.id === w.activePalette),
      'data-k': `pal-${p.id}`, onclick: () => app.edit((world) => usePalette(world, p.id)) },
      el('span', { class: 'b-pal__strip', 'aria-hidden': 'true' }, keys.map((k) => el('span', { style: `background:${p.hex[k] || '#ff00ff'}` }))),
      el('span', { class: 'row__name', text: p.name })));
  }

  function refresh() {
    const w = app.world, act = activePalette(w), hex = activeHex(w);
    const newPal = () => {
      if (w.palettes.length >= MAX_PALETTES) return b.toast(FULL.palettes);
      app.edit((world) => duplicatePalette(world));
    };
    const addColour = () => {
      const key = app.edit((world) => addSlot(world, b.state.color));
      if (!key) b.toast(FULL.slots); else b.set({ color: key, pen: 'pencil' });
    };
    const del = w.palettes.length > 1
      ? Object.assign(twoStep('Delete this palette', 'Delete for good', () => app.edit((world) => deletePalette(world, act.id))), { className: 'btn btn--secondary btn--sm' })
      : button('Delete this palette', () => b.toast('One palette has to stay.'), 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'pal-del' });
    rebuild(root, [
      section(`Palettes · ${w.palettes.length}`,
        el('ul', { class: 'rows' }, w.palettes.map((p) => paletteRow(w, p))),
        textField('Name of this palette', act.name, (v) => app.edit((world) => renamePalette(world, act.id, v)), { k: 'pal-name' }),
        el('div', { class: 'row row--wrap' },
          button('Copy this palette', newPal, 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'pal-new' }), del)),
      section(`Colours · ${w.slots.length}`,
        el('ul', { class: 'rows' }, w.slots.map((s) => slotRow(w, s, hex))),
        el('div', { class: 'row' }, button('Add a colour', addColour, 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'slot-add' }))),
    ]);
  }

  return { el: root, refresh };
}
