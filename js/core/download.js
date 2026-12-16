// Save a file to the player's device: a Blob, a canvas (as PNG) or text. Uses the host's downloads capability
// when the page runs inside Claude (window.claude.use("downloads")), otherwise a plain <a download>.

let hostDownloads = null;
function host() {
  if (hostDownloads) return hostDownloads;
  const c = globalThis.window?.claude;
  if (!c || typeof c.use !== 'function') return null;
  try { hostDownloads = Promise.resolve(c.use('downloads')).catch(() => null); } catch (_) { return null; }
  return hostDownloads;
}

const toBlob = (data, type) => {
  if (data instanceof Blob) return Promise.resolve(data);
  if (data && typeof data.toBlob === 'function') return new Promise((ok, fail) => data.toBlob((b) => (b ? ok(b) : fail(new Error('empty'))), 'image/png'));
  if (data && typeof data.convertToBlob === 'function') return data.convertToBlob({ type: 'image/png' });
  return Promise.resolve(new Blob([data], { type }));
};

/**
 * Download a file.
 * @param {string} filename
 * @param {Blob|HTMLCanvasElement|OffscreenCanvas|string} data
 * @param {string} [type='application/json'] MIME type for text
 * @returns {Promise<{ok:boolean, message?:string}>} message is a plain sentence for a toast when it failed
 */
export async function download(filename, data, type = 'application/json') {
  let blob;
  try { blob = await toBlob(data, type); } catch (_) { return { ok: false, message: `Couldn't make ${filename}.` }; }
  const h = host();
  const d = h && (await h);
  if (d) {
    try { await d.save({ filename, data: blob }); return { ok: true }; } catch (err) {
      if (err?.code === 'declined') return { ok: false };
      return { ok: false, message: err?.code === 'rate_limited' ? 'A save is already waiting for your answer.' : `Couldn't save ${filename} here.` };
    }
  }
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return { ok: true };
  } catch (_) {
    return { ok: false, message: "This browser wouldn't save the file." };
  }
}
