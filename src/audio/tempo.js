// How fast the stage's track plays during its boss fight (no boss tracks: the
// stage's own speeds up). No Phaser: unit-tested.

/**
 * The rate for a fight `current` / `max` of the way from done (bars count down
 * what's left). One step per stage of the fight: the entrance, then each
 * further third of the bar.
 */
export function bossMusicRate(current, max, rates) {
  const done = max > 0 ? 1 - current / max : 0;
  const step = Math.min(rates.length - 1, Math.floor(done * rates.length));
  return rates[Math.max(0, step)];
}
