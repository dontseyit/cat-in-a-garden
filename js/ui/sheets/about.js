// The About sheet: what this is, privacy, credits for palettes and fonts, the version and the keys.

import { APP_NAME, APP_VERSION } from '../../world/format.js';
import { el, section, note } from '../sheet.js';

const KEYS = [
  ['1 – 5', 'Pet, treat, feather, ball, brush'],
  ['Esc', 'Back to Pet, or close a sheet'],
  ['F', 'Fill the bowl'],
  ['R', 'Open or close the cat card'],
  ['C', 'Make a postcard'],
  ['P', 'Pause or resume'],
  ['Ctrl/Cmd + Z', 'Undo an edit'],
];

const dl = (pairs) => el('dl', { class: 'facts facts--wide' }, pairs.map(([k, v]) => el('div', {}, el('dt', { class: 'label', text: k }), el('dd', { text: v }))));

export default {
  title: 'About',
  build() {
    return el('div', { class: 'sheet__stack' },
      section('What this is',
        note(`${APP_NAME} is a small browser game. A pixel cat lives in a pixel world you own. Pet it, feed it, play with it, change its world or build a new one, and keep the moment as a postcard.`)),
      section('Privacy',
        note('Everything stays in this browser. There are no accounts and no server, and nothing is sent anywhere. Files leave only when you download them.')),
      section('Palettes',
        note('From Lospec: "Lost Century" by SurrealEmber, "EPHEMERA" by K C and "Japanese Woodblock" by Polyducks.')),
      section('Fonts',
        note('Urbanist and DM Mono, both under the SIL Open Font License.')),
      section('Keys', dl(KEYS)),
      section('Version', el('p', { class: 'label', text: `${APP_NAME} ${APP_VERSION}` })));
  },
};
