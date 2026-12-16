// The Change sheet: ready-made choices. Pick the cat (Kedi, Tama, Milo) and rename it; regrow this world with
// three plain knobs and a creature count; grow a new world from a preset; switch palettes.

import { catChoices, setCat, CATS } from '../../world/cats.js';
import { renameCat, regrow } from '../../world/edit.js';
import { nudgeRecipe, CREATURES_MAX } from '../../world/generator.js';
import { usePalette } from '../../world/palette.js';
import { line } from '../../content/lines.js';
import { el, button, section, note, segmented, preview } from '../sheet.js';
import { PRESETS } from './worlds.js';

const KNOB = [{ value: '-1', label: 'Less' }, { value: '0', label: 'As is' }, { value: '1', label: 'More' }];

/** The library portrait of a cat (sit pose in its coat), 6× a pixel. */
function portrait(id) {
  const c = CATS[id], S = 6, cv = el('canvas', { class: 'portrait', width: 8 * S, height: 8 * S, 'aria-hidden': 'true' });
  const x = cv.getContext('2d');
  c.poses.sit.forEach((row, ry) => [...row].forEach((ch, rx) => { if (c.coat[ch]) { x.fillStyle = c.coat[ch]; x.fillRect(rx * S, ry * S, S, S); } }));
  return cv;
}

function cats(app, rerender) {
  return section('Cat',
    el('div', { class: 'cats' }, catChoices(app.world).map((c) => el('button', {
      type: 'button', class: 'cat-pick', 'aria-pressed': String(c.here),
      onclick: () => {
        if (c.here) return;
        app.edit((w) => setCat(w, c.id));
        app.toast(`${app.world.meta.catName} lives in ${app.world.meta.name} now.`);
        rerender();
      },
    }, portrait(c.id), el('span', { class: 'cat-pick__name', text: c.name }), el('span', { class: 'label', text: c.words.join(' · ') })))),
    renameForm(app, rerender));
}

function renameForm(app, rerender) {
  const field = el('input', { class: 'field', id: 'change-cat-name', maxlength: 24, value: app.world.meta.catName, autocomplete: 'off' });
  return el('form', { class: 'rename', onsubmit: (e) => {
    e.preventDefault();
    const name = app.edit((w) => renameCat(w, field.value));
    app.toast(line('rename', { name }));
    rerender();
  } }, el('label', { class: 'label', for: field.id, text: 'Name' }),
  el('div', { class: 'row' }, field, el('button', { type: 'submit', class: 'btn btn--secondary btn--sm' }, 'Save the name')));
}

function regrowBlock(app) {
  const knobs = { water: 0, trees: 0, flowers: 0 };
  let creatures = app.world.recipe.creatureCount;
  const num = el('output', { class: 'label stepper__num', 'aria-live': 'polite', text: String(creatures) });
  const step = (d) => { creatures = Math.max(0, Math.min(CREATURES_MAX, creatures + d)); num.textContent = String(creatures); };
  const knob = (key, label) => segmented(label, KNOB, '0', (v) => { knobs[key] = Number(v); });
  return section('This world',
    note('Grows new ground from the same recipe. The cat, its bond and its spots stay.'),
    knob('water', 'Water'), knob('trees', 'Trees'), knob('flowers', 'Flowers'),
    el('div', { class: 'stepper', role: 'group', 'aria-label': 'Creatures' },
      el('span', { class: 'label seg__legend', text: 'Creatures' }),
      el('div', { class: 'stepper__row' },
        button('−', () => step(-1), 'secondary', { 'aria-label': 'Fewer creatures', class: 'btn btn--secondary btn--square' }),
        num,
        button('+', () => step(1), 'secondary', { 'aria-label': 'More creatures', class: 'btn btn--secondary btn--square' }))),
    button('Regrow this world', () => {
      app.edit((w) => {
        w.recipe = nudgeRecipe(w.recipe, knobs);
        w.recipe.creatureCount = creatures;
        regrow(w);
      });
      app.toast(`Grew new ground. ${/Mac|iP/.test(navigator.platform) ? 'Cmd' : 'Ctrl'}+Z undoes it.`);
    }, 'primary'));
}

function presets(app, ui) {
  let pick = '0';
  return section('New world',
    segmented('Start from', PRESETS, pick, (v) => { pick = v; }),
    button('Grow a new world', () => { try { app.growNew(Number(pick)); ui.close(); } catch (err) { app.toast(err.message); } }));
}

function palettes(app, rerender) {
  const w = app.world;
  return section('Palette',
    el('ul', { class: 'rows', role: 'list' }, w.palettes.map((p) => el('li', { class: 'rows__item' },
      el('button', { type: 'button', class: 'row__main', 'aria-pressed': String(p.id === w.activePalette),
        onclick: () => { if (p.id !== w.activePalette) { app.edit((x) => usePalette(x, p.id)); rerender(); } } },
      preview(w, app.sim.state, { palette: p.id }),
      el('span', { class: 'row__text' }, el('span', { class: 'row__name', text: p.name }),
        el('span', { class: 'label row__meta', text: p.id === w.activePalette ? 'In use' : 'Use this palette' })))))));
}

export default {
  title: 'Change',
  build(app, ui) {
    const root = el('div', { class: 'sheet__stack' });
    const render = () => root.replaceChildren(cats(app, render), regrowBlock(app), palettes(app, render), presets(app, ui));
    render();
    return root;
  },
};
