// World check: the top bar button with a count of problems that change the cat's life, and the list it opens
// (roles.checkWorld), each problem with its fix and, where an element can fix it, a button that picks that element.

import { el, button } from '../sheet.js';
import { checkWorld } from '../../world/roles.js';
import { hasTag } from '../../world/query.js';

/** Problems an element in the library can fix: which element to pick. */
const FIXER = {
  'no-cat': (s) => s.actor === 'cat',
  'no-food': (s) => hasTag(s, 'food'),
  'no-water': (s) => hasTag(s, 'water'),
  'no-bed': (s) => hasTag(s, 'home') || hasTag(s, 'nap'),
};

/**
 * @param {Object} b the builder context
 * @returns {{el:HTMLElement, refresh():void, close():boolean}}
 */
export function createCheck(b) {
  const { app } = b;
  const count = el('span', { class: 'b-check__count', 'aria-hidden': 'true' });
  const toggle = el('button', { type: 'button', class: 'btn btn--secondary btn--sm b-check__btn', 'aria-expanded': 'false', 'aria-controls': 'b-check-list' },
    'World check', count);
  const pop = el('section', { class: 'b-pop', id: 'b-check-list', 'aria-label': 'World check', hidden: true });
  const root = el('div', { class: 'b-check' }, toggle, pop);

  function open(on) {
    pop.hidden = !on;
    toggle.setAttribute('aria-expanded', String(on));
    if (on) { paint(); pop.querySelector('button')?.focus(); }
  }
  toggle.addEventListener('click', () => open(pop.hidden));
  const outside = (e) => { if (!pop.hidden && !root.contains(e.target)) open(false); };
  document.addEventListener('pointerdown', outside, true);

  function paint() {
    const w = app.world, list = checkWorld(w);
    pop.replaceChildren(
      el('h3', { class: 'label sheet__label', text: list.length ? `${list.length} to look at` : 'All clear' }),
      list.length ? el('ul', { class: 'b-issues' }, list.map((it) => {
        const fixer = FIXER[it.id] && w.sprites.find((s) => !s.hidden && FIXER[it.id](s));
        return el('li', { class: `b-issue b-issue--${it.level}` },
          el('p', { class: 'b-issue__text', text: it.text }),
          el('p', { class: 'note', text: it.fix }),
          fixer ? button(fixer.actor === 'cat' ? `Pick ${w.meta.catName}` : `Pick the ${fixer.name.toLowerCase()}`, () => { open(false); b.select(fixer.id); b.showTab('library'); }, 'secondary',
            { class: 'btn btn--secondary btn--sm' }) : null);
      })) : el('p', { class: 'note', text: `${w.meta.catName} has food, water and a place to nap, and can reach them.` }));
  }

  return {
    el: root,
    refresh() {
      const list = checkWorld(app.world), warn = list.some((it) => it.level === 'warn');
      count.textContent = String(list.length);
      count.classList.toggle('is-warn', warn);
      toggle.setAttribute('aria-label', `World check: ${list.length ? `${list.length} to look at` : 'all clear'}`);
      if (!pop.hidden) paint();
    },
    /** Close the list if open. @returns {boolean} whether it was open */
    close() { if (pop.hidden) return false; open(false); toggle.focus(); return true; },
    detach() { document.removeEventListener('pointerdown', outside, true); },
  };
}
