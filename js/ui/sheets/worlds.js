// The Worlds sheet: every world with a live crop, open, rename, copy and delete (two-step); grow a new world from a
// preset; import a file, export everything, add the starter worlds. Also exports those file actions for the menu.

import { fromJSON, exportName } from '../../world/format.js';
import { MAX_WORLDS, tooBig } from '../../world/store.js';
import { download } from '../../core/download.js';
import { el, button, section, note, segmented, twoStep, ago, preview } from '../sheet.js';
import { glyphSvg } from '../glyph.js';

export const PRESETS = [{ value: '0', label: 'Garden' }, { value: '1', label: 'Bog' }, { value: '2', label: 'Shore' }];

/** Save the open world, then download every world as one file. */
export async function exportEverything(app) {
  app.save();
  const r = await download(exportName(), app.store.exportAll(), 'application/json');
  if (r.message) app.toast(r.message);
  else if (r.ok) app.toast('Saved every world to one file.');
}

/** Ask for a file and add its worlds after the open one. @param {()=>void} [done] */
export function importFile(app, done) {
  const input = el('input', { type: 'file', accept: '.json,application/json', class: 'sr-only' });
  input.addEventListener('change', async () => {
    const f = input.files?.[0]; input.remove();
    if (!f) return;
    const big = tooBig(f.name, f.size);
    if (big) { app.toast(big); return; }
    try {
      app.save();
      const { message } = app.store.importFile(await f.text(), f.name);
      app.toast(message);
      done?.();
    } catch (err) { app.toast(err.message || "That file couldn't be read."); }
  });
  document.body.append(input);
  input.click();
}

/** Add fresh copies of the three starter worlds. @param {()=>void} [done] */
export function addStarters(app, done) {
  try { app.save(); app.store.addStarters(); app.toast("Added Kedi's garden, Misty bog and Ukiyo-e shore."); done?.(); }
  catch (err) { app.toast(err.message); }
}

function row(app, entry, refresh, ui) {
  const open = entry.id === app.id;
  let world = null;
  if (open) world = app.world;
  else { try { world = fromJSON(app.store.read(entry.id)); } catch (_) { world = null; } }

  const meta = open ? 'Open now' : entry.at ? `Edited ${ago(entry.at)}` : 'Starter world';
  const main = el('button', { type: 'button', class: 'row__main', 'aria-current': open ? 'true' : null,
    onclick: () => { if (!open && app.open(entry.id)) ui.close(); } },
  world ? preview(world, open ? app.sim.state : null) : el('span', { class: 'crop crop--empty' }),
  el('span', { class: 'row__text' }, el('span', { class: 'row__name', text: entry.name }), el('span', { class: 'label row__meta', text: meta })));

  const actions = el('div', { class: 'row__actions', hidden: true });
  const more = el('button', { type: 'button', class: 'icon-btn', 'aria-expanded': 'false', 'aria-label': `Actions for ${entry.name}`,
    onclick: () => { actions.hidden = !actions.hidden; more.setAttribute('aria-expanded', String(!actions.hidden)); } }, glyphSvg('dots'));

  const field = el('input', { class: 'field', id: `name-${entry.id}`, maxlength: 60, value: entry.name, autocomplete: 'off' });
  const renameForm = el('form', { class: 'rename', hidden: true, onsubmit: (e) => {
    e.preventDefault();
    if (open) app.save();
    const name = app.store.rename(entry.id, field.value);
    app.renamed(entry.id, name);
    refresh();
  } }, el('label', { class: 'label', for: field.id, text: 'World name' }),
  el('div', { class: 'row' }, field, button('Save the name', null, 'secondary', { type: 'submit', class: 'btn btn--secondary btn--sm' })));

  const only = app.store.list().length < 2;
  actions.append(
    el('div', { class: 'row' },
      button('Rename', () => { renameForm.hidden = !renameForm.hidden; if (!renameForm.hidden) field.select(); }, 'secondary', { class: 'btn btn--secondary btn--sm' }),
      button('Copy', () => {
        try { if (open) app.save(); app.store.copy(entry.id); refresh(); } catch (err) { app.toast(err.message); }
      }, 'secondary', { class: 'btn btn--secondary btn--sm' }),
      only ? null : Object.assign(twoStep('Delete world', 'Delete for good', () => {
        app.store.remove(entry.id);
        if (open) app.open(app.store.active);
        app.toast(`Deleted ${entry.name}.`);
        refresh();
      }), { className: 'btn btn--secondary btn--sm' })),
    renameForm,
    only ? note('The last world stays. Grow or import another to delete this one.') : null);

  return el('li', { class: 'rows__item' }, el('div', { class: 'row__line' }, main, more), actions);
}

export default {
  title: 'Your worlds',
  build(app, ui) {
    const list = el('ul', { class: 'rows', role: 'list' });
    const count = el('span', { class: 'label' });
    const refresh = () => {
      const entries = app.store.list();
      count.textContent = `${entries.length} / ${MAX_WORLDS}`;
      list.replaceChildren(...entries.map((e) => row(app, e, refresh, ui)));
    };
    refresh();

    let preset = '0';
    const grow = button('Grow a new world', () => {
      try { app.growNew(Number(preset)); ui.close(); } catch (err) { app.toast(err.message); }
    }, 'primary');

    return el('div', { class: 'sheet__stack' },
      el('section', { class: 'sheet__section' }, el('div', { class: 'sheet__label-row' }, el('h3', { class: 'label sheet__label', text: 'Worlds in this browser' }), count), list),
      section('New world',
        segmented('Start from', PRESETS, preset, (v) => { preset = v; }),
        grow),
      section('Files',
        note('Worlds live in this browser only. Export them to keep a copy or move them to another browser.'),
        el('div', { class: 'row row--wrap' },
          button('Import a file', () => importFile(app, refresh)),
          button('Export everything', () => exportEverything(app)),
          button('Add the starter worlds', () => addStarters(app, refresh)))));
  },
};
