import Phaser from 'phaser';
import { TUNING as T } from '../../config/tuning.js';
import { deathPop } from '../../systems/DeathPop.js';
import { fitBody, isAwake, makeShootable } from './Enemy.js';

// The Loading spinner (Stage 2): drifts toward you; if it reaches you it sits
// over your head and your fire jams ("loading…"). It takes your shot.
export class LoadingSpinner extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'spinner');
    scene.add.existing(this);
  }

  init(_spawn, { player }) {
    fitBody(this, 'spinner');
    makeShootable(this, T.STAGE2.HP.spinner);
    this.body.setAllowGravity(false);
    this.player = player;
    this.homeY = this.y;
    this.t = Math.random() * 10;
    return this;
  }

  update(_time, delta) {
    if (this.dead) return;
    this.angle += delta * 0.3;
    if (!isAwake(this)) { this.setVelocity(0, 0); return; }
    // Drift toward her chest, never far from its own height, on a loopy
    // wobble (it can't make up its mind, like a page that won't load).
    this.t += delta / 1000;
    const tx = this.player.x;
    const ty = Phaser.Math.Clamp(this.player.y, this.homeY - 24, this.homeY + 24);
    const a = Math.atan2(ty - this.y, tx - this.x);
    const v = T.STAGE2.SPINNER_SPEED;
    this.setVelocity(Math.cos(a) * v, Math.sin(a) * v + Math.sin(this.t * 4) * 45);
  }

  /** It reached her and jammed her fire: it's used up. */
  onTouched() {
    deathPop(this);
  }
}
