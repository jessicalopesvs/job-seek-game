import Phaser from 'phaser';
import { TUNING as T } from '../config/tuning.js';
import { DEPTH } from '../config/depth.js';

const OFFSCREEN_MARGIN = 32;

export class Projectile extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, texture = 'bullet') {
    super(scene, x, y, texture);
    this.setDepth(DEPTH.BULLETS); // default depth 0 would draw under the hall (BG_HALL)
    this.life = 0;
  }

  fire(x, y, dir, speed = T.BULLET_SPEED, size = T.BULLET_SIZE) {
    this.enableBody(true, x, y, true, true);
    this.body.setSize(size.w, size.h, true);
    this.setVelocity(dir.x * speed, dir.y * speed);
    this.setRotation(Math.atan2(dir.y, dir.x));
    this.life = T.BULLET_LIFETIME;
  }

  kill() {
    this.disableBody(true, true); // back to the pool: inactive, hidden, no body
  }

  update(_time, delta) {
    this.life -= delta / 1000;
    const view = this.scene.cameras.main.worldView;
    const offscreen = this.x < view.x - OFFSCREEN_MARGIN || this.x > view.right + OFFSCREEN_MARGIN
      || this.y < view.y - OFFSCREEN_MARGIN || this.y > view.bottom + OFFSCREEN_MARGIN;
    if (this.life <= 0 || offscreen) this.kill();
  }
}

// Pooled bullets (§11): reused through group.get(), never destroyed.
// `pool.shoot(x, y, dir)` fires one with the pool's speed and body size.
export function createProjectilePool(scene, {
  texture = 'bullet', maxSize = T.BULLET_POOL, speed = T.BULLET_SPEED, size = T.BULLET_SIZE,
} = {}) {
  const pool = scene.physics.add.group({
    classType: Projectile,
    defaultKey: texture,
    maxSize,
    runChildUpdate: true,
    allowGravity: false,
  });
  pool.shoot = (x, y, dir) => {
    const b = pool.get(x, y);
    if (b) b.fire(x, y, dir, speed, size);
    return b;
  };
  return pool;
}
