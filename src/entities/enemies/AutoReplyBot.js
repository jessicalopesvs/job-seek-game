import Phaser from 'phaser';
import { TUNING as T } from '../../config/tuning.js';
import { fitBody, isAwake, makeShootable, nearPlayer, patrolBounds, patrolStep } from './Enemy.js';

const RANGE = 240;
const COOLDOWN = 2.4;
const TELEGRAPH = 0.5;
const WALK = 30;    // px/s: it stomps about between shots
const CHEST = 40; // px above its feet: head height, so a crouch (30 px) passes under

// The Auto-reply bot (Stage 2): stomps up and down its patch, then stops,
// turns to you and fires "Thank you for applying" envelopes straight at you. The only Stage 2 minion that simply wants to hit you.
export class AutoReplyBot extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'autoReply');
    scene.add.existing(this);
  }

  init({ range, col }, { player, mail }) {
    fitBody(this, 'autoReply');
    Object.assign(this, patrolBounds(range ?? [col, col], this.body));
    this.dir = Math.random() < 0.5 ? -1 : 1;
    makeShootable(this, T.STAGE2.HP.autoReply);
    this.player = player;
    this.mail = mail;
    this.cooldown = 1;
    this.telegraph = 0;
    return this;
  }

  update(_time, delta) {
    if (this.dead) return;
    this.setVelocityX(0);
    if (!isAwake(this)) return;
    const dt = delta / 1000;
    if (this.telegraph > 0) { // planted, facing her, about to fire
      this.setFlipX(this.player.x < this.x);
      this.anims.pause();
      this.telegraph -= dt;
      if (this.telegraph <= 0) this.fire();
      return;
    }
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.cooldown === 0 && nearPlayer(this, this.player, RANGE, 80)) {
      this.telegraph = TELEGRAPH;
      this.setTint(0xff8080);
      return;
    }
    if (this.maxX > this.minX) {
      patrolStep(this, WALK);
      this.anims.resume();
    } else {
      this.setFlipX(this.player.x < this.x);
    }
  }

  fire() {
    this.clearTint();
    this.cooldown = COOLDOWN;
    const dir = { x: this.player.x < this.x ? -1 : 1, y: 0 };
    this.mail.shoot(this.x + dir.x * 12, this.body.bottom - CHEST, dir);
  }
}
