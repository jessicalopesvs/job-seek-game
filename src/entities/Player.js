import Phaser from 'phaser';
import { PLAYER_ART } from '../config/playerArt.js';
import { TUNING as T } from '../config/tuning.js';
import { Health } from '../systems/Health.js';
import { aimName, aimVector, bodyFor, selectAnimation } from './playerLogic.js';
import { playSfx } from '../audio/sfx.js';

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
    this.speech = null;   // pool of speech bubbles, set by the stage
    this.onCite = null;   // (shot) => bool, set by the stage: spends KN and fires
    this.onShot = null;   // (shot) => void, set by the stage: counts shots for accuracy
    this.citeCooldown = 0;
    this.citeEnabled = false; // the stage turns it on for bosses that allow citing
    this.jamTime = 0;      // "loading…": can't fire (Stage 2 takes your shot)
    this.jamIcon = null;
    this.speaking = false; // true: J talks instead of shooting (the thesis defence)

    this.flying = false;   // Stage 3's boss: on her CV, a paper plane (setFlying)
    this.flightBounds = null;
    this.plane = null;
    this.autopilot = null;  // { vx, vy } while the plane takes off on its own (no input)

    this.stillTime = 0; // s standing with no keys held: past IDLE_DANCE_AFTER she dances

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
    this.applyDamage(amount, 'fall');
  }

  /** Pushed away from `fromX` (supervisor, deadline). No damage. */
  knockback(fromX) {
    if (this.dashing) return;
    const dir = this.x >= fromX ? 1 : -1;
    this.setCrouch(false);
    this.setVelocity(dir * T.KNOCKBACK_X, T.KNOCKBACK_Y);
    this.lockTime = T.KNOCKBACK_LOCK;
  }

  /** Fire jams for `time` s, with a loading spinner over her head. */
  jam(time) {
    this.jamTime = Math.max(this.jamTime, time);
    if (!this.jamIcon) {
      this.jamIcon = this.scene.add.image(this.x, this.y, 'jam_icon').setDepth(this.depth + 1);
      this.scene.tweens.add({ targets: this.jamIcon, angle: 360, duration: 700, repeat: -1 });
    }
    this.jamIcon.setVisible(true);
  }

  get jammed() { return this.jamTime > 0; }

  /** Held at a fraction of speed (children cling to her leg). */
  slow(factor, time) {
    this.slowFactor = factor;
    this.slowTime = time;
  }

  get slowed() { return this.slowTime > 0; }

  applyDamage(amount, sound = 'hurt') {
    // The last hit plays nothing here: burning out has its own sound (StageScene.burnOut).
    if (this.health.current > amount) playSfx(this.scene, sound);
    this.hitPoseTime = T.HIT_POSE_TIME;
    this.iframeTime = T.HIT_IFRAMES;
    this.play('hit'); // no ignoreIfPlaying: two hits must read as two jolts (§10)
    this.health.damage(amount);
  }

  /** Switches J between shooting and speaking. Speaking needs a speech pool. */
  setSpeaking(on) {
    this.speaking = on && !!this.speech;
  }

  /** Plays the death animation once. The scene decides when to show BURNED OUT. */
  die() {
    if (this.dashing) this.endDash();
    this.setVelocityX(0);
    this.setAlpha(1);
    this.play('death');
  }

  /**
   * Flight (Stage 3's boss): she sits on a paper plane folded from her CV and
   * flies in any direction inside `bounds` ({ left, right, top, bottom }),
   * shooting straight ahead. Off: back on her feet.
   */
  setFlying(on, bounds = null) {
    if (this.dashing) this.endDash();
    this.flying = on;
    this.flightBounds = bounds;
    this.setCrouch(on); // sitting on the plane: the crouched pose
    this.body.setAllowGravity(!on);
    this.setVelocity(0, 0);
    const S3 = T.STAGE3;
    if (on) {
      this.facing = 1;
      this.setScale(S3.FLY_SCALE);
      // Only her core takes hits (a shoot 'em up's rule): a small square on her chest.
      const h = S3.FLY_HITBOX;
      this.body.setSize(h, h, false);
      this.body.setOffset((T.FRAME.w - h) / 2, T.FEET_Y - T.CROUCH_HEIGHT / 2 - h / 2 - 2);
      this.plane ??= this.scene.add.image(this.x, this.y, 'cv_plane');
      this.plane.setVisible(true).setScale(S3.FLY_SCALE + 0.1).setDepth(this.depth - 0.1);
      this.followPlane();
    } else {
      this.autopilot = null;
      this.setScale(1);
      this.applyBody(this.crouching);
      this.plane?.setVisible(false);
    }
  }

  /** From the sprite's centre down to her feet (the plane sits just below). */
  get feetOffset() { return (T.FEET_Y - T.FRAME.h / 2) * this.scaleY; }

  followPlane() {
    if (!this.plane?.visible) return;
    this.plane.setPosition(this.x - 2, this.y + this.feetOffset + 2).setAlpha(this.alpha);
  }

  flyUpdate(dt) {
    const c = this.controls;
    if (!this.dashing && c.justDown('dash') && this.dashCooldown === 0) this.startDash(1);
    let vx = 0;
    let vy = 0;
    if (this.autopilot) {        // taking off: the plane flies itself for a moment
      ({ vx, vy } = this.autopilot);
    } else if (this.dashing) {
      vx = T.SPEED * T.DASH_SPEED_MULTIPLIER;
    } else {
      const sx = (c.isDown('right') ? 1 : 0) - (c.isDown('left') ? 1 : 0);
      const sy = (c.isDown('down') ? 1 : 0) - (c.isDown('up') || c.isDown('jump') ? 1 : 0);
      const k = sx && sy ? Math.SQRT1_2 : 1;
      vx = sx * T.STAGE3.FLY_SPEED * k;
      vy = sy * T.STAGE3.FLY_SPEED * k;
      if (c.isDown('fire') && this.shootCooldown === 0 && !this.jammed) this.fire(false, false, false);
      if (c.justDown('cite') && this.citeEnabled && this.citeCooldown === 0 && this.onCite) {
        if (this.onCite(this.speechShot(false, false, false))) this.citeCooldown = T.BOSS.CITE_COOLDOWN;
      }
    }
    this.setVelocity(vx, vy);
    const b = this.flightBounds;
    if (b) { // kept inside the frame
      const x = Phaser.Math.Clamp(this.x, b.left, b.right);
      const y = Phaser.Math.Clamp(this.y, b.top, b.bottom);
      if (x !== this.x || y !== this.y) this.setPosition(x, y);
    }
    this.setFlipX(false);
    this.updateBlink();
    if (this.anims.currentAnim?.key !== 'crouch') this.play('crouch');
    this.followPlane();
  }

  update(dt) {
    const c = this.controls;
    this.tickTimers(dt);
    if (this.health.isDead) {
      this.setVelocityX(0);
      this.followPlane();
      return;
    }
    if (this.flying) {
      this.flyUpdate(dt);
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
      // Horizontal only: gravity keeps acting, so a dash is a burst of speed,
      // not a bridge. (It used to switch gravity off and carried her over any
      // hole, even the ones meant for a moving platform.)
      this.setVelocityX(this.facing * T.SPEED * T.DASH_SPEED_MULTIPLIER);
    } else {
      if (dir) this.facing = dir;
      this.setCrouch(grounded && down);
      const speed = T.SPEED * (this.crouching ? T.CROUCH_SPEED_FACTOR : 1)
        * (this.slowed ? this.slowFactor : 1);
      if (this.lockTime === 0) this.setVelocityX(dir * speed);

      if (c.justDown('jump') && grounded) {
        this.setCrouch(false);
        this.setVelocityY(T.JUMP_VELOCITY);
        playSfx(this.scene, 'jump');
        this.air = { x: this.x, bottom: this.body.bottom, minBottom: this.body.bottom, left: false };
      }
      if (c.isDown('fire') && this.shootCooldown === 0 && !this.jammed) this.fire(grounded, up, down);
      if (c.justDown('cite') && this.citeEnabled && this.citeCooldown === 0 && this.onCite) {
        if (this.onCite(this.speechShot(grounded, up, down))) this.citeCooldown = T.BOSS.CITE_COOLDOWN;
      }
    }

    this.setFlipX(this.facing < 0);
    this.trackJump(grounded);
    this.updateBlink();

    // Standing still with no keys held for a while: she dances (Brazilian funk).
    const anyKey = left || right || up || down || c.isDown('jump') || c.isDown('fire') || c.isDown('dash') || c.isDown('cite');
    this.stillTime = grounded && !anyKey && this.body.velocity.x === 0 && !this.crouching ? this.stillTime + dt : 0;
    let anim = selectAnimation({
      hitPoseTimer: this.hitPoseTime,
      dashing: this.dashing,
      grounded,
      crouching: this.crouching,
      vx: this.body.velocity.x,
      shooting: this.shootPoseTime > 0 && !this.speaking, // no pointing pose while talking
      aim: this.aim,
    });
    // Only start an animation when it changes. play(key, true) is not enough:
    // it skips only while the animation is still running, so a finished one-shot
    // (crouch) would restart every frame and bob up and down instead of holding
    // its last frame (§10 says otherwise; Phaser 3.90 behaves this way).
    if (anim === 'idle' && this.stillTime > T.IDLE_DANCE_AFTER && this.scene.anims.exists('dance_funk')) anim = 'dance_funk';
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
    this.citeCooldown = Math.max(0, this.citeCooldown - dt);
    this.jamTime = Math.max(0, this.jamTime - dt);
    if (this.jamIcon) {
      this.jamIcon.setVisible(this.jammed).setPosition(this.x, this.body.top - 12);
    }
    this.lockTime = Math.max(0, this.lockTime - dt);
    if (this.dashTime > 0) {
      this.dashTime -= dt;
      if (this.dashTime <= 0) this.endDash();
    } else {
      this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    }
  }

  startDash(dir) {
    playSfx(this.scene, 'dash');
    if (dir) this.facing = dir;
    this.setCrouch(false);
    this.dashTime = T.DASH_DURATION;
    this.air = null; // a dash invalidates the jump measurement
  }

  endDash() {
    this.dashTime = 0;
    this.dashCooldown = T.DASH_COOLDOWN; // Caffeine refills after the dash, not during it
    this.body.setAllowGravity(!this.flying);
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

  /** Where and which way words leave her face, for the current aim. */
  speechShot(grounded, up, down) {
    const dir = aimVector({ facing: this.facing, up, down, grounded, crouching: this.crouching });
    const m = PLAYER_ART.mouth;
    return { x: this.x + this.facing * m.x, y: this.body.bottom - (this.crouching ? m.crouched : m.standing), dir };
  }

  /**
   * Where and which way a shot leaves her hand. Straight shots fly on the
   * gameplay shot lines (TUNING.SHOT_HEIGHT / CROUCH_SHOT_HEIGHT); diagonal
   * ones start at the raised or lowered hand of the art, when it says where.
   */
  handShot(grounded, up, down) {
    const dir = aimVector({ facing: this.facing, up, down, grounded, crouching: this.crouching });
    const art = PLAYER_ART;
    let ahead = this.crouching ? (art.crouchMuzzleX ?? T.MUZZLE_X) : T.MUZZLE_X;
    let height = this.crouching ? T.CROUCH_SHOT_HEIGHT : T.SHOT_HEIGHT;
    const diagonal = art.aimUp && dir.y < 0 ? art.aimUp : art.aimDown && dir.y > 0 ? art.aimDown : null;
    if (diagonal) ({ x: ahead, y: height } = diagonal);
    return { x: this.x + this.facing * ahead, y: this.body.bottom - height, dir };
  }

  fire(grounded, up, down) {
    let shot;
    if (this.speaking) {
      shot = this.speechShot(grounded, up, down); // words leave her face, not her hand
    } else {
      shot = this.handShot(grounded, up, down);
    }
    const { x, y } = shot;
    const { dir } = shot;
    const pool = this.speaking ? this.speech : this.bullets;
    const fired = pool.shoot(x, y, dir);
    if (!fired) return; // pool exhausted
    this.onShot?.(fired);
    playSfx(this.scene, 'shot', { rate: 0.95 + Math.random() * 0.1 }); // a touch of variety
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
