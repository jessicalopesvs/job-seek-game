import Phaser from 'phaser';
import { PLAYER_ART } from '../config/playerArt.js';
import { TUNING as T } from '../config/tuning.js';
import { Health } from '../systems/Health.js';
import { aimName, aimVector, bodyFor, selectAnimation } from './playerLogic.js';

export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, controls, bullets, motivation = T.MOTIVATION_MAX) {
    super(scene, x, y, PLAYER_ART.texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.controls = controls;
    this.bullets = bullets;
    this.facing = 1;
    this.crouching = false;
    this.health = new Health(T.MOTIVATION_MAX, motivation); // Motivation (§4)

    this.dashTime = 0;
    this.dashCooldown = 0;
    this.shootCooldown = 0;
    this.hitPoseTime = 0;
    this.iframeTime = 0;
    this.slowTime = 0;
    this.slowFactor = 1;
    this.lockTime = 0; // no steering after a knockback
    this.shootPoseTime = 0;
    this.aim = 'straight';

    this.jumpStats = { rise: 0, distance: 0 }; // last completed jump, for the debug overlay
    this.air = null;

    this.applyBody(false);
    this.play('idle');
  }

  get dashing() { return this.dashTime > 0; }
  get grounded() { return this.body.blocked.down || this.body.touching.down; }
  get isInvulnerable() { return this.dashing || this.iframeTime > 0; }
  /** Caffeine meter, 0 (just dashed) to 1 (ready). */
  get caffeine() { return this.dashing ? 0 : 1 - this.dashCooldown / T.DASH_COOLDOWN; }

  /** Take a hit. Returns false if the hit was ignored (i-frames or dash). */
  hurt(amount = 1) {
    if (this.isInvulnerable || this.health.isDead) return false;
    this.applyDamage(amount);
    return true;
  }

  /** A fall always costs Motivation, even mid-blink: i-frames don't save you from a pit. */
  fallDamage(amount = 1) {
    if (this.health.isDead) return;
    this.applyDamage(amount);
  }

  /** Pushed away from `fromX` (supervisor, deadline). No damage. */
  knockback(fromX) {
    if (this.dashing) return;
    const dir = this.x >= fromX ? 1 : -1;
    this.setCrouch(false);
    this.setVelocity(dir * T.KNOCKBACK_X, T.KNOCKBACK_Y);
    this.lockTime = T.KNOCKBACK_LOCK;
  }

  /** Held at a fraction of speed (children cling to her leg). */
  slow(factor, time) {
    this.slowFactor = factor;
    this.slowTime = time;
  }

  get slowed() { return this.slowTime > 0; }

  applyDamage(amount) {
    this.hitPoseTime = T.HIT_POSE_TIME;
    this.iframeTime = T.HIT_IFRAMES;
    this.play('hit'); // no ignoreIfPlaying: two hits must read as two jolts (§10)
    this.health.damage(amount);
  }

  /** Plays the death animation once. The scene decides when to show BURNED OUT. */
  die() {
    if (this.dashing) this.endDash();
    this.setVelocityX(0);
    this.setAlpha(1);
    this.play('death');
  }

  update(dt) {
    const c = this.controls;
    this.tickTimers(dt);
    if (this.health.isDead) {
      this.setVelocityX(0);
      return;
    }

    const grounded = this.grounded;
    const left = c.isDown('left');
    const right = c.isDown('right');
    const up = c.isDown('up');
    const down = c.isDown('down');
    const dir = (right ? 1 : 0) - (left ? 1 : 0);

    if (!this.dashing && c.justDown('dash') && this.dashCooldown === 0) this.startDash(dir);

    if (this.dashing) {
      this.setVelocity(this.facing * T.SPEED * T.DASH_SPEED_MULTIPLIER, 0);
    } else {
      if (dir) this.facing = dir;
      this.setCrouch(grounded && down);
      const speed = T.SPEED * (this.crouching ? T.CROUCH_SPEED_FACTOR : 1)
        * (this.slowed ? this.slowFactor : 1);
      if (this.lockTime === 0) this.setVelocityX(dir * speed);

      if (c.justDown('jump') && grounded) {
        this.setCrouch(false);
        this.setVelocityY(T.JUMP_VELOCITY);
        this.air = { x: this.x, bottom: this.body.bottom, minBottom: this.body.bottom, left: false };
      }
      if (c.isDown('fire') && this.shootCooldown === 0) this.fire(grounded, up, down);
    }

    this.setFlipX(this.facing < 0);
    this.trackJump(grounded);
    this.updateBlink();

    const anim = selectAnimation({
      hitPoseTimer: this.hitPoseTime,
      dashing: this.dashing,
      grounded,
      crouching: this.crouching,
      vx: this.body.velocity.x,
      shooting: this.shootPoseTime > 0,
      aim: this.aim,
    });
    // Only start an animation when it changes. play(key, true) is not enough:
    // it skips only while the animation is still running, so a finished one-shot
    // (crouch) would restart every frame and bob up and down instead of holding
    // its last frame (§10 says otherwise; Phaser 3.90 behaves this way).
    if (anim && this.anims.currentAnim?.key !== anim) this.play(anim);
  }

  /** Put Jessica back at a sprite position, cancelling any dash or jump. */
  respawnAt(x, y) {
    if (this.dashing) this.endDash();
    this.setCrouch(false);
    this.body.reset(x, y);
    this.air = null;
  }

  tickTimers(dt) {
    this.shootCooldown = Math.max(0, this.shootCooldown - dt);
    this.hitPoseTime = Math.max(0, this.hitPoseTime - dt);
    this.iframeTime = Math.max(0, this.iframeTime - dt);
    this.slowTime = Math.max(0, this.slowTime - dt);
    this.shootPoseTime = Math.max(0, this.shootPoseTime - dt);
    this.lockTime = Math.max(0, this.lockTime - dt);
    if (this.dashTime > 0) {
      this.dashTime -= dt;
      if (this.dashTime <= 0) this.endDash();
    } else {
      this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    }
  }

  startDash(dir) {
    if (dir) this.facing = dir;
    this.setCrouch(false);
    this.dashTime = T.DASH_DURATION;
    this.body.setAllowGravity(false);
    this.air = null; // a dash invalidates the jump measurement
  }

  endDash() {
    this.dashTime = 0;
    this.dashCooldown = T.DASH_COOLDOWN; // Caffeine refills after the dash, not during it
    this.body.setAllowGravity(true);
    this.setVelocityX(0);
  }

  setCrouch(crouching) {
    if (crouching === this.crouching) return;
    this.crouching = crouching;
    this.applyBody(crouching);
  }

  applyBody(crouching) {
    const b = bodyFor(crouching);
    this.body.setSize(b.w, b.h, false);
    this.body.setOffset(b.offsetX, b.offsetY);
  }

  fire(grounded, up, down) {
    const dir = aimVector({ facing: this.facing, up, down, grounded, crouching: this.crouching });
    const height = this.crouching ? T.CROUCH_SHOT_HEIGHT : T.SHOT_HEIGHT;
    const x = this.x + this.facing * T.MUZZLE_X;
    const y = this.body.bottom - height;
    if (!this.bullets.shoot(x, y, dir)) return; // pool exhausted
    this.shootCooldown = T.SHOOT_COOLDOWN;
    this.shootPoseTime = T.SHOOT_POSE_TIME;
    this.aim = aimName(dir);
  }

  trackJump(grounded) {
    const a = this.air;
    if (!a) return;
    if (!grounded) {
      a.left = true;
      a.minBottom = Math.min(a.minBottom, this.body.bottom);
    } else if (a.left) {
      this.jumpStats = { rise: a.bottom - a.minBottom, distance: Math.abs(this.x - a.x) };
      this.air = null;
    }
  }

  updateBlink() {
    if (this.iframeTime > 0 && !this.dashing) {
      const phase = Math.floor(this.iframeTime * T.BLINK_HZ * 2) % 2;
      this.setAlpha(phase ? 0.25 : 1);
    } else {
      this.setAlpha(1);
    }
  }
}
