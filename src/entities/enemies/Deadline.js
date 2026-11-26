import Phaser from 'phaser';
import { TUNING as T } from '../../config/tuning.js';
import { fitBody, isAwake, makeShootable, nearPlayer, patrolBounds, patrolStep } from './Enemy.js';

const BASE_SPEED = 35;
const MAX_SPEED = 110;
const ACCEL = 60;     // px/s² while you are near
const NEAR = 150;     // px

// The Deadline (§7): an alarm clock patrolling the ground that speeds up the
// longer you are near it. It doesn't take Motivation; it takes the KN you collected.
export class Deadline extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'deadline');
    scene.add.existing(this);
  }

  init({ range }, { player }) {
    fitBody(this, 'deadline');
    makeShootable(this, T.HP.deadline);
    Object.assign(this, patrolBounds(range, this.body));
    this.player = player;
    this.dir = -1;
    this.speed = BASE_SPEED;
    return this;
  }

  update(_time, delta) {
    if (this.dead) return;
    if (!isAwake(this)) { this.setVelocityX(0); return; }
    const dt = delta / 1000;
    const near = nearPlayer(this, this.player, NEAR);
    this.speed = near
      ? Math.min(MAX_SPEED, this.speed + ACCEL * dt)
      : Math.max(BASE_SPEED, this.speed - ACCEL * dt);
    patrolStep(this, this.speed);
  }
}
