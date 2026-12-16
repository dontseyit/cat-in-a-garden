// The guide (product.md 8): five coach marks, each done when the player does the thing, and one-shot hints
// (first wish, first gift, first fright, first time in the builder). A coach mark is an ink card with one sentence and
// a signal ring around its target. Remembered in prefs: tour (done), tips {wish, gift, fright, build}.

import { isPhone } from './shell.js';

const START_DELAY = 1200, FEATHER_NEXT = 20000, HINT_MS = 9000;
const $ = (s) => document.querySelector(s);

/**
 * @param {Object} app @param {ReturnType<import('./sheet.js').createSheet>} sheet
 * @returns {{start():void, stop():void, tick():void, hint(key:string, text:string):void}}
 */
export function createGuide(app, sheet) {
  const card = $('[data-coach]'), text = $('[data-coach-text]'), stepEl = $('[data-coach-step]');
  const skip = $('[data-coach-skip]'), next = $('[data-coach-next]'), ring = $('[data-ring]');
  let step = -1, target = null, offs = [], timer = 0, hintTimer = 0, startTimer = 0, hinting = false;
  const name = () => app.world.meta.catName;

  /* ---------- targets ---------- */

  const elTarget = (sel) => () => { const e = $(sel); const r = e?.getBoundingClientRect(); return r && r.width ? { r, round: false } : null; };
  function catTarget() {
    const s = app.sim?.state?.cat; if (!s) return null;
    const c = $('[data-world]').getBoundingClientRect(), t = c.width / app.world.width, R = t * 1.3;
    const x = c.left + s.x * t, y = c.top + s.y * t;
    return { r: new DOMRect(x - R, y - R, R * 2, R * 2), round: true };
  }
  function bowlTarget() {
    const w = app.world, i = w.map.findIndex((id) => w.byId.get(id)?.tags?.includes('food'));
    if (i < 0) return elTarget('[data-readout-toggle]')();
    const c = $('[data-world]').getBoundingClientRect(), t = c.width / w.width, R = t * 1.1;
    const x = c.left + ((i % w.width) + 0.5) * t, y = c.top + (Math.floor(i / w.width) + 0.5) * t;
    return { r: new DOMRect(x - R, y - R, R * 2, R * 2), round: true };
  }

  /* ---------- the steps ---------- */

  const STEPS = [
    { show: () => `This is ${name()}. Drag across ${name()}'s back to stroke it.`, target: catTarget,
      skipIf: () => !app.sim.state.cat, done: (on) => on('pet') },
    { show: () => `Pick the feather and wave it near ${name()}.`, target: elTarget('[data-tool="feather"]'),
      done: (on) => { on('pounce'); timer = setTimeout(() => { next.hidden = false; }, FEATHER_NEXT); } },
    { show: () => (app.sim.cat.bowl >= 99.5 ? 'The bowl is full. Click it when it runs low.' : 'Click the bowl to fill it.'),
      target: bowlTarget,
      done: () => { if (app.sim.cat.bowl >= 99.5) next.hidden = false; offs.push(app.events.on('bowl', (r) => { if (r === 'filled') advance(); })); } },
    { show: () => 'Make a postcard of this moment.', target: elTarget('.dock__postcard'),
      done: () => {} },        /* done when the postcard sheet opens (below) */
    { show: () => 'Swap the cat, grow a new world or build your own from here.',
      target: () => (isPhone() ? elTarget('[data-open="menu"]')() : elTarget('.top [data-open="change"]')()),
      done: () => { next.hidden = false; next.textContent = 'Finish the guide'; } },
  ];

  function clear() {
    offs.forEach((off) => off()); offs = [];
    clearTimeout(timer);
    next.hidden = true; next.textContent = 'Next';
  }

  function show(i) {
    clear();
    step = i;
    if (i >= STEPS.length) { finish(); return; }
    const s = STEPS[i];
    if (s.skipIf?.()) { show(i + 1); return; }
    hideHint();
    card.classList.remove('is-hint');
    text.textContent = s.show();
    stepEl.textContent = `Step ${i + 1} of ${STEPS.length}`;
    skip.hidden = false;
    card.hidden = false; ring.hidden = false;
    target = s.target;
    s.done((ev) => offs.push(app.onSim(ev, () => advance())));
    place();
  }
  function advance() { if (step >= 0) show(step + 1); }
  function finish() {
    clearTimeout(startTimer);
    clear();
    step = -1; target = null;
    card.hidden = true; ring.hidden = true;
    app.store.savePrefs({ tour: true });
  }

  /* ---------- placing the card and ring ---------- */

  function place() {
    const t = target?.();
    if (!t) { ring.hidden = true; return; }
    const pad = t.round ? 0 : 6, r = t.r;
    ring.hidden = false;
    ring.classList.toggle('ring--round', t.round);
    Object.assign(ring.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    const cw = card.offsetWidth, ch = card.offsetHeight, gap = 14;
    let top = r.top > innerHeight / 2 ? r.top - pad - gap - ch : r.bottom + pad + gap;
    top = Math.max(8, Math.min(innerHeight - ch - 8, top));
    const left = Math.max(8, Math.min(innerWidth - cw - 8, r.left + r.width / 2 - cw / 2));
    card.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  }

  /* ---------- one-shot hints ---------- */

  function hint(key, line) {
    const tips = app.store.prefs().tips || {};
    if (tips[key] || step >= 0) return;
    app.store.savePrefs({ tips: { ...tips, [key]: true } });
    hinting = true;
    card.classList.add('is-hint');
    text.textContent = line;
    stepEl.textContent = 'Tip';
    skip.hidden = true; next.hidden = false; next.textContent = 'Hide the tip';
    ring.hidden = true; card.hidden = false;
    target = null;
    const dock = $('[data-dock]').getBoundingClientRect();     /* bottom left, clear of the dock */
    const bottom = dock.height ? Math.min(dock.top, innerHeight - 96) : innerHeight - 24;
    card.style.transform = `translate(${isPhone() ? 8 : 24}px, ${Math.round(bottom - card.offsetHeight - 16)}px)`;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(hideHint, HINT_MS);
  }
  function hideHint() {
    if (!hinting) return;
    hinting = false; clearTimeout(hintTimer);
    card.hidden = true; card.classList.remove('is-hint');
    next.hidden = true; next.textContent = 'Next';
  }

  sheet.onChange((n) => {
    if (step === 3 && n === 'postcard') advance();
  });
  skip.addEventListener('click', finish);
  next.addEventListener('click', () => { if (hinting) hideHint(); else if (step === STEPS.length - 1) finish(); else advance(); });
  app.events.on('guide', () => show(0));
  app.events.on('mode', (m) => { if (m === 'build') { finish(); hint('build', `Every element has a role that tells ${name()} what it is.`); } });
  app.onSim('wish', (w) => { if (w?.kind) hint('wish', `${name()} wants something. The yellow dot shows what.`); });
  app.onSim('gift', () => hint('gift', `${name()} brought a gift. Click it to keep it.`));
  app.onSim('fright', () => hint('fright', `Something scared ${name()}. Click a creature to shoo it.`));
  addEventListener('resize', () => { if (step >= 0) place(); });
  app.events.on('world', () => { if (step >= 0) show(step); });   /* another cat, another name */

  return {
    start() { if (!app.store.prefs().tour) startTimer = setTimeout(() => { if (step < 0 && app.mode === 'play') show(0); }, START_DELAY); },
    stop: finish,
    /** Follow a moving target (the cat) every frame while a step is shown. */
    tick() { if (step >= 0) place(); },
    hint,
  };
}
