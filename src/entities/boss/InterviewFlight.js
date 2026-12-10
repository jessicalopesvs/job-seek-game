// Stage 3's boss: the Interview Flight (docs/stage3-design.md). Jessica boards
// a paper plane folded from her CV and flies; the panel comes at her one at a
// time, each in their own aircraft: the recruiter in a hot-air balloon, the
// tech lead on a drone, the hiring manager in a private jet. Win each round
// (the Impression bar fills), and when the offer comes a runway marked
// ACCEPT OFFER waits in a scene of its own (LandingScene): land on it.
// Jessica Landed a Job.
import Phaser from 'phaser';
import { difficulty } from '../../config/difficulty.js';
import { DEPTH } from '../../config/depth.js';
import { TUNING } from '../../config/tuning.js';
import { EVENTS } from '../../state/events.js';
import { GameState } from '../../state/GameState.js';
import { Settings } from '../../state/Settings.js';
import { Emitter } from '../../systems/Emitter.js';
import { Health } from '../../systems/Health.js';
import { Sequencer } from '../../systems/Sequencer.js';
import { labels } from '../../ui/labels.js';
import { createProjectilePool } from '../Projectile.js';
import { attackAt, ROUNDS, roundHp, wallRows } from './flightPatterns.js';
import { playSfx } from '../../audio/sfx.js';
import { Ambience, Music } from '../../audio/music.js';

const B = TUNING.BOSS;
const S = TUNING.STAGE3;
const LEFT = Object.freeze({ x: -1, y: 0 });
export const FLIGHT_NAME = 'THE INTERVIEW PANEL';

// Who rides where: the interviewer's sprite cropped to `crop` px (head and
// shoulders), scaled, placed at `at` from the aircraft's centre (as the game
// draws it, facing her), just behind it so the basket, seat or cockpit hides the rest.
const RIDERS = Object.freeze({
  recruiter: { crop: 30, scale: 0.55, at: { x: 0, y: 31 }, front: true }, // leaning over the basket's rim (in front: the ring hid her)
  techLead: { crop: 36, scale: 0.55, at: { x: 7, y: -8 } },   // on the drone's seat
  manager: { crop: 34, scale: 0.55, at: { x: -14, y: 2 } },   // in the cockpit, near the nose
});
// What each round's card says under the title.
const ENTRY = Object.freeze({
  recruiter: 'Tell me about yourself...',
  techLead: 'Let\'s talk complexity.',
  manager: 'Where do you see yourself?',
});
// The question each attack calls out while it winds up.
const CALLOUT = Object.freeze({
  smallTalk: 'Tell me...', tellMe: 'Tell me about yourself!', bigO: 'O(n²)?', brackets: 'Close your brackets!',
  fiveYears: 'In 5 years?', bigOWall: 'Does it scale?',
});

