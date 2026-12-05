import Phaser from 'phaser';
import { TUNING as T } from '../../config/tuning.js';
import { fitBody, isAwake, makeShootable, nearPlayer, patrolBounds } from './Enemy.js';

const S = T.STAGE3;

// The numpy (Stage 3, an array package): a floating cube of glowing dots
// that blinks exactly one index toward you, every beat — never quite where
// you aimed (an off-by-one, the classic IndexError). Between blinks it hovers.
// Touching it costs Motivation and pushes you back.
export class Numpy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'numpy');
    scene.add.existing(this);
  }

  init({ range }, { player }) {
    fitBody(this, 'numpy');
    makeShootable(this, S.HP.numpy);
    this.body.setAllowGravity(false);
    Object.assign(this, patrolBounds(range, this.body));
    this.player = player;
    this.timer = S.OFFBYONE_HOP;
    this.homeY = this.y;
    this.hoverY = this.y;
    this.t = Math.random() * 10;
    return this;
  }

  update(_time, delta) {
    if (this.dead) return;
    this.setVelocity(0, 0);
    this.t += delta / 1000;
    this.y = this.hoverY + Math.sin(this.t * 5) * 3; // hovering, wings buzzing
    if (!isAwake(this) || !nearPlayer(this, this.player, 260, 110)) return;
    this.timer -= delta / 1000;
    if (this.timer > 0) return;
    this.timer = S.OFFBYONE_HOP;
    const dir = this.player.x < this.x ? -1 : 1;
    const x = Phaser.Math.Clamp(this.x + dir * T.TILE, this.minX, this.maxX);
    // Half a tile up or down toward her chest too, never far from its own height.
    const dy = Math.sign(this.player.y - 10 - this.hoverY) * T.TILE / 2;
    const y = Phaser.Math.Clamp(this.hoverY + dy, this.homeY - T.TILE, this.homeY + T.TILE / 2);
    this.setFlipX(dir < 0); // the art faces right
    if (x === this.x && y === this.hoverY) return;
    // A blink, not a flight: fade out, appear one tile over.
    this.scene.tweens.add({
      targets: this, alpha: 0.2, duration: 70, yoyo: true,
      onYoyo: () => { if (!this.dead) { this.hoverY = y; this.body.reset(x, y); } },
    });
  }
}
