// How the cat feels: valence, arousal, irritation and fear with slow decay, and the mood derived from
// needs and emotion with hysteresis (a mood holds at least MOOD.hold seconds and leaves only past a margin).

import { EMOTION, MOOD } from './tuning.js';

/** @returns {{valence:number, arousal:number, irritation:number, fear:number, grumpyUntil:number}} */
export function createEmotion() {
  return { valence: 0.1, arousal: 0.2, irritation: 0, fear: 0, grumpyUntil: -1 };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const toward = (v, base, halfLife, dt) => base + (v - base) * Math.pow(0.5, dt / halfLife);

/** Add a push such as EMOTION.push.fright. */
export function push(em, p) {
  if (p.valence) em.valence = clamp(em.valence + p.valence, -1, 1);
  if (p.arousal) em.arousal = clamp(em.arousal + p.arousal, 0, 1);
  if (p.irritation) em.irritation = clamp(em.irritation + p.irritation, 0, 1);
  if (p.fear) em.fear = clamp(em.fear + p.fear, 0, 1);
}

/** Decay toward rest. @param {string} phase day phase (sets the resting arousal) */
export function settle(em, dt, phase) {
  em.valence = toward(em.valence, 0, EMOTION.valenceHalfLife, dt);
  em.arousal = toward(em.arousal, EMOTION.arousalBase[phase] ?? 0.2, EMOTION.arousalHalfLife, dt);
  em.fear = toward(em.fear, 0, EMOTION.fearHalfLife, dt);
  em.irritation = Math.max(0, em.irritation - EMOTION.irritationDecay * dt);
}

export const grumpy = (em, t) => t < em.grumpyUntil;

/** Mood ids in the old priority order, with label and tone. */
export const MOODS = {
  paused: ['Paused', 'calm'], scared: ['Scared', 'bad'], grumpy: ['Grumpy', 'bad'], asleep: ['Asleep', 'calm'],
  hungry: ['Hungry', 'warn'], thirsty: ['Thirsty', 'warn'], sleepy: ['Sleepy', 'calm'], lonely: ['Lonely', 'warn'],
  bored: ['Bored', 'warn'], happy: ['Happy', 'good'], playful: ['Playful', 'good'], content: ['Content', 'good'],
  restless: ['Restless', 'warn'],
};
const ORDER = ['paused', 'scared', 'grumpy', 'asleep', 'hungry', 'thirsty', 'sleepy', 'lonely', 'bored', 'happy', 'playful'];
const AT_ONCE = new Set(['paused', 'scared', 'grumpy', 'asleep']);  // state moods switch without waiting

/**
 * Activation of each priority mood (≥ 1 means it applies).
 * @param {{paused,scared,grumpy,asleep,heart,playing,needs,em,foodOut:boolean}} s foodOut: no food the cat can get
 */
function activations(s) {
  const n = s.needs;
  return {
    paused: s.paused ? 2 : 0,
    scared: s.scared ? 2 : s.em.fear / 0.6,
    grumpy: s.grumpy ? 2 : 0,
    asleep: s.asleep ? 2 : 0,
    hungry: s.foodOut ? n.hunger / 85 : 0,
    thirsty: n.thirst / 85,
    sleepy: (100 - n.energy) / 80,
    lonely: (100 - n.love) / 75,
    bored: (100 - n.fun) / 75,
    happy: s.heart ? 2 : s.em.valence / 0.5,
    playful: s.playing ? 2 : 0,
  };
}

/** @returns {{id:string, since:number}} */
export const createMood = () => ({ id: 'content', since: -Infinity });

/**
 * Update the mood with hysteresis. Returns true when it changed.
 * @param {{id:string, since:number}} mood (mutated) @param {object} s see activations() @param {number} t sim seconds
 */
export function updateMood(mood, s, t) {
  const a = activations(s);
  let target = ORDER.find((id) => a[id] >= 1);
  if (!target) {
    const n = s.needs, avg = (n.energy + (100 - n.thirst) + (100 - n.hunger) + n.fun + n.love) / 5 + s.em.valence * 15;
    const slack = (id) => (mood.id === id ? MOOD.avgMargin : 0);
    target = avg > 72 - slack('happy') ? 'happy' : avg > 50 - slack('content') ? 'content' : 'restless';
  }
  if (target === mood.id) return false;
  const now = AT_ONCE.has(target) || AT_ONCE.has(mood.id);
  if (!now) {
    if (t - mood.since < MOOD.hold) return false;
    const cur = ORDER.indexOf(mood.id), tgt = ORDER.indexOf(target);
    const outranked = cur >= 0 && (tgt < 0 || tgt > cur);  // the new one is lower priority: current faded
    if (outranked && a[mood.id] >= 1 - MOOD.margin) return false;
  }
  mood.id = target; mood.since = t;
  return true;
}
