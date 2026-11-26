// What touching an enemy does to Jessica (§7). Four effects, any mix:
//   damage: Motivation lost        knockback: pushed away, no damage
//   slow:   { factor, time }       steal:     KN taken
// No Phaser here, so the rules are unit-tested.
import { TUNING as T } from '../config/tuning.js';

/**
 * Applies `effects` from `enemy` to `player`. Returns true if anything happened.
 * The dash dodges every contact effect, and each enemy has its own cooldown so
 * sustained contact doesn't drain you every frame.
 */
export function applyContact({ player, enemy, effects, state, now }) {
  if (player.dashing || player.health.isDead) return false;
  if ((enemy.contactReadyAt ?? 0) > now) return false;
  enemy.contactReadyAt = now + T.CONTACT_COOLDOWN;

  if (effects.damage) player.hurt(effects.damage); // respects post-hit i-frames
  if (effects.steal) state.stealKN(effects.steal);
  if (effects.knockback) player.knockback(enemy.x);
  if (effects.slow) player.slow(effects.slow.factor, effects.slow.time);
  return true;
}

export const CONTACT = Object.freeze({
  child: { slow: { factor: T.CHILD_SLOW_FACTOR, time: T.CHILD_SLOW_TIME } },
  exam: { damage: 1 },
  deadline: { steal: 1, knockback: true },
  supervisor: { knockback: true },
  book: { damage: 1 },
  droppedBook: { damage: 1 },
});
