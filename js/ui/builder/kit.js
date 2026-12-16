// Small pieces every builder panel uses: element thumbnails, rebuilding a panel without losing focus, the
// engine's limits as plain sentences, and the cat's name in place of "the cat".

import { bakePixels } from '../../render/bake.js';
import { activeHex } from '../../world/palette.js';
import { el } from '../sheet.js';

/** Plain messages for the engine's caps (it returns null or false at these). */
export const FULL = {
  sprites: 'This world has the most elements it can hold (256).',
  frames: 'An element can have up to 64 frames.',
  walk: 'The walk has the most steps it can hold (8).',
  zones: 'This world has the most cat spots it can hold (64).',
  palettes: 'This world has the most palettes it can hold (64).',
  slots: 'This world has the most colours it can hold (64).',
  picks: 'A recipe part can pick up to 64 elements.',
};

/**
 * An element drawn in the world's active palette on the world's ground colour, crisp at css size px.
 * @param {Object} world @param {string|null} id @param {number} [size] css px
 */
export function thumb(world, id, size = 32) {
  const c = el('canvas', { class: 'b-thumb', width: 8, height: 8, 'aria-hidden': 'true' });
  const hex = activeHex(world);
  c.style.width = c.style.height = `${size}px`;
  c.style.background = hex[world.background] || '';
  const s = id && world.byId.get(id);
  if (s) c.getContext('2d').drawImage(bakePixels(s.px, hex), 0, 0);
  return c;
}

/** A hex colour moved a share of the way toward ink (for the quiet check behind transparent pixels). */
export function inkier(hex, share) {
  const v = parseInt((hex || '#000000').slice(1), 16), to = [0x1c, 0x1b, 0x19];
  const ch = [v >> 16, (v >> 8) & 255, v & 255].map((c, i) => Math.round(c + (to[i] - c) * share));
  return `rgb(${ch.join(',')})`;
}

/**
 * Replace a panel's children, keeping its scroll and the focus on the control with the same data-k.
 * @param {HTMLElement} host @param {Node[]} nodes
 */
export function rebuild(host, nodes) {
  const a = document.activeElement, key = a && host.contains(a) ? a.dataset.k : null, top = host.scrollTop;
  host.replaceChildren(...nodes.flat().filter(Boolean));
  host.scrollTop = top;
  if (key) host.querySelector(`[data-k="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
}

/** Engine text says "The cat"; the interface says the cat's name. */
export const named = (text, name) => text.replace(/\bThe cat\b/g, name).replace(/\bthe cat\b/g, name);

/** A labelled text field that commits on Enter or when focus leaves. */
export function textField(label, value, commit, { k, max = 24 } = {}) {
  const id = `f-${Math.random().toString(36).slice(2, 8)}`;
  const input = el('input', { class: 'field', id, value, maxlength: max, autocomplete: 'off', spellcheck: 'false', 'data-k': k });
  let last = value;
  const done = () => { if (input.value !== last) { last = input.value; commit(input.value); } };
  input.addEventListener('change', done);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); done(); } });
  return el('div', { class: 'form-field' }, el('label', { class: 'label', for: id, text: label }), input);
}
