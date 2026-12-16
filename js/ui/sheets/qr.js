// The QR code sheet: any text up to 250 bytes as a garden QR code in one of three looks, previewed and downloaded.

import { qrBytes, QR_MAX } from '../../share/qr.js';
import { qrPixels, qrScale, closestLook, worldCat, QR_LOOKS } from '../../share/qrlook.js';
import { SITE } from '../../share/postcard.js';
import { fileStem } from '../../world/format.js';
import { download } from '../../core/download.js';
import { el, button, note, segmented } from '../sheet.js';

const bytesOf = (text) => new TextEncoder().encode(text).length;

export default {
  title: 'QR code',
  build(app) {
    let look = closestLook(app.world), timer = 0, picture = null;
    const field = el('textarea', { class: 'field field--area', id: 'qr-text', rows: 3, maxlength: 1000, 'aria-describedby': 'qr-count qr-error', 'data-autofocus': '' });
    field.value = SITE;
    const count = el('span', { class: 'label', id: 'qr-count' });
    const error = el('p', { class: 'field__error', id: 'qr-error', role: 'alert' });
    const canvas = el('canvas', { class: 'qr-preview', role: 'img', 'aria-label': 'Preview of the QR code' });
    const save = button('Download QR code', async () => {
      if (!picture) return;
      const r = await download(`${fileStem(app.world)}-qr.png`, picture);
      if (r.message) app.toast(r.message);
      else if (r.ok) app.toast('QR code saved to your downloads.');
    }, 'primary');

    function draw() {
      const n = bytesOf(field.value);
      count.textContent = `${n} / ${QR_MAX} bytes`;
      count.classList.toggle('is-over', n > QR_MAX);
      let bytes;
      try { bytes = qrBytes(field.value); } catch (err) {
        error.textContent = err.message; field.setAttribute('aria-invalid', 'true'); save.disabled = true; return;
      }
      error.textContent = ''; field.removeAttribute('aria-invalid'); save.disabled = false;
      const { w, data } = qrPixels(bytes, look, { cat: worldCat(app.world) });
      canvas.width = canvas.height = w;
      canvas.getContext('2d').putImageData(new ImageData(data, w, w), 0, 0);
      const s = qrScale(w);                         /* the download: a whole-number scale, so scanners line up */
      picture = document.createElement('canvas');
      picture.width = picture.height = w * s;
      const x = picture.getContext('2d');
      x.imageSmoothingEnabled = false;
      x.drawImage(canvas, 0, 0, w * s, w * s);
    }
    field.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(draw, 150); });
    draw();

    const looks = QR_LOOKS.map((l, i) => ({ value: String(i), label: l.name }));
    return el('div', { class: 'sheet__stack' },
      el('div', { class: 'form-field' },
        el('div', { class: 'sheet__label-row' }, el('label', { class: 'label', for: field.id, text: 'Text in the code' }), count),
        field, error),
      segmented('Look', looks, String(QR_LOOKS.indexOf(look)), (v) => { look = QR_LOOKS[Number(v)]; draw(); }),
      el('div', { class: 'qr-frame' }, canvas),
      save,
      note('Scan it with a phone before you print it.'));
  },
};
