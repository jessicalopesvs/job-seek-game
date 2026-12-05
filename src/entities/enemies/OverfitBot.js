import Phaser from 'phaser';
import { DEPTH } from '../../config/depth.js';
import { TUNING as T } from '../../config/tuning.js';
import { fitBody, isAwake, makeShootable, nearPlayer, patrolBounds, patrolStep } from './Enemy.js';

const RANGE = 230;
const COOLDOWN = 2.6;
const TELEGRAPH = 0.5;
const WALK = 38;  // px/s between questions
const CHEST = 40; // px above its feet: head height, crouch (30 px) under the bubble

// The Overfit bot (Stage 3, a machine-learning package gone smug): a boxy
// robot with a neural net on its chest that paces about, then stops, turns to
// you and sends a slow "acc 100%?" bubble (it aced its training data and
// learned nothing). Its bubbles cost Motivation. A machine: shot down.
export class OverfitBot extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'overfitBot');
    scene.add.existing(this);
  }

  init({ range, col }, { player, talk }) {
    fitBody(this, 'overfitBot');
    Object.assign(this, patrolBounds(range ?? [col, col], this.body));
    this.dir = Math.random() < 0.5 ? -1 : 1;
    makeShootable(this, T.STAGE3.HP.overfitBot); // a robot: shot down, like the auto-reply bot
    this.player = player;
    this.talk = talk;
    this.cooldown = 1;
    this.telegraph = 0;
    return this;
  }

  update(_time, delta) {
    if (this.dead) return;
    this.setVelocityX(0);
    if (!isAwake(this)) return;
    const dt = delta / 1000;
    if (this.telegraph > 0) { // stopped, facing her, about to ask
      this.setFlipX(this.player.x < this.x); // the art faces right
      this.anims.pause();
      this.telegraph -= dt;
      if (this.telegraph <= 0) this.fire();
      return;
    }
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.cooldown === 0 && nearPlayer(this, this.player, RANGE, 80)) {
      this.telegraph = TELEGRAPH;
      this.setTint(0xd8b4fe);
      return;
    }
    if (this.maxX > this.minX) {
      patrolStep(this, WALK);
      this.anims.resume();
    } else {
      this.setFlipX(this.player.x < this.x);
    }
  }

  /** A line over their head for a moment (entering from behind: "One more thing!"). */
  say(text) {
    this.bubble?.destroy();
    const b = this.scene.add.text(this.x, this.y - this.displayHeight / 2 - 2, text, {
      fontFamily: 'monospace', fontSize: '8px', color: '#1a1a1a', backgroundColor: '#f5f3ff',
      padding: { x: 2, y: 1 }, align: 'center',
    }).setOrigin(0.5, 1).setDepth(DEPTH.BULLETS);
    this.bubble = b;
    const follow = () => b.active && this.active && b.setPosition(this.x, this.y - this.displayHeight / 2 - 2);
    this.scene.events.on('postupdate', follow);
    this.scene.time.delayedCall(1500, () => {
      this.scene?.events.off('postupdate', follow);
      if (this.bubble === b) this.bubble = null;
      b.destroy();
    });
  }

  fire() {
    this.clearTint();
    this.cooldown = COOLDOWN;
    const dir = { x: this.player.x < this.x ? -1 : 1, y: 0 };
    this.talk.shoot(this.x + dir.x * 14, this.body.bottom - CHEST, dir);
  }
}
