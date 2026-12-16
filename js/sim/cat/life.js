// The cat's life with you: bond and its levels, wishes, gift tallies, favourite spots, the slow bond fade
// while away, and the meta.life record the app persists.

import { BOND, WISH, AWAY } from './tuning.js';

/** Bond level index 0..3 for a bond value. */
export const levelOf = (bond) => BOND.reduce((lv, b, i) => (bond >= b.at ? i : lv), 0);
export const levelLabel = (lv) => BOND[lv].label;

/**
 * Change the bond (rounded to 0.1, 0..100).
 * @returns {number} the new level if it went up, else -1
 */
export function addBond(life, d) {
  const before = levelOf(life.bond);
  life.bond = Math.max(0, Math.min(100, Math.round((life.bond + d) * 10) / 10));
  const after = levelOf(life.bond);
  return after > before ? after : -1;
}

/** Bond fade after days away: only past AWAY.fadeAfterDays, never below the start of the level reached. */
export function fadeBond(life, awayMs) {
  const days = awayMs / 86400000 - AWAY.fadeAfterDays;
  if (days <= 0) return;
  const floor = BOND[levelOf(life.bond)].at;
  life.bond = Math.max(floor, Math.round((life.bond - days * AWAY.fadePerDay) * 10) / 10);
}

/** A good thing happened here: remember the spot (merges within one step; keeps the best five). */
export function likeSpot(life, x, y, by = 1) {
  const f = life.favs.find((s) => Math.abs(s.x - x) + Math.abs(s.y - y) <= 1);
  if (f) f.s = Math.min(999, f.s + by); else life.favs.push({ x, y, s: by });
  life.favs.sort((a, b) => b.s - a.s);
  life.favs.length = Math.min(life.favs.length, 5);
}

/** Count a collected gift. */
export function keepGift(life, kind) {
  life.gifts[kind] = Math.min(9999, (life.gifts[kind] || 0) + 1);
}

/**
 * Which wish (if any) the cat would start now (facts 5.7).
 * @returns {'food'|'play'|'pets'|null}
 */
export function wishNow(needs, { hasBowl, bowl }) {
  if (hasBowl && bowl <= 0 && needs.hunger > WISH.foodHunger) return 'food';
  if (needs.fun < WISH.playFun && needs.energy > WISH.playEnergy) return 'play';
  if (needs.love < WISH.petsLove) return 'pets';
  return null;
}

/** The record saved as meta.life. */
export function lifeRecord(life, needs, at) {
  const r = (v) => Math.round(v * 10) / 10;
  return {
    traits: { ...life.traits }, bond: life.bond, bowl: r(life.bowl), gifts: { ...life.gifts },
    favs: life.favs.map((f) => ({ x: f.x, y: f.y, s: r(f.s) })),
    needs: { energy: r(needs.energy), hunger: r(needs.hunger), thirst: r(needs.thirst), fun: r(needs.fun), love: r(needs.love) },
    at,
  };
}
