import Phaser from 'phaser';
import { TUNING as T } from '../../config/tuning.js';
import { fitBody, isAwake, makeShootable, nearPlayer } from './Enemy.js';

const RANGE = 220;        // px, starts its attack inside this
const COOLDOWN = 2.2;     // s between shots
const TELEGRAPH = 0.5;    // s of shaking before it fires

// The surprise exam (§7): hovers and sways slowly, telegraphs, fires straight.
// The only enemy in the stage that simply wants to hit you.
export class Exam extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'exam');
    scene.add.existing(this);
  }

  init(_spawn, { player, shots }) {
    fitBody(this, 'exam');
    makeShootable(this, T.HP.exam);
    this.body.setAllowGravity(false);
    this.player = player;
    this.shots = shots;
    this.base = { x: this.x, y: this.y };
    this.t = Math.random() * 10;
    this.cooldown = 1;
    this.telegraph = 0;
    return this;
  }

  update(_time, delta) {
    if (this.dead || !isAwake(this)) return;
    const dt = delta / 1000;
    this.t += dt;
    // Papers don't hang frozen: a slow drift, ±4 px vertically keeps it on 28-36 (§7).
    const shake = this.telegraph > 0 ? Math.sin(this.t * 60) * 1.5 : 0;
    this.setPosition(this.base.x + Math.sin(this.t * 1.3) * 6 + shake, this.base.y + Math.sin(this.t * 2.1) * 4);
    this.setFlipX(this.player.x < this.x);

    if (this.telegraph > 0) {
      this.telegraph -= dt;
      if (this.telegraph <= 0) this.fire();
      return;
    }
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.cooldown === 0 && nearPlayer(this, this.player, RANGE, 96)) {
      this.telegraph = TELEGRAPH;
      this.setTint(0xff8080);
    }
  }

  fire() {
    this.clearTint();
    this.cooldown = COOLDOWN;
    const dir = { x: this.player.x < this.x ? -1 : 1, y: 0 };
    this.shots.shoot(this.x + dir.x * 12, this.y - 8, dir); // head height: a crouch ducks it
  }
}
