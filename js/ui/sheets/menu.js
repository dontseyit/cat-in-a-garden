// The menu sheet: the guide, pause, files (export, import, starters), forget everything, About. On a phone it also
// holds Change and Build (Build explains why it needs a wider screen).

import { el, button, section, note } from '../sheet.js';
import { exportEverything, importFile, addStarters } from './worlds.js';
import { isPhone } from '../shell.js';

function forget(app, ui) {
  const box = el('div', { class: 'confirm', hidden: true },
    note('This deletes every world, every cat and every setting in this browser. Export everything first to keep a copy.'),
    el('div', { class: 'row row--wrap' },
      button('Export everything', () => exportEverything(app)),
      button('Delete everything', () => {
        const id = app.store.forget();
        app.open(id);
        app.toast('Started again with the starter worlds.');
        ui.close();
      }, 'alert'),
      button('Keep my worlds', () => { box.hidden = true; ask.hidden = false; ask.focus(); })));
  const ask = button('Forget everything', () => { box.hidden = false; ask.hidden = true; box.querySelector('button').focus(); });
  return el('div', {}, ask, box);
}

export default {
  title: 'Menu',
  build(app, ui) {
    const pause = button(app.paused ? 'Resume' : 'Pause', () => {
      app.setPaused(!app.paused);
      pause.textContent = app.paused ? 'Resume' : 'Pause';
    }, 'secondary', { 'aria-keyshortcuts': 'P' });
    const phone = isPhone();
    return el('div', { class: 'sheet__stack' },
      phone ? section('World',
        el('div', { class: 'row row--wrap' }, button('Change the cat or world', () => ui.open('change'))),
        el('div', { class: 'row row--wrap' }, button('Build', null, 'secondary', { disabled: true, 'aria-describedby': 'build-why' })),
        note('The builder needs a screen at least 720 px wide. Open this page on a larger screen to build.', { id: 'build-why' })) : null,
      section('Play',
        el('div', { class: 'row row--wrap' },
          button('Show the guide', () => { ui.close(); app.events.emit('guide'); }),
          pause)),
      section('Make',
        el('div', { class: 'row row--wrap' }, button('Make a QR code', () => ui.open('qr')), button('Make a postcard', () => ui.open('postcard')))),
      section('Files',
        el('div', { class: 'row row--wrap' },
          button('Export everything', () => exportEverything(app)),
          button('Import a file', () => importFile(app)),
          button('Add the starter worlds', () => addStarters(app)))),
      section('Start again', forget(app, ui)),
      section('About', el('div', { class: 'row' }, button('About this game', () => ui.open('about')))));
  },
};