export class InterviewFlight extends Emitter {
  constructor(scene, { arenaX, floorY, player }) {
    super();
    this.scene = scene;
    this.player = player;
    this.arenaX = arenaX;
    this.floorY = floorY;
    this.vulnerable = false;
    this.defeated = false;
    this.temps = new Set();
    this.seq = new Sequencer(scene);
    this.t = 0;

    this.d = difficulty(Settings.get('difficulty'));
    const total = Math.round(this.d.hp * S.FLIGHT_HP_SCALE);
    this.health = new Health(total); // impression still to make, all three rounds
    this.health.on('changed', (current, max) => GameState.bus.emit(EVENTS.BOSS_HP, current, max));
    this.roundHps = roundHp(total);
    this.round = -1;

    // The aircraft: hidden until each round. A group so overlaps keep (shot, target) order.
    this.group = scene.physics.add.group({ allowGravity: false, immovable: true });
    this.craft = ROUNDS.map((r) => {
      const c = this.group.create(arenaX + 560, floorY - 120, r.vehicle);
      c.setVisible(false).setDepth(DEPTH.BOSS);
      if (r.role !== 'recruiter') c.setFlipX(true); // drone and jet are drawn facing right: turn them to face her
      if (scene.anims.exists(`${r.vehicle}_move`)) c.play(`${r.vehicle}_move`); // rotors, exhaust
      c.body.setSize(c.width * 0.7, c.height * 0.7, true);
      c.body.enable = false;
      Object.assign(c, { round: r });
      return c;
    });

    const pool = (texture, speed, maxSize, { lifetime = 6, effects = null } = {}) => {
      const img = scene.textures.get(texture).getSourceImage();
      return createProjectilePool(scene, {
        texture, maxSize, lifetime, rotate: false, effects, walls: null, // up in the sky: no walls
        // Hit with less than their drawn size: a near miss should look like one.
        speed: speed * this.d.speed,
        size: { w: Math.round(img.width * S.SHOT_HITBOX), h: Math.round(img.height * S.SHOT_HITBOX) },
      });
    };
    this.pools = {
      bigO: pool('big_o', S.BIG_O_SPEED, 40),
      bracket: pool('bracket', S.BRACKET_SPEED, 21),
      five: pool('five', S.FIVE_SPEED, 8),
      small: pool('tellme', S.SMALL_TALK_SPEED, 15),
      tellMe: pool('tellme_big', S.TELLME_BIG_SPEED, 3, { lifetime: 9 }),
    };

    // The interviewers ride their aircraft (the same people as at the
    // celebration): cropped to head and shoulders, drawn just behind the
    // aircraft so the basket, the seat or the cockpit hides the rest.
    for (const c of this.craft) {
      const rider = RIDERS[c.round.role];
      c.rider = scene.add.image(0, 0, `interviewer_${c.round.role}`).setCrop(0, 0, 48, rider.crop)
        .setOrigin(0.5, rider.crop / 64).setScale(rider.scale).setDepth(DEPTH.BOSS + (rider.front ? 0.1 : -0.1))
        .setVisible(false);
      c.riderAt = rider.at;
      Object.assign(c, { mx: c.x, my: c.y, kick: 0, windup: 0, bank: 0, wave: 0 });
    }

    this.onUpdate = (_time, delta) => this.animate(delta / 1000);
    scene.events.on('update', this.onUpdate);
    scene.events.once('shutdown', () => scene.events.off('update', this.onUpdate));
  }

  // --- boss interface (see ThesisPanel) ---
  get mode() { return 'shoot'; }                 // she answers in code
  get allowCite() { return true; }
  get citeDamage() { return B.CITE_DAMAGE; }
  get citePierces() { return false; }
  get citeTexture() { return 'star_answer'; }
  get citeHint() { return 'give a STAR answer'; }
  get hurtboxes() { return this.group; }
  get hazards() { return Object.values(this.pools); }
  get groundHazards() { return Object.values(this.pools); }
  get answerables() { return this.pools.tellMe; }
  get keepsArena() { return true; }              // the landing is a scene of its own: the arena stays shut

  /**
   * The arena's frame, where the camera settles when the fight starts (as
   * Arena.freeze computes it). Not the camera's view at that moment: it is
   * still panning over, and bounds taken from it dragged her back across the map.
   */
  get view() {
    const { width, height } = this.scene.scale;
    const y = Math.max(0, this.floorY + 64 - height);
    return { x: this.arenaX, y, width, height, right: this.arenaX + width, centerX: this.arenaX + width / 2 };
  }
  get current() { return this.craft[this.round]; }

  start() {
    this.seq.run(() => this.fight());
  }

  async fight() {
    // She normally arrives already flying (she picked up the plane before the
    // arena); if she skipped it, the CV folds into a plane under her here.
    const v = this.view;
    const boarded = this.player.flying;
    if (!boarded) this.player.setFlying(true, null);
    this.player.autopilot = null;
    this.player.flightBounds = {
      left: v.x + 20, right: v.x + v.width * 0.62, top: v.y + 34, bottom: this.floorY - this.player.feetOffset - 6,
    };
    Ambience.play(['wind']); // up in the air
    if (!boarded) {
      playSfx(this.scene, 'airplane');
      this.player.setVelocity(0, -80);
      await this.card('All aboard your CV!', null, '#2a4f9e');
    }
    // The title first, on its own; then one round at a time, each with a card.
    GameState.bus.emit(EVENTS.BOSS_INTRO, FLIGHT_NAME, this.health.current, this.health.max,
      { label: labels().impression, fills: true }); // the bar fills as they're impressed
    await this.seq.wait(1800);
    for (let i = 0; i < ROUNDS.length; i++) await this.playRound(i);
    await this.finale();
  }

