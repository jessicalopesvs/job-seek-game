import Phaser from 'phaser';
import { TUNING as T } from '../../config/tuning.js';
import { fitBody, isAwake, patrolBounds, patrolStep } from './Enemy.js';

const SPEED = 50;
const RELEASE_COOLDOWN = 1.5; // s after letting go before clinging again

// The childminding shift (§7). No HP, no damage, and never shot: there is no
// bullet overlap with the children group at all. It clings and holds you.
export class Child extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'child');
    scene.add.existing(this);
  }

  init({ range }) {
    fitBody(this, 'child');
    Object.assign(this, patrolBounds(range, this.body));
    this.dir = 1;
    this.clingTo = null;
    this.clingTime = 0;
    this.readyAt = 0;
    return this;
  }

  /** Called on contact with the player. Returns true if it grabbed on. */
  grab(player, now) {
    if (this.clingTo || now < this.readyAt || player.dashing) return false;
    this.clingTo = player;
    this.clingTime = T.CHILD_SLOW_TIME;
    this.body.setAllowGravity(false);
    this.body.setVelocity(0, 0);
    return true;
  }

  update(_time, delta) {
    const dt = delta / 1000;
    if (this.clingTo) {
      const p = this.clingTo;
      this.setPosition(p.x - p.facing * 8, p.body.bottom - this.height / 2); // at her feet
      this.setFlipX(p.facing < 0);
      this.clingTime -= dt;
      if (this.clingTime <= 0 || p.dashing) this.release();
      return;
    }
    if (!isAwake(this)) { this.setVelocityX(0); return; }
    patrolStep(this, SPEED);
  }

  release() {
    const p = this.clingTo;
    this.clingTo = null;
    this.readyAt = this.scene.time.now / 1000 + RELEASE_COOLDOWN;
    this.body.setAllowGravity(true);
    this.x = Phaser.Math.Clamp(this.x, this.minX, this.maxX);
    this.dir = this.x < p.x ? -1 : 1; // run off the other way
  }
}
