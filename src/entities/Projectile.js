import Phaser from 'phaser';
import { TUNING as T } from '../config/tuning.js';
import { DEPTH } from '../config/depth.js';
import { shotHitsWall } from '../level/solid.js';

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
    this.prev = { x, y }; // where it was last frame: the wall check covers the way in between
  }

  kill() {
    this.disableBody(true, true); // back to the pool: inactive, hidden, no body
  }

  update(_time, delta) {
    this.life -= delta / 1000;
    const view = this.scene.cameras.main.worldView;
    const m = this.margin ?? OFFSCREEN_MARGIN;
    const offscreen = this.x < view.x - m || this.x > view.right + m || this.y < view.y - m || this.y > view.bottom + m;
    // Into a wall: gone, wherever it started (the ground collider alone let
    // shots fired from inside a step, or grazing its top, fly through it).
    const from = this.prev ?? { x: this.x, y: this.y };
    const inWall = shotHitsWall(this.walls, from.x, from.y, this.x, this.y, this.body.width, this.body.height);
    this.prev = { x: this.x, y: this.y };
    if (this.life <= 0 || offscreen || inWall) this.kill();
  }
}

// Pooled bullets (§11): reused through group.get(), never destroyed.
// `pool.shoot(x, y, dir, from)` fires one with the pool's settings. `from`, a
// point behind the muzzle (the shooter's centre): a wall in between stops the
// shot there, so a gun pressed against a step doesn't fire through it.
// `walls`: the tile layer shots stop in (the stage's ground by default).
export function createProjectilePool(scene, {
  texture = 'bullet', maxSize = T.BULLET_POOL, speed = T.BULLET_SPEED, size = T.BULLET_SIZE,
  lifetime = T.BULLET_LIFETIME, rotate = true, effects = null, textures = null, margin = OFFSCREEN_MARGIN,
  walls = scene.world?.ground ?? null,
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
  pool.shoot = (x, y, dir, from = null) => {
    const b = pool.get(x, y);
    if (b && looks?.length) b.setTexture(looks[next++ % looks.length]);
    if (b) {
      b.margin = margin;
      b.walls = walls;
      b.fire(x, y, dir, { speed, size, lifetime, rotate });
      b.effects = effects; // what it does to Jessica (null = 1 damage)
      // Fired into the wall (the muzzle past its face): it stops there.
      if (from && shotHitsWall(walls, from.x, from.y, x, y, b.body.width, b.body.height)) b.kill();
    }
    return b;
  };
  return pool;
}