  /** One interviewer: flies in, attacks until impressed, celebrates and leaves. */
  async playRound(i) {
    this.round = i;
    const c = this.current;
    const r = c.round;
    this.left = this.roundHps[i];
    const v = this.view;
    c.home = { x: v.right - 78, y: v.y + v.height * 0.42 };
    await this.card(`ROUND ${i + 1} · ${r.title}`, ENTRY[r.role], '#c2410c');
    // In on a curve from above the right edge, settling into its hover.
    Object.assign(c, { mx: v.right + c.width, my: v.y + 10, kick: 0, windup: 0 });
    c.setVisible(true).setAlpha(1).setAngle(0);
    c.state = 'enter';
    await Promise.all([
      this.seq.tween({ targets: c, mx: c.home.x, duration: 1300, ease: 'Sine.out' }),
      this.seq.tween({ targets: c, my: c.home.y, duration: 1300, ease: 'Back.out' }),
    ]);
    await this.seq.tween({ targets: c, wave: 1, duration: 140, yoyo: true, repeat: 2 }); // hello!
    c.state = 'fight';
    this.t = 0;
    c.body.enable = true;
    this.vulnerable = true;
    let n = 0;
    while (this.left > 0) {
      const key = attackAt(r, n);
      // From round 2, every third attack comes with the other one at once.
      const combo = i >= 1 && n % 3 === 2 ? attackAt(r, n + 1) : null;
      n += 1;
      await this.windUp(c, key);
      if (this.left <= 0) break;
      await Promise.all([ATTACKS[key](this, c), combo && ATTACKS[combo](this, c)]);
      await this.pause(this.restAfter());
    }
    await this.impressed(c);
  }

  /** Impressed: a stamp, their line, and a happy exit of their own. */
  async impressed(c) {
    this.vulnerable = false;
    c.body.enable = false;
    c.state = 'exit';
    c.clearTint();
    c.rider.clearTint();
    this.stamp(c);
    playSfx(this.scene, 'bell', { volume: 0.8 });
    this.say(c, c.round.line);
    await this.seq.tween({ targets: c, wave: 1, duration: 140, yoyo: true, repeat: 3 });
    const v = this.view;
    const role = c.round.role;
    if (role === 'recruiter') {          // the balloon lifts away, swaying
      await this.seq.tween({ targets: c, my: v.y - c.height, duration: 1500, ease: 'Sine.in' });
    } else if (role === 'techLead') {    // the drone does a flip, then zips off
      await this.seq.tween({ targets: c, angle: c.angle - 360, duration: 450, ease: 'Sine.inOut' });
      await this.seq.tween({ targets: c, mx: v.right + c.width, my: c.my - 70, duration: 600, ease: 'Quad.in' });
    } else {                             // the jet barrel-rolls and roars off
      await this.seq.tween({ targets: c, scaleY: -1, duration: 220, yoyo: true, ease: 'Sine.inOut' });
      await this.seq.tween({ targets: c, mx: v.right + c.width * 1.5, duration: 550, ease: 'Quad.in' });
    }
    c.setVisible(false);
    c.state = null;
  }

