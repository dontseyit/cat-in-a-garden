// The five needs (energy, hunger, thirst, fun, love; 0..100): drift while the sim runs, pins when the world
// cannot meet a need, and the coarse catch-up for time spent away.

import { RATE, AWAY, GAIN, NEED_KEYS } from './tuning.js';
import { phaseAt } from '../clock.js';

const clamp = (v) => Math.max(0, Math.min(100, v));

/** Fun from playing alone: worth more when bored, little when already happy, so only you can fill it up. */
export function amuse(n, amount) {
  n.fun = clamp(n.fun + amount * 2 * (1 - n.fun / 100));
}

/**
 * One step of drift.
 * @param {object} n needs (mutated)
 * @param {number} dt seconds
 * @param {{asleep:boolean, loafing:boolean, effort:'idle'|'walk'|'play', night:boolean, traits:object,
 *   hasWater:boolean, hasFood:boolean}} c
 */
export function drift(n, dt, c) {
  const m = dt / 60, T = c.traits;
  if (c.asleep) n.energy += RATE.energyNap * (c.night ? RATE.napNight : 1) * m;
  else {
    const base = c.effort === 'play' ? RATE.energyPlay : c.effort === 'walk' ? RATE.energyWalk : RATE.energyIdle;
    n.energy -= base * (0.85 + T.lazy * 0.3) * (c.night ? RATE.nightDrain : 1) * m;
    if (c.loafing) n.energy += RATE.energyLoaf * m;
  }
  n.thirst = c.hasWater ? n.thirst + RATE.thirst * m : 0;
  n.hunger = c.hasFood ? n.hunger + RATE.hunger * m : 0;
  n.fun -= (c.asleep ? RATE.funAsleep : RATE.fun * (0.7 + T.playful * 0.6)) * m;
  n.love -= (c.asleep ? RATE.loveAsleep : RATE.love * (0.6 + T.affectionate * 0.8)) * m;
  for (const k of NEED_KEYS) n[k] = clamp(n[k]);
}

/**
 * Coarse time away: sleeps the share its energy needs (more at night), eats from the bowl when hungry,
 * drinks if there is water, fun and love fall slowly. Never sick, never gone.
 * @param {object} n needs (mutated) @param {number} seconds already capped by the caller
 * @param {{traits:object, hasWater:boolean, hasFood:boolean, bowl:number, startMs:number}} c
 * @returns {number} the bowl level afterwards
 */
export function catchUp(n, seconds, c) {
  let bowl = c.bowl, asleep = n.energy < AWAY.sleepBelow;
  const T = c.traits;
  for (let s = 0; s < seconds; s += AWAY.chunk) {
    const dt = Math.min(AWAY.chunk, seconds - s), m = dt / 60;
    const night = phaseAt(c.startMs + s * 1000) === 'night';
    if (asleep) {
      n.energy += RATE.energyNap * (night ? RATE.napNight : 1) * m;
      if (n.energy >= 100) asleep = false;
    } else {
      n.energy -= RATE.energyIdle * (0.85 + T.lazy * 0.3) * (night ? RATE.nightDrain : 1) * m;
      if (n.energy < (night ? AWAY.nightSleepBelow : AWAY.sleepBelow)) asleep = true;
    }
    n.thirst = c.hasWater ? n.thirst + RATE.thirst * m : 0;
    n.hunger = c.hasFood ? n.hunger + RATE.hunger * m : 0;
    if (c.hasWater && !asleep && n.thirst > AWAY.drinkAbove) n.thirst = 0;
    if (c.hasFood && !asleep && n.hunger > AWAY.eatAbove && bowl > 0) {
      const eat = Math.min(n.hunger, bowl / GAIN.bowlPerHunger);
      n.hunger -= eat; bowl = Math.max(0, bowl - eat * GAIN.bowlPerHunger);
    }
    const slow = asleep ? 1 : AWAY.slow;
    n.fun -= (asleep ? RATE.funAsleep : RATE.fun * (0.7 + T.playful * 0.6)) * slow * m;
    n.love -= (asleep ? RATE.loveAsleep : RATE.love * (0.6 + T.affectionate * 0.8)) * slow * m;
    for (const k of NEED_KEYS) n[k] = clamp(n[k]);
  }
  return bowl;
}
