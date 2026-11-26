// Shared enemy behaviour, composed into each enemy rather than inherited (§11).
import { TUNING as T } from '../../config/tuning.js';
import { DEPTH } from '../../config/depth.js';
import { PLACEHOLDERS } from '../../config/placeholders.js';
import { Health } from '../../systems/Health.js';
import { deathPop } from '../../systems/DeathPop.js';

/** Physics body from the placeholder rect, so art and hitbox agree. */
export function fitBody(sprite, key) {
  const r = PLACEHOLDERS[key].rect;
  sprite.body.setSize(r.w, r.h, false);
  sprite.body.setOffset(r.x, r.y);
  sprite.setDepth(DEPTH.ENEMIES);
}

/** Adds HP, a white hit flash and the death pop. Bullets call enemy.takeShot(). */
export function makeShootable(enemy, hp) {
  enemy.health = new Health(hp);
  enemy.health.on('died', () => deathPop(enemy));
  enemy.takeShot = () => {
    if (enemy.dead) return;
    enemy.setTintFill(0xffffff);
    enemy.scene.time.delayedCall(T.ENEMY_FLASH_MS, () => enemy.active && enemy.clearTint());
    enemy.health.damage(1);
  };
}

/** True while the enemy is on screen or just outside it. Off-screen enemies wait. */
export function isAwake(sprite) {
  const v = sprite.scene.cameras.main.worldView;
  const m = T.ACTIVATION_MARGIN;
  return sprite.x > v.x - m && sprite.x < v.right + m && sprite.y > v.y - m && sprite.y < v.bottom + m;
}

/** Patrol bounds in px from a column range, kept inside by half the body. */
export function patrolBounds(range, body) {
  const half = body.width / 2;
  return { minX: range[0] * T.TILE + half, maxX: (range[1] + 1) * T.TILE - half };
}

/**
 * One frame of back-and-forth walking inside [minX, maxX]. Turns at the bounds
 * and at anything that blocks the body, so a walker never stands pressed
 * against an edge.
 */
export function patrolStep(enemy, speed) {
  const b = enemy.body;
  if (enemy.x <= enemy.minX || b.blocked.left) enemy.dir = 1;
  else if (enemy.x >= enemy.maxX || b.blocked.right) enemy.dir = -1;
  enemy.setVelocityX(enemy.dir * speed);
  enemy.setFlipX(enemy.dir < 0);
}

export const nearPlayer = (enemy, player, dx, dy = 64) =>
  Math.abs(player.x - enemy.x) < dx && Math.abs(player.y - enemy.y) < dy;