  /** All three come back in formation to make the offer, then the landing. */
  async finale() {
    this.defeated = true;
    this.vulnerable = false;
    for (const p of Object.values(this.pools)) p.getChildren().forEach((b) => b.active && b.kill());
    this.health.damage(this.health.current); // the bar full: all three impressed
    GameState.bus.emit(EVENTS.BOSS_DEFEATED);
    const v = this.view;
    const spots = [{ x: v.right - 70, y: v.y + 70 }, { x: v.right - 150, y: v.y + 130 }, { x: v.right - 70, y: v.y + 185 }];
    await Promise.all(this.craft.map((c, i) => {
      Object.assign(c, { mx: v.right + c.width + i * 30, my: spots[i].y, kick: 0, windup: 0, home: spots[i] });
      c.setVisible(true).setAlpha(1).setAngle(0).setScale(1);
      c.state = 'formation';
      return this.seq.tween({ targets: c, mx: spots[i].x, duration: 1200 + i * 150, ease: 'Sine.out' });
    }));
    this.craft.forEach((c) => this.scene.tweens.add({ targets: c, wave: 1, duration: 140, yoyo: true, repeat: 3 }));
    playSfx(this.scene, 'offer'); // the biggest fanfare in the game
    Music.duck(0.15, 4500);
    await this.card(labels().offer, null, '#15803d', 2200); // the job: the end of the game
    this.emit('defeated'); // then: the landing (LandingScene)
  }

  /** Waits `secs`, but stops as soon as the round is won (so they leave right away). */
  async pause(secs) {
    for (let t = 0; t < secs && this.left > 0; t += 0.1) await this.seq.wait(100);
  }

  /** Faster as the whole interview goes on (the difficulty's start and end intervals). */
  restAfter() {
    const done = 1 - this.health.current / this.health.max;
    return (this.d.intervalStart + (this.d.intervalEnd - this.d.intervalStart) * done) * S.FLIGHT_REST;
  }

  /**
   * Every frame: where each aircraft is (its path, plus the recoil of a hit
   * and the pull-back of a wind-up), how it leans, and its rider on board.
   */
  animate(dt) {
    this.t += dt;
    for (const c of this.craft) {
      if (!c.visible) { c.rider.setVisible(false); continue; }
      const prevY = c.y;
      if (c.state === 'fight') this.path(c, dt);
      if (c.state === 'formation') c.my = c.home.y + Math.sin(this.t * 2 + c.home.x) * 4;
      c.kick *= 0.82;
      c.setPosition(c.mx + c.kick + c.windup, c.my);
      const vy = dt > 0 ? (c.y - prevY) / dt : 0;
      const role = c.round.role;
      if (c.state !== 'exit') {
        const lean = role === 'manager' ? Phaser.Math.Clamp(vy * 0.12, -14, 14)   // the jet banks with its climbs
          : role === 'techLead' ? Phaser.Math.Clamp(vy * 0.08, -8, 8) - c.windup * 0.6
            : Math.sin(this.t * 1.4) * 3;                                          // the balloon sways
        c.angle += (lean - c.angle) * Math.min(1, dt * 8);
      }
      const a = Phaser.Math.DegToRad(c.angle);
      const ax = c.riderAt.x * c.scaleX;
      const ay = c.riderAt.y * c.scaleY;
      c.rider.setVisible(true).setAlpha(c.alpha).setAngle(c.angle + c.wave * 12).setScale(RIDERS[role].scale, RIDERS[role].scale * Math.sign(c.scaleY || 1))
        .setPosition(c.x + ax * Math.cos(a) - ay * Math.sin(a), c.y + ax * Math.sin(a) + ay * Math.cos(a));
    }
  }

  /** Each aircraft's own way of moving while it fights. */
  path(c, dt) {
    const role = c.round.role;
    if (role === 'recruiter') {        // the balloon drifts up and down, slow
      c.my = c.home.y + Math.sin(this.t * 0.9) * 50;
      c.mx = c.home.x + Math.sin(this.t * 0.4) * 10;
    } else if (role === 'techLead') {  // the drone tracks her height, twitchy
      c.my += Phaser.Math.Clamp(this.player.y - 10 - c.my, -90 * dt, 90 * dt);
      c.mx = c.home.x + Math.sin(this.t * 3) * 6;
    } else {                           // the jet swoops in a figure of eight
      c.mx = c.home.x - 30 + Math.sin(this.t * 0.8) * 40;
      c.my = c.home.y + Math.sin(this.t * 1.6) * 60;
    }
  }

