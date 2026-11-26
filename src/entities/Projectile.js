import Phaser from 'phaser';
import { TUNING as T } from '../config/tuning.js';
import { DEPTH } from '../config/depth.js';

const OFFSCREEN_MARGIN = 32; // px past the screen's edge (hazards may start just outside it)

export class Projectile extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, texture = 'bullet') {
    super(scene, x, y, texture);
    this.setDepth(DEPTH.BULLETS); // default depth 0 would draw under the hall (BG_HALL)
    this.life = 0;
  }

  fire(x, y, dir, { speed = T.BULLET_SPEED, size = T.BULLET_SIZE, lifetime = T.BULLET_LIFETIME, rotate = true } = {}) {
    this.enableBody(true, x, y, true, true);
    this.body.setSize(size.w, size.h, true);
    this.setVelocity(dir.x * speed, dir.y * speed);
    this.setRotation(rotate ? Math.atan2(dir.y, dir.x) : 0); // glyphs (? !) stay upright
    this.clearTint();
    this.life = lifetime;
  }

  kill() {
    this.disableBody(true, true); // back to the pool: inactive, hidden, no body
  }

  update(_time, delta) {
    this.life -= delta / 1000;
    const view = this.scene.cameras.main.worldView;
    const m = this.margin ?? OFFSCREEN_MARGIN;
    const offscreen = this.x < view.x - m || this.x > view.right + m || this.y < view.y - m || this.y > view.bottom + m;
    if (this.life <= 0 || offscreen) this.kill();
  }
}

// Pooled bullets (§11): reused through group.get(), never destroyed.
// `pool.shoot(x, y, dir)` fires one with the pool's settings.
export function createProjectilePool(scene, {
  texture = 'bullet', maxSize = T.BULLET_POOL, speed = T.BULLET_SPEED, size = T.BULLET_SIZE,
  lifetime = T.BULLET_LIFETIME, rotate = true, effects = null, textures = null, margin = OFFSCREEN_MARGIN,
} = {}) {
  const pool = scene.physics.add.group({
    classType: Projectile,
    defaultKey: texture,
    maxSize,
    runChildUpdate: true,
    allowGravity: false,
  });
  // Several textures (Stage 2's skills): each shot takes the next one.
  let looks = textures;
  let next = 0;
  pool.setTextures = (list) => { looks = list; next = 0; };
  pool.shoot = (x, y, dir) => {
    const b = pool.get(x, y);
    if (b && looks?.length) b.setTexture(looks[next++ % looks.length]);
    if (b) {
      b.margin = margin;
      b.fire(x, y, dir, { speed, size, lifetime, rotate });
      b.effects = effects; // what it does to Jessica (null = 1 damage)
    }
    return b;
  };
  return pool;
}
