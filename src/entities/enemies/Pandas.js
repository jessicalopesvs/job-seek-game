import Phaser from 'phaser';
import { TUNING as T } from '../../config/tuning.js';
import { fitBody, isAwake, makeShootable, patrolBounds, patrolStep } from './Enemy.js';

// The pandas (Stage 3, a data package with attitude): a grumpy panda cub
// waddling along with a little DataFrame on its back. Low and steady: jump it
// or shoot it. The one Stage 3 minion that simply hurts.
export class Pandas extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'pandas');
    scene.add.existing(this);
  }

  init({ range }) {
    fitBody(this, 'pandas');
    makeShootable(this, T.STAGE3.HP.pandas);
    Object.assign(this, patrolBounds(range, this.body));
    this.dir = -1;
    return this;
  }

  update() {
    if (this.dead) return;
    if (!isAwake(this)) { this.setVelocityX(0); return; }
    patrolStep(this, T.STAGE3.SYNTAX_SPEED);
  }
}