  /**
   * Before each attack: it pulls back, the interviewer calls the question out,
   * and it blinks red (telegraphs are red); then it lunges as it fires.
   */
  async windUp(c, key) {
    playSfx(this.scene, 'telegraph');
    const secs = B.TELEGRAPH * this.d.telegraph;
    this.callout(c, CALLOUT[key], secs);
    this.scene.tweens.add({ targets: c, windup: 10, duration: secs * 1000 * 0.8, ease: 'Sine.out' });
    const blinks = 3;
    for (let i = 0; i < blinks; i++) {
      c.setTint(0xff5050);
      c.rider.setTint(0xff5050);
      await this.seq.wait((secs * 1000) / blinks / 2);
      c.clearTint();
      c.rider.clearTint();
      await this.seq.wait((secs * 1000) / blinks / 2);
    }
    this.scene.tweens.add({ targets: c, windup: -6, duration: 90, yoyo: true, onComplete: () => { c.windup = 0; } });
  }

  /** A line of code (or a STAR answer) reached the aircraft in front of her. */
  hit(c, amount = 1) {
    if (!this.vulnerable || this.defeated || c !== this.current) return false;
    c.setTintFill(0xffffff);
    c.rider.setTintFill(0xffffff);
    this.scene.time.delayedCall(TUNING.ENEMY_FLASH_MS, () => { if (c.active) { c.clearTint(); c.rider.clearTint(); } });
    c.kick = Math.min(10, c.kick + 3); // knocked back a little
    this.left -= amount;
    this.health.damage(Math.min(amount, this.health.current - (this.round < ROUNDS.length - 1 ? 1 : 0)));
    return true;
  }

  /** Code hit the big "Tell me about yourself". True once it's answered. */
  answer(q) {
    q.hp -= 1;
    q.setTintFill(0xffffff);
    this.scene.time.delayedCall(TUNING.ENEMY_FLASH_MS, () => q.active && q.clearTint());
    if (q.hp > 0) return false;
    q.kill();
    return true;
  }

  /** From (x, y) toward her, normalised, turned by `spread` radians. */
  aim(from, spread = 0) {
    const a = Math.atan2(this.player.y - from.y, this.player.x - from.x) + spread;
    return { x: Math.cos(a), y: Math.sin(a) };
  }

  /** Where shots leave the aircraft: its front (the left side, facing her). */
  muzzle(c, dy = 0) {
    return { x: c.x - c.displayWidth * 0.42, y: c.y + dy };
  }

  /** A little burst where a shot leaves. */
  flash(x, y) {
    const f = this.scene.add.circle(x, y, 5, 0xffd84a).setDepth(DEPTH.BULLETS);
    this.scene.tweens.add({ targets: f, scale: 2.2, alpha: 0, duration: 180, onComplete: () => f.destroy() });
  }

  // --- cards, callouts, stamps ---

  /** A card that slides down at the top, holds, and slides away. Awaitable. */
  async card(title, sub, color, hold = 1300) {
    const v = this.view;
    const t = this.scene.add.text(v.centerX, v.y - 30, sub ? `${title}\n${sub}` : title, {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffffff', backgroundColor: color,
      padding: { x: 8, y: 4 }, align: 'center', lineSpacing: 2,
    }).setOrigin(0.5).setDepth(DEPTH.BULLETS + 1);
    this.temps.add(t);
    try {
      await this.seq.tween({ targets: t, y: v.y + 44, duration: 260, ease: 'Back.out' });
      await this.seq.wait(hold);
      await this.seq.tween({ targets: t, y: v.y - 30, alpha: 0, duration: 220, ease: 'Sine.in' });
    } finally {
      this.temps.delete(t);
      t.destroy();
    }
  }

  /** The question, called out over the aircraft while it winds up. */
  callout(c, text, secs) {
    const t = this.scene.add.text(c.x, c.y - c.displayHeight / 2 - 4, text, {
      fontFamily: 'monospace', fontSize: '9px', color: '#1a1a1a', backgroundColor: '#ffd84a', padding: { x: 3, y: 1 },
    }).setOrigin(0.5, 1).setDepth(DEPTH.BULLETS).setScale(0);
    this.temps.add(t);
    this.scene.tweens.add({ targets: t, scale: 1, duration: 120, ease: 'Back.out' });
    this.scene.tweens.add({
      targets: t, alpha: 0, delay: secs * 1000 + 250, duration: 200,
      onComplete: () => { this.temps.delete(t); t.destroy(); },
    });
  }

