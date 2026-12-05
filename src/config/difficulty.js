// Three difficulty levels for the boss fight, Cuphead-style: they change the
// boss, not the run section. Regular is the brief's tuning (§8).
// No Phaser here: unit-tested.
import { TUNING } from './tuning.js';

const B = TUNING.BOSS;

export const DIFFICULTIES = Object.freeze({
  // Fewer, slower attacks with longer warnings; no signature move
  // (Cuphead's Simple skips the final phase).
  simple: Object.freeze({
    hp: 16, intervalStart: 2.4, intervalEnd: 1.8, speed: 0.85, telegraph: 1.3,
    pressureAt: 0.5, signatureAt: null,
  }),
  regular: Object.freeze({
    hp: B.HP, intervalStart: B.INTERVAL_START, intervalEnd: B.INTERVAL_END, speed: 1, telegraph: 1,
    pressureAt: B.PRESSURE_AT, signatureAt: B.SIGNATURE_AT,
  }),
  // More HP, faster attacks, shorter warnings, combined attacks earlier and
  // General Failure sooner.
  expert: Object.freeze({
    hp: 28, intervalStart: 1.6, intervalEnd: 1.0, speed: 1.2, telegraph: 0.8,
    pressureAt: 0.6, signatureAt: 0.35,
  }),
});

export const DIFFICULTY_ORDER = Object.freeze(['simple', 'regular', 'expert']);
export const DEFAULT_DIFFICULTY = 'regular';

export function difficulty(key) {
  return DIFFICULTIES[key] ?? DIFFICULTIES[DEFAULT_DIFFICULTY];
}

/** The next level left (-1) or right (+1), stopping at the ends. */
export function stepDifficulty(key, dir) {
  const i = DIFFICULTY_ORDER.indexOf(key);
  const next = Math.min(DIFFICULTY_ORDER.length - 1, Math.max(0, (i < 0 ? 1 : i) + dir));
  return DIFFICULTY_ORDER[next];
}
