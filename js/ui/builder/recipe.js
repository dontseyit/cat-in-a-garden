// The recipe tab: what grows where when the world is regrown. Per part (water, forest, groves, flowers, grass,
// specks, rocks, home, food) the elements it picks, how much and how clumped; how many creatures; a reset to the
// closest starter recipe; and a plain summary with warnings.

import { el, button, section, note, twoStep } from '../sheet.js';
import { GEN_ROLES, MAX_PICKS, CREATURES_MAX, SCARY_MAX, clusterWord, effectiveShares, roleIds, recipeEmpty, starterRecipe,
  creatureIds, scaryIds } from '../../world/generator.js';
import { toggleRecipePick } from '../../world/edit.js';
import { roleOf } from '../../world/roles.js';
import { rebuild, thumb, FULL } from './kit.js';

/** Which roles fit each recipe part (picked elements always show, whatever their role). */
const FITS = {
  water: ['water'],
  edge: ['obstacle', 'cover'], grove: ['obstacle', 'cover'],
  rock: ['obstacle', 'cover', 'plant', 'toy'],
  flower: ['plant', 'toy', 'ground'], grass: ['plant', 'toy', 'ground'], speck: ['ground', 'plant', 'toy'],
  home: ['home', 'bed'], food: ['food'],
};

/**
 * @param {Object} b the builder context
 * @returns {{el:HTMLElement, refresh():void}}
 */
export function createRecipe(b) {
  const { app } = b, root = el('div', { class: 'b-panel__body' });
  const setRecipe = (fn) => app.edit((world) => fn(world.recipe));

  function slider(label, k, value, max, word, commit) {
    const id = `rc-${k}`;
    const out = el('span', { class: 'label b-range__val', text: word(value) });
    const input = el('input', { type: 'range', class: 'b-range', id, min: 0, max, step: 1, value, 'data-k': id });
    input.addEventListener('input', () => { out.textContent = word(+input.value); });
    input.addEventListener('change', () => commit(+input.value));
    return el('div', { class: 'b-range__row' }, el('label', { class: 'label', for: id, text: label }), out, input);
  }

  function stepper(label, k, value, max, commit) {
    const go = (d) => { const v = Math.max(0, Math.min(max, value + d)); if (v !== value) commit(v); };
    return el('div', { class: 'stepper' }, el('span', { class: 'label', text: label }), el('div', { class: 'stepper__row' },
      el('button', { type: 'button', class: 'btn btn--secondary btn--sm btn--square', 'aria-label': `Fewer: ${label}`, 'data-k': `${k}-`, disabled: value <= 0, onclick: () => go(-1) }, '−'),
      el('span', { class: 'label stepper__num', 'aria-live': 'polite', text: String(value) }),
      el('button', { type: 'button', class: 'btn btn--secondary btn--sm btn--square', 'aria-label': `More: ${label}`, 'data-k': `${k}+`, disabled: value >= max, onclick: () => go(1) }, '+')));
  }

  function picks(w, role) {
    const list = w.recipe[role.key] || [];
    const shown = w.sprites.filter((s) => !s.hidden && !s.actor && (list.includes(s.id) || FITS[role.key].includes(roleOf(w, s))));
    if (!shown.length) return note('No element has a role that fits. Give one a fitting role in Sprite.');
    return el('div', { class: 'b-tiles', role: 'group', 'aria-label': `Elements for ${role.name}` }, shown.map((s) =>
      el('button', { type: 'button', class: 'b-tile', 'aria-pressed': String(list.includes(s.id)), 'aria-label': s.name, title: s.name,
        'data-k': `pk-${role.key}-${s.id}`,
        onclick: () => {
          if (!list.includes(s.id) && list.length >= MAX_PICKS) return b.toast(FULL.picks);
          app.edit((world) => toggleRecipePick(world, role.key, s.id));
        } }, thumb(w, s.id, 28))));
  }

  /** A plain reading of the recipe, and what will surprise the player. */
  function summary(w) {
    const { share, scaled } = effectiveShares(w), r = w.recipe, out = [], warn = [];
    GEN_ROLES.filter((g) => g.area).forEach((g) => {
      const has = roleIds(w, g.key).length;
      if (has && share[g.key] > 0) out.push(`${g.name} ${Math.round(share[g.key] * 100)}% of the ${g.area === 'map' ? 'map' : 'meadow'}, ${clusterWord(r.clustering[g.key]).toLowerCase()}.`);
      else if (!has && r.abundance[g.key] > 0) warn.push(`${g.name} has nothing picked, so none grows.`);
    });
    if (scaled.map) warn.push('Water, forest and groves ask for more than 90% of the map, so each gets a little less.');
    if (scaled.meadow) warn.push('The meadow parts ask for more than all of the meadow, so each gets a little less.');
    if (!roleIds(w, 'home').length) warn.push(`No home is picked, so ${w.meta.catName} has none after a regrow.`);
    if (!roleIds(w, 'food').length) warn.push('No food bowl is picked, so a regrow leaves none.');
    if (r.creatureCount && !creatureIds(w).length) warn.push('No element is a creature, so none appear.');
    if (r.scaryCount && !scaryIds(w).length) warn.push('No creature is scary, so none appear.');
    if (recipeEmpty(w)) warn.unshift('Nothing is picked, so a regrow leaves bare ground with only the cat and creatures.');
    return section('Summary',
      out.length ? el('ul', { class: 'b-list' }, out.map((t) => el('li', { text: t }))) : null,
      warn.length ? el('ul', { class: 'b-list b-list--warn' }, warn.map((t) => el('li', { text: t }))) : note('No warnings.'));
  }

  function refresh() {
    const w = app.world, r = w.recipe;
    const parts = GEN_ROLES.map((g) => section(g.name, note(g.hint), picks(w, g), g.area ? [
      slider('How much', `${g.key}-ab`, r.abundance[g.key], g.max, (v) => `${v}%`, (v) => setRecipe((rc) => { rc.abundance[g.key] = v; })),
      slider('Spread', `${g.key}-cl`, r.clustering[g.key], 100, clusterWord, (v) => setRecipe((rc) => { rc.clustering[g.key] = v; })),
    ] : null));
    rebuild(root, [
      summary(w),
      el('div', { class: 'row row--wrap' },
        button('Regrow the world', () => b.regrow(), 'secondary', { class: 'btn btn--secondary btn--sm', 'data-k': 'rc-regrow' }),
        Object.assign(twoStep('Reset the recipe', 'Reset for good', () => app.edit((world) => { world.recipe = starterRecipe(world); })),
          { className: 'btn btn--secondary btn--sm' })),
      ...parts,
      section('Creatures',
        stepper('Creatures', 'cr', r.creatureCount, CREATURES_MAX, (v) => setRecipe((rc) => { rc.creatureCount = v; })),
        stepper('Scary creatures', 'sc', r.scaryCount, SCARY_MAX, (v) => setRecipe((rc) => { rc.scaryCount = v; }))),
    ]);
  }

  return { el: root, refresh };
}
