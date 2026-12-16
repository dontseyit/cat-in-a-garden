// Builder mode (stub until the real builder lands): a minimal panel with the world's name and Done.
// Contract: mountBuilder(app) is called when the app enters build mode and returns {unmount(), draw?()}.
// draw(), when given, replaces the play view's drawing each frame; app.edit(fn), app.undo(), app.redo() and
// app.setMode('play') are the builder's way into the app.

/**
 * @param {Object} app
 * @returns {{unmount():void, draw():void}}
 */
export function mountBuilder(app) {
  const panel = document.createElement('section');
  panel.className = 'builder-stub';
  panel.setAttribute('aria-label', 'Builder');
  const title = document.createElement('h2');
  title.className = 'builder-stub__title';
  title.textContent = `Building ${app.world.meta.name}`;
  const text = document.createElement('p');
  text.className = 'note';
  text.textContent = 'The builder is on its way. The cat waits while you build.';
  const done = document.createElement('button');
  done.type = 'button';
  done.className = 'btn btn--primary';
  done.textContent = 'Done';
  done.addEventListener('click', () => app.setMode('play'));
  panel.append(title, text, done);
  document.body.append(panel);
  done.focus();
  return {
    unmount() { panel.remove(); },
    draw() { app.renderer.draw(app.world, null, { editing: true, grid: true, spots: 'faint' }); },
  };
}
