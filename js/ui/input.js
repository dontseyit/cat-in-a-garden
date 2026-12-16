// Pointer and keyboard on the world → sim calls (product.md 4 and 7.6). A press without a drag is a click (pat,
// call, fill the bowl, drop a treat, toss the ball, pick up a gift, shoo a creature); a drag strokes, brushes or
// waves the feather. Cursors are pixel glyphs; a small tag names what a click would do. Keys 1-5, Esc, F, P, R, C.

import { GIFT_NAMES } from '../content/lines.js';
import { ICONS } from '../content/icons.js';
import { glyphCursor } from './glyph.js';
import { TOOLS } from './shell.js';

const DRAG_PX = 6;            /* css px before a press becomes a drag */
const SEGMENT = 0.2;          /* tiles between stroke samples */
const LONG_MS = 500, TAG_DELAY = 400;
const typing = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * @param {Object} app @param {ReturnType<import('./shell.js').createShell>} shell
 * @param {ReturnType<import('./sheet.js').createSheet>} sheet
 */
export function createInput(app, shell, sheet) {
  const canvas = document.querySelector('[data-world]'), tag = document.querySelector('[data-world-tag]');
  let down = null, tagText = '', tagTimer = 0, hoverKind = '';
  const sim = () => app.sim;
  const cellAt = (e) => app.renderer.cellAt(e.clientX, e.clientY);
  const playing = () => app.mode === 'play';

  /* ---------- what is under the pointer ---------- */

  function nearest(list, x, y, max = 0.8) {
    let best = null, bd = max;
    (list || []).forEach((o) => { const d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; best = o; } });
    return best;
  }
  function describe(x, y) {
    const s = sim(), kind = s.tapAt(x, y), name = app.world.meta.catName, tool = shell.tool;
    if (kind === 'gift') { const g = nearest(s.state.gifts, x, y); return { kind, cursor: 'pointer', tag: g ? cap(GIFT_NAMES[g.kind] || 'A gift') : '' }; }
    if (kind === 'creature') {
      const c = nearest(s.state.creatures, x, y, 1.2), sp = c && app.world.byId.get(c.sprite);
      return { kind, cursor: glyphCursor('target'), tag: sp ? `Shoo the ${sp.name.toLowerCase()}` : 'Shoo it' };
    }
    if (kind === 'food' && tool !== 'treat' && tool !== 'ball') {
      return { kind, cursor: glyphCursor('bowl', 4, 5), tag: s.cat.bowl >= 99.5 ? 'The bowl is full' : 'Fill the bowl' };
    }
    if (tool === 'pet') return kind === 'cat' ? { kind, cursor: glyphCursor('pet', 3, 1), tag: '' } : { kind, cursor: glyphCursor('target'), tag: `Call ${name}` };
    if (tool === 'treat') return { kind, cursor: glyphCursor(ICONS.treat), tag: '' };
    if (tool === 'ball') return { kind, cursor: glyphCursor(ICONS.ball), tag: '' };
    if (tool === 'brush') return { kind, cursor: glyphCursor(ICONS.brush, 4, 6), tag: kind === 'cat' ? '' : `Drag across ${name}` };
    return { kind, cursor: 'none', tag: '' };      /* feather: the world draws it */
  }

  function showTag(text, e, now = false) {
    if (text !== tagText) {
      tagText = text; tag.hidden = true; clearTimeout(tagTimer);
      if (text) tagTimer = setTimeout(() => { tag.textContent = text; tag.hidden = false; }, now ? 0 : TAG_DELAY);
    }
    if (e) placeTag(e.clientX, e.clientY);
  }
  function placeTag(cx, cy) {
    const r = canvas.parentElement.getBoundingClientRect();
    tag.style.transform = `translate(${Math.round(cx - r.left + 14)}px, ${Math.round(cy - r.top + 18)}px)`;
  }
  function hideTag() { tagText = ''; clearTimeout(tagTimer); tag.hidden = true; }

  /* ---------- a click ---------- */

  function click(x, y) {
    const s = sim(), kind = s.tapAt(x, y), tool = shell.tool;
    if (kind === 'gift') { s.collectAt(x, y); app.scheduleSave(); return; }
    if (kind === 'creature') { s.shooAt(x, y); return; }
    if (kind === 'food' && tool !== 'treat' && tool !== 'ball') { app.fillBowl(); return; }
    if (tool === 'pet') { if (kind === 'cat') s.pat(x, y); else s.call(x, y); return; }
    if (tool === 'treat') { s.dropTreat(x, y); return; }
    if (tool === 'ball') { s.tossBall(x, y); return; }
    if (tool === 'brush' && kind !== 'cat') app.toast(`Drag the brush across ${app.world.meta.catName}.`);
  }

  /* ---------- pointer ---------- */

  canvas.addEventListener('pointerdown', (e) => {
    if (!playing() || e.button > 0) return;
    const p = cellAt(e);
    canvas.setPointerCapture(e.pointerId);
    down = { id: e.pointerId, cx: e.clientX, cy: e.clientY, x: p.x, y: p.y, lx: p.x, ly: p.y, moved: false, long: false, touch: e.pointerType !== 'mouse', timer: 0 };
    if (shell.tool === 'feather') sim().feather(p.x, p.y);
    if (down.touch && sim().tapAt(p.x, p.y) === 'cat') {
      down.timer = setTimeout(() => {
        if (!down || down.moved) return;
        down.long = true;
        const c = sim().cat;
        showTag(`${c.name} · ${c.mood.label}`, null, true);
        placeTag(down.cx, down.cy - 60);
      }, LONG_MS);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!playing()) return;
    const p = cellAt(e), s = sim();
    s.pointer(p.x, p.y);
    shell.setCoord(p);
    if (!down || down.id !== e.pointerId) {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (shell.tool === 'feather') s.feather(p.x, p.y);
      const d = describe(p.x, p.y);
      if (canvas.style.cursor !== d.cursor) canvas.style.cursor = d.cursor;
      if (d.kind !== hoverKind || d.tag !== tagText) { hoverKind = d.kind; showTag(d.tag, e); } else placeTag(e.clientX, e.clientY);
      return;
    }
    if (!down.moved && Math.hypot(e.clientX - down.cx, e.clientY - down.cy) > DRAG_PX) { down.moved = true; clearTimeout(down.timer); hideTag(); }
    if (!down.moved) return;
    const tool = shell.tool;
    if (tool === 'feather') { s.feather(p.x, p.y); return; }
    if (Math.hypot(p.x - down.lx, p.y - down.ly) < SEGMENT) return;
    if (tool === 'pet') s.stroke(down.lx, down.ly, p.x, p.y);
    else if (tool === 'brush') s.brush(down.lx, down.ly, p.x, p.y);
    down.lx = p.x; down.ly = p.y;
  });

  function release(e, cancelled) {
    if (!down || down.id !== e.pointerId) return;
    clearTimeout(down.timer);
    const d = down; down = null;
    if (d.long) { setTimeout(hideTag, 1200); return; }
    if (!cancelled && !d.moved && playing()) { const p = cellAt(e); click(p.x, p.y); }
    if (d.touch && shell.tool === 'feather') sim().feather(null);
    if (d.touch) { sim().pointer(null); shell.setCoord(null); }
  }
  canvas.addEventListener('pointerup', (e) => release(e, false));
  canvas.addEventListener('pointercancel', (e) => release(e, true));
  canvas.addEventListener('pointerleave', (e) => {
    if (down && down.id === e.pointerId) return;
    if (!app.sim) return;
    sim().pointer(null); sim().feather(null); shell.setCoord(null); hideTag(); hoverKind = '';
  });
  canvas.addEventListener('contextmenu', (e) => { if (e.pointerType !== 'mouse') e.preventDefault(); });

  shell.onTool((tool, prev) => {
    if (prev === 'feather') sim().feather(null);
    canvas.style.cursor = ''; hoverKind = ''; hideTag();
    canvas.dataset.tool = tool;
  });

  /* ---------- keys ---------- */

  canvas.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && playing() && sim().state.cat) {
      e.preventDefault();
      const { x, y } = sim().state.cat;
      sim().pat(x, y);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || typing(e.target)) return;
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (k === 'z' && !e.altKey) { e.preventDefault(); if (e.shiftKey ? app.redo() : app.undo()) app.toast(e.shiftKey ? 'Redone.' : 'Undone.'); }
      else if (k === 'y') { e.preventDefault(); if (app.redo()) app.toast('Redone.'); }
      return;
    }
    if (e.altKey || !playing()) return;
    if (k === 'escape') {
      if (sheet.current) sheet.close();
      else if (document.body.classList.contains('has-card')) shell.toggleCard(false);
      else shell.setTool('pet');
      return;
    }
    const n = Number(e.key);
    if (n >= 1 && n <= TOOLS.length) { shell.setTool(TOOLS[n - 1]); return; }
    if (k === 'f') app.fillBowl();
    else if (k === 'p') { app.setPaused(!app.paused); app.toast(app.paused ? 'Paused. Press P to go on.' : 'Running again.'); }
    else if (k === 'r') shell.toggleCard();
    else if (k === 'c') sheet.open('postcard');
  });

  return { click };
}
