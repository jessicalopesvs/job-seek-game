import Phaser from 'phaser';
import { DEPTH } from '../../config/depth.js';
import { TUNING as T } from '../../config/tuning.js';
import { fitBody, isAwake, makeShootable, nearPlayer } from './Enemy.js';

const DROP_RANGE = 120;    // px, horizontal distance at which it starts dropping
const DROP_COOLDOWN = 1.8; // s
const LIE_TIME = 1.2;      // s a dropped book stays on the ground
const MAX_THROW = 120;     // px/s, horizontal speed cap when aiming a drop

// The flying book (§7): hovers high and drifts, dropping books onto you.
// It sits above the straight shot line on purpose: the answer is the up-diagonal.
export class FlyingBook extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'book');
    scene.add.existing(this);
  }

  init(_spawn, { player, droppedBooks }) {
    fitBody(this, 'book');
    makeShootable(this, T.HP.book);
    this.body.setAllowGravity(false);
    this.player = player;
    this.droppedBooks = droppedBooks;
    this.base = { x: this.x, y: this.y };
    this.t = Math.random() * 10;
    this.cooldown = 0.6;
    return this;
  }

  update(_time, delta) {
    if (this.dead || !isAwake(this)) return;
    const dt = delta / 1000;
    this.t += dt;
    this.setPosition(this.base.x + Math.sin(this.t * 0.8) * 24, this.base.y + Math.sin(this.t * 3) * 3);
    this.setFlipX(this.player.x < this.x);

    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.cooldown === 0 && nearPlayer(this, this.player, DROP_RANGE, T.BOOK_FLY_HEIGHT + 64)) {
      this.cooldown = DROP_COOLDOWN;
      const startY = this.y + 12;
      const b = new DroppedBook(this.scene, this.x, startY);
      this.droppedBooks.add(b);
      b.launch(this.aimAt(startY));
    }
  }

  // Horizontal speed that lands the book where Jessica is standing now.
  // Readable: step aside once it's thrown and it misses.
  aimAt(startY) {
    const fall = Math.max(8, this.player.body.bottom - startY);
    const time = Math.sqrt((2 * fall) / T.GRAVITY);
    const vx = (this.player.x - this.x) / time;
    return Math.max(-MAX_THROW, Math.min(MAX_THROW, vx));
  }
}

// A book on the ground in front of you: jump it or take the hit.
export class DroppedBook extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'dropped_book');
    scene.add.existing(this);
    this.setDepth(DEPTH.ENEMIES);
  }

  launch(vx) {
    this.setVelocity(vx, 0);
    this.lie = LIE_TIME;
  }

  update(_time, delta) {
    if (!this.body?.blocked.down) return;
    this.setVelocityX(0);
    this.lie -= delta / 1000;
    if (this.lie <= 0) this.destroy();
  }
}
