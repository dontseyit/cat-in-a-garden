// The soft day: which phase the local clock is in, and the light the renderer lays over the world.
// night 22:00–06:00, dawn 06:00–08:00, day, dusk 18:00–22:00. Always subtle (alpha ≤ 0.3).

const LIGHT = {
  night: { tint: '#1c2a52', alpha: 0.28 },  // a cool dim
  dawn: { tint: '#f0a868', alpha: 0.12 },   // warm, faint
  day: { tint: '#ffffff', alpha: 0 },
  dusk: { tint: '#e0784a', alpha: 0.16 },   // warm
};

/** @param {number} hour local hour, may be fractional @returns {'night'|'dawn'|'day'|'dusk'} */
export function phaseOf(hour) {
  if (hour >= 22 || hour < 6) return 'night';
  if (hour < 8) return 'dawn';
  if (hour >= 18) return 'dusk';
  return 'day';
}

/** Phase for a timestamp in ms (local time). */
export function phaseAt(ms) {
  const d = new Date(ms);
  return phaseOf(d.getHours() + d.getMinutes() / 60);
}

/** @returns {{phase:string, tint:string, alpha:number}} a fresh light object for the phase */
export function lightOf(phase) {
  return { phase, ...LIGHT[phase] };
}
