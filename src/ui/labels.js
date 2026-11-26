// On-screen names (§9). Set USE_THEMED_LABELS to false for neutral terms
// without touching a scene.
export const USE_THEMED_LABELS = true;

const THEMED = Object.freeze({
  motivation: 'MOTIVATION',
  caffeine: 'CAFFEINE',
  kn: 'KN',
  retry: 'Resubmit Application',
  approved: 'APPROVED',
  bossHp: "Panel's Patience",
  playAgain: 'Apply Again',
});

const NEUTRAL = Object.freeze({
  motivation: 'HEALTH',
  caffeine: 'DASH',
  kn: 'ITEMS',
  retry: 'Retry',
  approved: 'STAGE CLEAR',
  bossHp: 'BOSS',
  playAgain: 'Play Again',
});

/** Fixed: not behind the flag. */
export const BURNED_OUT = 'BURNED OUT';

export function labelsFor(themed) {
  return themed ? THEMED : NEUTRAL;
}

export const LABELS = labelsFor(USE_THEMED_LABELS);
