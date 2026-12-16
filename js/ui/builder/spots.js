// The spots tab: cat spots, a second layer of named areas the cat reads (nap here, hide here, play here). Create,
// pick (which turns the spots layer on so the rail tools paint it), rename, recolour, tag, clear and delete.

import { el, button, section, note, twoStep } from '../sheet.js';
import { addZone, renameZone, setZoneColor, setZoneTags, clearZone, deleteZone, zoneById, zoneCells } from '../../world/edit.js';
import { MAX_ZONES } from '../../world/format.js';
import { rebuild, textField, FULL } from './kit.js';

const QUICK = [{ tag: 'nap', label: 'Naps here' }, { tag: 'hide', label: 'Hides here' }, { tag: 'toy', label: 'Plays here' }];

/**
 * @param {Object} b the builder context
 * @returns {{el:HTMLElement, refresh():void}}
 */
export function createSpots(b) {
  const { app } = b, root = el('div', { class: 'b-panel__body' });
  let picking = false;

  function row(w, z) {
    const n = zoneCells(w, z.id);
    return el('li', { class: 'rows__item' }, el('button', { type: 'button', class: 'row__main b-spot', 'aria-pressed': String(z.id === b.state.spot),
      'data-k': `spot-${z.id}`, onclick: () => b.setSpot(z.id) },
      el('span', { class: 'b-spot__dot', style: `background:${z.color}`, 'aria-hidden': 'true' }),
      el('span', { class: 'row__text' },
        el('span', { class: 'row__name', text: z.name }),
        el('span', { class: 'label', text: [`${n} ${n === 1 ? 'tile' : 'tiles'}`, ...z.tags].join(' · ') }))));
  }

  function editor(w, z) {
    const cat = w.meta.catName, colourId = `spot-colour-${z.id}`;
    const colour = el('input', { type: 'color', class: 'b-colour', id: colourId, value: z.color, 'data-k': 'spot-colour' });
    colour.addEventListener('input', () => {
      if (!picking) { app.history.push(app.world); picking = true; }
      setZoneColor(app.world, z.id, colour.value);
    });
    colour.addEventListener('change', () => { if (picking) { picking = false; app.changed(); } });
    const quick = el('div', { class: 'row row--wrap', role: 'group', 'aria-label': `What ${cat} does here` }, QUICK.map((q) =>
      el('button', { type: 'button', class: 'btn btn--secondary btn--sm b-toggle', 'aria-pressed': String(z.tags.includes(q.tag)), 'data-k': `tag-${q.tag}`,
        onclick: () => app.edit((world) => {
          const t = zoneById(world, z.id).tags;
          setZoneTags(world, z.id, t.includes(q.tag) ? t.filter((x) => x !== q.tag) : [...t, q.tag]);
        }) }, `${cat} ${q.label.toLowerCase()}`)));
    return section(`This spot`,
      textField('Name', z.name, (v) => { const id = app.edit((world) => renameZone(world, z.id, v)); if (id) b.setSpot(id); }, { k: 'spot-name', max: 32 }),
      el('div', { class: 'row b-colour__row' }, colour, el('label', { for: colourId, text: 'Colour on the map' })),
      quick,
      el('div', { class: 'row row--wrap' },
        button('Clear its tiles', () => app.edit((world) => clearZone(world, z.id)), 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'spot-clear' }),
        Object.assign(twoStep('Delete this spot', 'Delete for good', () => { app.edit((world) => deleteZone(world, z.id)); b.setSpot(null); }),
          { className: 'btn btn--secondary btn--sm' })));
  }

  function refresh() {
    const w = app.world, z = zoneById(w, b.state.spot);
    const add = () => {
      if (w.zones.length >= MAX_ZONES) return b.toast(FULL.zones);
      const made = app.edit((world) => addZone(world));
      if (made) b.setSpot(made.id);
    };
    rebuild(root, [
      section(`Cat spots · ${w.zones.length}`,
        note(`Areas ${w.meta.catName} knows by name. Pick one, then paint it with the tools on the left.`),
        w.zones.length ? el('ul', { class: 'rows' }, w.zones.map((zn) => row(w, zn))) : null,
        el('div', { class: 'row' }, button('Add a cat spot', add, 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'spot-new' }))),
      z ? editor(w, z) : null,
    ]);
  }

  return { el: root, refresh };
}
