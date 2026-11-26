// What touching an enemy does to Jessica (§7). Effects, any mix (plus jam,
// Stage 2):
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
  if (effects.jam) player.jam(effects.jam);
  return true;
}

/**
 * A projectile or hazard touching Jessica. `effects` defaults to 1 damage.
 * Returns true if it landed (the caller removes the hazard).
 */
export function applyHazard(player, effects = { damage: 1 }) {
  if (player.dashing || player.health.isDead) return false;
  if (effects.jam) {
    player.jam(effects.jam);
    return true;
  }
  return player.hurt(effects.damage ?? 1);
}

export const CONTACT = Object.freeze({
  child: { slow: { factor: T.CHILD_SLOW_FACTOR, time: T.CHILD_SLOW_TIME } },
  exam: { damage: 1 },
  deadline: { steal: 1, knockback: true },
  supervisor: { knockback: true },
  book: { damage: 1 },
  droppedBook: { damage: 1 },
  // Stage 2
  spinner: { jam: T.JAM_TIME },
  // The scammer and the ghosting recruiter wear her down (Motivation), they
  // don't shove her: only the supervisor pushes, and children cling.
  ghost: { damage: 1 },
  autoReply: { damage: 1 },
  scam: { damage: 1 }, // he backs off after it himself (ScamOffer.onTouched)
  // Stage 3
  pandas: { damage: 1 },
  cloudTimeout: { damage: 1 },
  overfitBot: { damage: 1 },
  numpy: { damage: 1, knockback: true },
});
