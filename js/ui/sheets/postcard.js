// The Postcard sheet: a preview of this moment as a 1080×1350 postcard, and its download.

import { renderPostcard, postcardName } from '../../share/postcard.js';
import { download } from '../../core/download.js';
import { el, button, note } from '../sheet.js';

export default {
  title: 'Postcard',
  build(app) {
    let card = null;
    const holder = el('div', { class: 'postcard-preview', 'aria-busy': 'true' });
    const take = async () => {
      holder.setAttribute('aria-busy', 'true');
      card = await renderPostcard(app.world, app.sim);
      card.classList.add('postcard-preview__img');
      card.setAttribute('role', 'img');
      card.setAttribute('aria-label', `Postcard of ${app.world.meta.catName} in ${app.world.meta.name}`);
      holder.replaceChildren(card);
      holder.removeAttribute('aria-busy');
    };
    take();
    const save = button('Download postcard', async () => {
      if (!card) return;
      const r = await download(postcardName(app.world), card);
      if (r.message) app.toast(r.message);
      else if (r.ok) app.toast('Postcard saved to your downloads.');
    }, 'primary', { 'data-autofocus': '' });
    return el('div', { class: 'sheet__stack' },
      holder,
      note('This moment, as a 1080 × 1350 picture. Download it to keep or send. Nothing leaves this browser until you do.'),
      el('div', { class: 'row' }, save, button('Take it again', take)));
  },
};