  stamp(c) {
    const t = this.scene.add.text(c.x, c.y, 'IMPRESSED ✓', {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffffff', backgroundColor: '#15803d', padding: { x: 5, y: 2 },
    }).setOrigin(0.5).setAngle(-10).setDepth(DEPTH.BULLETS + 1).setScale(2).setAlpha(0);
    this.scene.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 200, ease: 'Back.out' });
    this.scene.tweens.add({ targets: t, alpha: 0, y: t.y - 16, delay: 1100, duration: 300, onComplete: () => t.destroy() });
  }

  say(c, text) {
    const t = this.scene.add.text(c.x, c.y - c.height / 2 - 6, text, {
      fontFamily: 'monospace', fontSize: '8px', color: '#1a1a1a', backgroundColor: '#ffffff', padding: { x: 3, y: 2 },
    }).setOrigin(0.5, 1).setDepth(DEPTH.BULLETS);
    this.scene.tweens.add({ targets: t, alpha: 0, delay: 1400, duration: 300, onComplete: () => t.destroy() });
  }
}

// --- attacks, keyed by flightPatterns.js ---------------------------------------

export const ATTACKS = Object.freeze({
  // Recruiter: three small "Tell me..." in a fan.
  async smallTalk(f, c) {
    const from = f.muzzle(c, 26);
    f.flash(from.x, from.y);
    for (const spread of [-0.5, -0.25, 0, 0.25, 0.5]) f.pools.small.shoot(from.x, from.y, f.aim(from, spread));
  },

  // Recruiter: the big "Tell me about yourself", aimed. Three lines of code answer it.
  async tellMe(f, c) {
    const from = f.muzzle(c, 26);
    f.flash(from.x, from.y);
    const q = f.pools.tellMe.shoot(from.x, from.y, f.aim(from));
    if (q) q.hp = S.TELLME_BIG_HP;
  },

  // Tech lead: four "O(n²)" straight at her height (taken as each one leaves).
  async bigO(f, c) {
    for (let i = 0; i < 4; i++) {
      const from = f.muzzle(c);
      f.flash(from.x, f.player.y - 8);
      f.pools.bigO.shoot(from.x, f.player.y - 8, LEFT);
      c.kick += 4; // the drone jolts back with each one
      if (i < 3) await f.seq.wait(220);
    }
  },

  // Tech lead: a spread of seven "{" aimed at her.
  async brackets(f, c) {
    const from = f.muzzle(c);
    f.flash(from.x, from.y);
    for (const spread of [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45]) f.pools.bracket.shoot(from.x, from.y, f.aim(from, spread));
  },

  // Hiring manager: "5 yrs?" four times, each aimed where she is now.
  async fiveYears(f, c) {
    for (let i = 0; i < 4; i++) {
      const from = f.muzzle(c, 4);
      f.flash(from.x, from.y);
      f.pools.five.shoot(from.x, from.y, f.aim(from));
      c.kick += 3;
      if (i < 3) await f.seq.wait(300);
    }
  },

  // Hiring manager: two walls of "O(n²)", each with one gap, the second's gap
  // somewhere else: fly through one, then move for the next.
  async bigOWall(f) {
    const top = f.view.y + 40;
    const step = 22;
    const rows = Math.floor((f.floorY - 14 - top) / step);
    const first = Math.round((f.player.y - top) / step) + Phaser.Math.Between(-2, 1);
    for (const i of wallRows(rows, first, 2)) f.pools.bigO.shoot(f.view.right - 10, top + i * step, LEFT);
    await f.seq.wait(900);
    const second = (first + Phaser.Math.Between(3, rows - 3)) % rows;
    for (const i of wallRows(rows, second, 2)) f.pools.bigO.shoot(f.view.right - 10, top + i * step, LEFT);
  },
});
