import Phaser from 'phaser';
import { TUNING as T } from '../../config/tuning.js';
import { fitBody, isAwake, patrolBounds, patrolStep } from './Enemy.js';
import { playSfx } from '../../audio/sfx.js';

const SPEED = 85; // px/s (was 50: too easy to walk away from)
const RELEASE_COOLDOWN = 1.5; // s after letting go before clinging again
const CHATTER = [4, 8];       // s between a child's chatter while it's on screen
const KID_GAP = 1500;         // ms: children never talk over each other

/** One of the three children's voices (shuffled in sfx.js), never two at once. */
export function kidSound(scene) {
  playSfx(scene, 'kid', { gap: KID_GAP, rate: 0.95 + Math.random() * 0.1 });
}

const onScreen = (s) => s.scene.cameras.main.worldView.contains(s.x, s.y);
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
    this.seen = false;  // the first time it comes on screen, it says something
    this.chatterIn = Phaser.Math.FloatBetween(...CHATTER);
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
    this.chatter(dt);
    patrolStep(this, SPEED);
  }

  /** On screen: a word when it first appears, then now and then while it plays. */
  chatter(dt) {
    if (!this.visible || !onScreen(this)) return;
    if (!this.seen) {
      this.seen = true;
      kidSound(this.scene);
      return;
    }
    this.chatterIn -= dt;
    if (this.chatterIn > 0) return;
    this.chatterIn = Phaser.Math.FloatBetween(...CHATTER);
    kidSound(this.scene);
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
