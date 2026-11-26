import Phaser from 'phaser';
import { TUNING as T } from '../../config/tuning.js';
import { fitBody, isAwake, makeShootable, nearPlayer, patrolBounds, patrolStep } from './Enemy.js';

const SPEED = 45;
const PACE_SPEED = 28; // px/s, walking his range while you are out of reach
const SIGHT = 180;     // px

// The supervisor (§7): walks toward you and pushes you back. No damage.
// He is "revise it all again". When you're out of sight or past the end of his
// range he paces it instead of freezing at the edge.
export class Supervisor extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'supervisor');
    scene.add.existing(this);
  }

  init({ range }, { player }) {
    fitBody(this, 'supervisor');
    makeShootable(this, T.HP.supervisor);
    Object.assign(this, patrolBounds(range, this.body));
    this.player = player;
    this.dir = -1;
    return this;
  }

  update() {
    if (this.dead) return;
    if (!isAwake(this)) { this.setVelocityX(0); return; }

    const p = this.player;
    const reachable = p.x > this.minX && p.x < this.maxX;
    if (nearPlayer(this, p, SIGHT, 48) && reachable) {
      this.dir = p.x < this.x ? -1 : 1;
      this.setVelocityX(this.dir * SPEED);
      this.setFlipX(this.dir < 0);
    } else {
      patrolStep(this, PACE_SPEED);
    }
  }
}
