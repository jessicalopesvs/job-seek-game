// Stage 2's boss: the Rejection Email Swarm (docs/stage2-design.md).
// A job board window sits on the right of the arena and is the target: every
// APPLY shot that reaches it is an application sent, and the page moves on to
// the next posting (another title, another company): she applies, and applies. The inbox answers with
// rejection emails ("Unfortunately...") in fixed formations, every few
// applications and on its own when you stop. You can't shoot rejections down,
// only dodge them and keep applying. Every so often the ATS filter, a steel
// wall, slams down in front of the inbox and eats your applications until it
// lifts; a CV (K) gets through it. Enough applications and the one email that
// matters arrives: the interview invitation.
import { difficulty } from '../../config/difficulty.js';
import { DEPTH } from '../../config/depth.js';
import { TUNING } from '../../config/tuning.js';
import { EVENTS } from '../../state/events.js';
import { GameState } from '../../state/GameState.js';
import { Settings } from '../../state/Settings.js';
import { Emitter } from '../../systems/Emitter.js';
import { Health } from '../../systems/Health.js';
import { Cancelled, Sequencer } from '../../systems/Sequencer.js';
import { labels } from '../../ui/labels.js';
import { createProjectilePool, Projectile } from '../Projectile.js';
import { PanelBrain } from './PanelBrain.js';
import { jobAt, replyDue, SWARM_PATTERNS, SWARM_SIGNATURE } from './swarmPatterns.js';
import { playSfx } from '../../audio/sfx.js';

const B = TUNING.BOSS;
const S = TUNING.STAGE2;
const DEFEATED = new Cancelled('swarm-defeated');
const LEFT = Object.freeze({ x: -1, y: 0 });
export const SWARM_NAME = 'THE REJECTION EMAIL SWARM';

/** A rejection email: a hazard that can orbit the inbox and carry a speech bubble. */
export class Envelope extends Projectile {
  update(time, delta) {
    if (this.orbit) {
      const o = this.orbit;
      o.angle += o.speed * (delta / 1000);
      this.setPosition(o.cx + Math.cos(o.angle) * o.r, o.cy + Math.sin(o.angle) * o.r);
    } else {
      super.update(time, delta);
    }
    if (this.bubble && this.active) this.bubble.setPosition(this.x, this.y - 7);
  }

  say(text) {
    this.bubble?.destroy();
    this.bubble = this.scene.add.text(this.x, this.y - 7, text, {
      fontFamily: 'monospace', fontSize: '8px', color: '#1a1a1a', backgroundColor: '#ffffff',
      padding: { x: 2, y: 1 },
    }).setOrigin(0.5, 1).setDepth(DEPTH.BULLETS);
  }

  kill() {
    this.orbit = null;
    this.bubble?.destroy();
    this.bubble = null;
    super.kill();
  }
}

export class RejectionSwarm extends Emitter {
  constructor(scene, { arenaX, floorY, player }) {
    super();
    this.scene = scene;
    this.player = player;
    this.floorY = floorY;
    this.vulnerable = false;
    this.defeated = false;
    this.temps = new Set();
    this.seq = new Sequencer(scene);
    this.pending = 0;        // applications sent since the last reply
    this.lastReply = 0;      // scene time (ms) of the last reply
    this.rejections = 0;     // the unread badge: rejections received

    this.d = difficulty(Settings.get('difficulty'));
    const total = this.d.hp * S.APPLICATIONS_SCALE;
    this.health = new Health(total); // applications still to send
    this.brain = new PanelBrain({
      maxHp: total, intervalStart: this.d.intervalStart, intervalEnd: this.d.intervalEnd,
      rampTime: B.RAMP_TIME, pressureAt: this.d.pressureAt, signatureAt: this.d.signatureAt,
      patterns: SWARM_PATTERNS, signature: SWARM_SIGNATURE,
    });
    this.health.on('changed', (current, max) => {
      this.brain.onHp(current);
      GameState.bus.emit(EVENTS.BOSS_HP, current, max);
    });
    this.health.on('died', () => this.defeat());

    // The job board window, on the right of the arena; hidden until it pops up.
    this.window = scene.add.image(arenaX + 400, floorY, 'job_window')
      .setOrigin(0.5, 1).setDepth(DEPTH.PROPS).setScale(0);
    this.posting = 0;
    this.page = this.makePage(this.window.x - 75, floorY - 160);
    this.slotX = this.window.x - 75;  // envelopes leave from the window's left edge
    this.centre = { x: this.slotX - 20, y: floorY - 80 }; // the circle orbits in front of it
    this.badge = scene.add.text(this.window.x + 60, floorY - 156, '', {
      fontFamily: 'monospace', fontSize: '10px', color: '#ffffff', backgroundColor: '#d01c1c', padding: { x: 3, y: 1 },
    }).setOrigin(0.5).setDepth(DEPTH.PROPS + 1).setVisible(false);

    // The target: the window. A group (not a lone body) so overlap callbacks
    // keep the (shot, target) order.
    this.targets = scene.physics.add.staticGroup();
    this.inbox = scene.add.zone(this.window.x + 2, floorY - 80, 146, 160);
    this.targets.add(this.inbox);
    this.inbox.body.enable = false;

    // The ATS filter: a wall that drops between Jessica and the inbox. While it's
    // down it stops APPLY shots (and Jessica); CVs aren't wired to it, so they pass.
    this.ats = scene.add.image(this.slotX - 56, floorY, 'ats_wall')
      .setOrigin(0.5, 1).setDepth(DEPTH.PROPS + 2).setVisible(false);
    this.atsWalls = scene.physics.add.staticGroup();
    this.atsBody = scene.add.zone(this.ats.x, floorY - 64, 52, 128);
    this.atsWalls.add(this.atsBody);
    this.atsBody.body.enable = false;
    this.lastFiltered = -Infinity;

    this.envelopes = scene.physics.add.group({
      classType: Envelope, defaultKey: 'envelope', maxSize: 48, runChildUpdate: true, allowGravity: false,
    });
    // What the ATS spits out while it's down: rejected CVs (1 damage each).
    this.atsShots = createProjectilePool(scene, {
      texture: 'ats_shot', maxSize: 8, speed: S.ATS_SHOT_SPEED * this.d.speed, size: { w: 10, h: 12 },
      lifetime: 5, rotate: false, walls: null, // the arena has no walls; the low lane skims the floor
    });
    this.thanks = createProjectilePool(scene, {
      texture: 'thanks', maxSize: 6, speed: S.THANKS_SPEED * this.d.speed, size: { w: 12, h: 8 },
      lifetime: B.SHOT_LIFETIME, rotate: false, effects: { jam: TUNING.JAM_TIME }, walls: null,
    });
  }

  // --- boss interface (see ThesisPanel) ---
  get mode() { return 'shoot'; }
  /** Play time in ms (the stage's counter: it stops while paused, unlike time.now). */
  get playNow() { return this.scene.playTime ?? this.scene.time.now; }
  get allowCite() { return true; }
  get citeDamage() { return S.CV_APPLICATIONS; } // a CV counts as several applications
  get citePierces() { return false; }            // it lands on the inbox (and clears mail on the way)
  get citeTexture() { return 'cv'; }
  get citeSpeed() { return S.CV_SPEED; }
  get citeHint() { return 'send your CV'; }
  get hurtboxes() { return this.targets; }
  get hazards() { return [this.envelopes, this.thanks, this.atsShots]; }
  get groundHazards() { return [this.envelopes, this.thanks, this.atsShots]; }
  get answerables() { return null; }
  get shotBlockers() { return this.atsWalls; } // stops APPLY shots, and Jessica
  get hitSound() { return 'applied'; }           // each APPLY that lands: an application sent
  /** The stage's finish (the ACCEPT button) sits on the invitation window's own button. */
  get finishX() { return this.window.x - 2; }
  get finishY() { return this.floorY - 12; }

  laneY(lane) { return this.floorY - (lane === 'high' ? B.LANE_HIGH : B.LANE_LOW); }

  start() {
    this.seq.run(() => this.entrance());
  }

  async entrance() {
    await this.seq.wait(600); // the empty inbox
    await this.seq.tween({ targets: this.window, scale: 1, duration: 350, ease: 'Back.out' }); // pop-up
    this.badge.setText('0').setVisible(true);
    this.showPosting();
    this.page.setVisible(true);
    GameState.bus.emit(EVENTS.BOSS_INTRO, SWARM_NAME, this.health.current, this.health.max,
      { label: labels().applications, fills: true }); // the bar fills as you apply
    this.banner(labels().swarmHint, '#1f5fc8');
    await this.seq.wait(900);
    this.inbox.body.enable = true;
    this.vulnerable = true;
    this.fightStart = this.lastReply = this.playNow;
    this.seq.run(() => this.atsLoop());
    await this.replyLoop();
  }

  /** The inbox answers your applications, and keeps answering if you stop. */
  async replyLoop() {
    while (!this.defeated) {
      const sinceLast = (this.playNow - this.lastReply) / 1000;
      if (!replyDue({ pending: this.pending, sinceLast, every: S.REPLY_EVERY, idle: S.REPLY_IDLE })) {
        await this.seq.wait(100);
        continue;
      }
      const elapsed = (this.playNow - this.fightStart) / 1000;
      const { keys, interval } = this.brain.next(elapsed);
      await Promise.all(keys.map((k) => SWARM_ATTACKS[k](this)));
      // A breather to dodge what was just sent; applications sent meanwhile
      // don't pile up into an instant second wave.
      await this.seq.wait(interval * S.REPLY_REST * 1000);
      this.pending = 0;
      this.lastReply = this.playNow;
    }
  }

  /** The ATS filter wall: warns, slams down, eats applications, lifts. */
  async atsLoop() {
    const s = (secs) => this.seq.wait(secs * 1000);
    await s(S.ATS_FIRST);
    let first = true;
    while (!this.defeated) {
      const floor = this.floorY;
      // Warning: a red line where it will land, and its name the first time.
      if (first) this.banner('ATS FILTER: send your CV through it', '#7a3b00');
      first = false;
      await this.marker(this.ats.x, floor - 2, 56, 4, S.ATS_WARN * this.d.telegraph);
      this.ats.setVisible(true).setY(floor - 140);
      await this.seq.tween({ targets: this.ats, y: floor, duration: 180, ease: 'Quad.in' });
      this.scene.cameras.main.shake(120, 0.006);
      // Anyone standing where it lands is pushed out to the left, then it's solid.
      const p = this.player;
      const left = this.ats.x - 30 - p.body.width / 2;
      if (p.body && p.x > left && p.x < this.ats.x + 30) p.setX(left);
      this.atsBody.body.enable = true;
      // While it's down it spits rejected CVs at her, low then high: jump,
      // crouch. Each one warned by the wall flashing.
      const step = S.ATS_DOWN / S.ATS_SHOTS;
      for (let i = 0; i < S.ATS_SHOTS; i++) {
        await s(step - 0.3);
        this.ats.setTint(0xff8080);
        await s(0.3);
        this.ats.clearTint();
        this.atsShots.shoot(this.ats.x - 34, this.laneY(i % 2 ? 'high' : 'low'), LEFT);
      }
      this.atsBody.body.enable = false;
      await this.seq.tween({ targets: this.ats, y: floor - 140, duration: 350, ease: 'Quad.out' });
      this.ats.setVisible(false);
      await s(S.ATS_EVERY);
    }
  }

  /** An APPLY shot hit the ATS wall: rejected by a keyword scan, and it shows. */
  filtered(shot) {
    playSfx(this.scene, 'spamBlock', { gap: 250 });
    this.ats.setTintFill(0xffffff);
    this.scene.time.delayedCall(50, () => this.ats.active && this.ats.clearTint());
    const now = this.playNow;
    if (now - this.lastFiltered < 400) return;
    this.lastFiltered = now;
    const t = this.scene.add.text(this.ats.x, shot.y - 8, 'FILTERED', {
      fontFamily: 'monospace', fontSize: '8px', color: '#e8604c', stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(DEPTH.BULLETS);
    this.scene.tweens.add({ targets: t, y: t.y - 10, alpha: 0, duration: 500, onComplete: () => t.destroy() });
  }

  /** An APPLY shot (or the CV) reached the inbox: applications sent. */
  hit(_target, amount = 1, shot = null) {
    if (!this.vulnerable || this.defeated) return false;
    this.pending += amount;
    this.sent(shot?.y ?? this.floorY - 60);
    this.health.damage(amount);
    return true;
  }

  /** The posting drawn over the window (logo, title, company, place, meta). */
  makePage(left, top) {
    const scene = this.scene;
    const text = (x, y, color, size = '8px') => scene.add.text(x, y, '', {
      fontFamily: 'monospace', fontSize: size, color, wordWrap: { width: 100 },
    });
    this.logo = scene.add.rectangle(10, 32, 22, 22, 0x2a4f9e).setOrigin(0);       // stand-in: a colour and
    this.logoLetter = text(21, 43, '#ffffff', '10px').setOrigin(0.5);              // the initial...
    this.logoImage = scene.add.image(21, 43, 'logo_0').setVisible(false);          // ...or the company's logo
    this.jobTitle = text(36, 30, '#0a66c2');
    this.jobCompany = text(36, 50, '#1a1a1a');
    this.jobPlace = text(36, 59, '#6b7280');
    this.jobMeta = text(10, 71, '#2e9e5b');
    this.tabText = text(30, 4, '#333a4d');
    this.stamp = text(70, 64, '#ffffff', '10px').setOrigin(0.5).setBackgroundColor('#2e9e5b')
      .setPadding(4, 2).setAngle(-8).setVisible(false);
    for (const o of [this.logo, this.logoLetter, this.logoImage, this.jobTitle, this.jobCompany, this.jobPlace, this.jobMeta]) {
      o.setData('x', o.x); // where each sits, for the slide-in
    }
    return scene.add.container(left, top, [
      this.logo, this.logoLetter, this.logoImage, this.jobTitle, this.jobCompany, this.jobPlace, this.jobMeta, this.tabText, this.stamp,
    ]).setDepth(DEPTH.PROPS + 1).setVisible(false);
  }

  showPosting() {
    const job = jobAt(this.posting);
    const art = this.scene.textures.exists(job.logoKey);
    this.logo.setFillStyle(job.logo).setVisible(!art);
    this.logoLetter.setText(job.company[0]).setVisible(!art);
    if (art) this.logoImage.setTexture(job.logoKey);
    this.logoImage.setVisible(art);
    this.jobTitle.setText(job.title);
    this.jobCompany.setText(job.company);
    this.jobPlace.setText(job.place);
    this.jobMeta.setText(job.meta);
    this.tabText.setText(`Jobs (${this.posting + 1})`);
  }

  /** An application sent: "Applied ✓" on the page, then on to the next posting. */
  nextPosting() {
    this.posting += 1;
    this.stamp.setText('Applied ✓').setVisible(true).setAlpha(1).setScale(1.3);
    this.scene.tweens.killTweensOf(this.stamp);
    this.scene.tweens.add({ targets: this.stamp, scale: 1, duration: 90 });
    this.scene.tweens.add({ targets: this.stamp, alpha: 0, delay: 260, duration: 160 });
    this.showPosting();
    // The new posting slides in, like the next page loading.
    const content = [this.logo, this.logoLetter, this.logoImage, this.jobTitle, this.jobCompany, this.jobPlace, this.jobMeta];
    this.scene.tweens.killTweensOf(content);
    content.forEach((o) => {
      const x = o.getData('x');
      o.setX(x + 10).setAlpha(0.3);
      this.scene.tweens.add({ targets: o, x, alpha: 1, duration: 140, ease: 'Quad.out' });
    });
  }

  /**
   * The interview invitation, written over the mail window: from the last
   * company she applied to, for that job. It stays until she accepts.
   */
  invitation(left, top) {
    const job = jobAt(Math.max(0, this.posting - 1));
    const scene = this.scene;
    const text = (x, y, str, color, { size = '8px', wrap = 0, style = 'normal' } = {}) => scene.add.text(x, y, str, {
      fontFamily: 'monospace', fontSize: size, color, fontStyle: style, lineSpacing: 1,
      ...(wrap ? { wordWrap: { width: wrap } } : {}),
    });
    const parts = [
      text(18, 3, 'Inbox · 1 new', '#ffffff'),
      ...(scene.textures.exists(job.logoKey)
        ? [scene.add.image(15, 28, job.logoKey).setScale(0.85)]           // the sender's logo
        : [scene.add.rectangle(6, 19, 18, 18, job.logo).setOrigin(0),
          text(15, 28, job.company[0], '#ffffff', { size: '10px' }).setOrigin(0.5)]),
      text(28, 18, job.company, '#1a1a1a', { style: 'bold' }),
      text(28, 28, 'to: Jessica', '#6b7280'),
      text(6, 38, 'Invitation to interview', '#1f7a44', { style: 'bold' }),
      text(6, 52, `Hi Jessica, we loved your application for ${job.title}! Can you meet the team?`,
        '#333a4d', { wrap: 132 }),
      text(13, 104, 'Thu 10:00 · video call', '#2a4f9e'),
    ];
    this.invite = scene.add.container(left, top, parts).setDepth(DEPTH.PROPS + 1).setAlpha(0);
    scene.tweens.add({ targets: this.invite, alpha: 1, duration: 200 });
  }

  /** "Sent" feedback: a tick rises off the window's edge, the window jolts. */
  sent(y) {
    this.nextPosting();
    const x = this.inbox.x - 70;
    const tick = this.scene.add.image(x, y, 'envelope_read').setDepth(DEPTH.BULLETS);
    this.scene.tweens.add({ targets: tick, y: y - 14, alpha: 0, duration: 450, onComplete: () => tick.destroy() });
    this.window.setTint(0xd8e6ff);
    this.scene.time.delayedCall(50, () => this.window.active && this.window.clearTint());
  }

  /** Fires one rejection from (x, y) in `dir`; `text` puts a speech bubble on it. */
  send(x, y, dir, speed = S.ENVELOPE_SPEED, text = null) {
    const e = this.envelopes.get(x, y);
    if (!e) return null;
    e.fire(x, y, dir, { speed: speed * this.d.speed, size: { w: 12, h: 8 }, lifetime: 6, rotate: false });
    e.orbit = null;
    e.setAlpha(1).setScale(1);
    if (text) e.say(text);
    return e;
  }

  /** Each reply is more unread mail: the badge counts the rejections. */
  received(n) {
    playSfx(this.scene, 'mailPing'); // the inbox answers: rejections
    this.rejections += n;
    this.badge.setText(String(this.rejections));
    this.scene.tweens.add({ targets: this.badge, scale: 1.5, duration: 70, yoyo: true });
  }

  // --- telegraphs ---

  async flashWindow() {
    playSfx(this.scene, 'telegraph');
    this.window.setTint(0xff8080);
    try {
      await this.seq.wait(B.TELEGRAPH * this.d.telegraph * 1000);
    } finally {
      if (this.window.active) this.window.clearTint();
    }
  }

  async marker(x, y, w, h, secs) {
    const r = this.scene.add.rectangle(x, y, w, h, 0xff3b3b).setDepth(DEPTH.BULLETS);
    this.temps.add(r);
    this.scene.tweens.add({ targets: r, alpha: 0.2, duration: 80, yoyo: true, repeat: -1 });
    try {
      await this.seq.wait(secs * 1000);
    } finally {
      this.temps.delete(r);
      r.destroy();
    }
  }

  banner(text, color = '#d01c1c') {
    const cam = this.scene.cameras.main;
    const t = this.scene.add.text(cam.worldView.centerX, cam.worldView.y + 40, text, {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffffff', backgroundColor: color, padding: { x: 6, y: 3 },
    }).setOrigin(0.5).setDepth(DEPTH.BULLETS);
    this.temps.add(t);
    this.scene.tweens.add({
      targets: t, alpha: 0, delay: 1800, duration: 400,
      onComplete: () => { this.temps.delete(t); t.destroy(); },
    });
  }

  // --- defeat: the email she was applying for ---

  defeat() {
    this.defeated = true;
    this.vulnerable = false;
    this.inbox.body.enable = false;
    this.seq.cancelAll(DEFEATED);
    this.atsBody.body.enable = false; // the filter lifts for good
    if (this.ats.visible) {
      this.scene.tweens.add({
        targets: this.ats, y: this.floorY - 140, alpha: 0, duration: 350, onComplete: () => this.ats.setVisible(false),
      });
    }
    for (const g of [this.envelopes, this.thanks, this.atsShots]) g.getChildren().forEach((e) => e.active && e.kill());
    this.temps.forEach((t) => t.destroy());
    this.temps.clear();
    GameState.bus.emit(EVENTS.BOSS_DEFEATED);

    const outro = new Sequencer(this.scene);
    outro.run(async () => {
      await outro.wait(700);
      // One new email that isn't a rejection: the badge turns green.
      this.badge.setText('1').setBackgroundColor('#2e9e5b');
      await outro.tween({ targets: this.badge, scale: 1.6, duration: 120, yoyo: true });
      await outro.wait(300);
      this.page.destroy(); // no more postings: the one email that matters
      this.window.setTexture('inbox_invite');
      playSfx(this.scene, 'notify'); // the one email that matters
      this.invitation(this.window.x - 75, this.floorY - 160);
      await outro.tween({ targets: this.window, scale: 1.06, duration: 100, yoyo: true });
      this.banner(labels().invite, '#2e9e5b');
      await outro.wait(1600);
      // The invitation's ACCEPT button lights up as the stage's finish (in
      // place of the flag): walk up to the window and into it to accept.
      this.badge.setVisible(false);
      this.emit('defeated');
    });
  }
}

// --- replies: one async function each, keyed by SWARM_PATTERNS -------------
// The first envelope of every reply says it out loud.

const SAY = 'Unfortunately...';

async function line(swarm, lane, count) {
  await swarm.flashWindow();
  await swarm.marker(swarm.slotX, swarm.laneY(lane), 6, 6, 0.2);
  for (let i = 0; i < count; i++) {
    swarm.send(swarm.slotX + i * 20, swarm.laneY(lane), LEFT, undefined, i === 0 ? SAY : null);
  }
  swarm.received(count);
}

const deg = (d) => (d * Math.PI) / 180;

export const SWARM_ATTACKS = Object.freeze({
  // A row of rejections along a lane: crouch under the high one, jump the low one.
  lineHigh: (swarm) => line(swarm, 'high', 5),
  lineLow: (swarm) => line(swarm, 'low', 3),

  // Five rejections aimed at you, opening into a V: stand in a gap.
  async vSpread(swarm) {
    await swarm.flashWindow();
    const from = { x: swarm.slotX, y: swarm.floorY - 60 };
    const aim = Math.atan2(swarm.player.y - from.y, swarm.player.x - from.x);
    for (const off of [-24, -12, 0, 12, 24]) {
      const a = aim + deg(off);
      swarm.send(from.x, from.y, { x: Math.cos(a), y: Math.sin(a) }, undefined, off === 0 ? SAY : null);
    }
    swarm.received(5);
  },

  // Six rejections circle in front of the inbox, then fly at you one by one.
  async circle(swarm) {
    await swarm.flashWindow();
    const ring = [];
    for (let i = 0; i < 6; i++) {
      const e = swarm.send(swarm.centre.x, swarm.centre.y, LEFT, 0, i === 0 ? SAY : null);
      if (!e) continue;
      e.orbit = { cx: swarm.centre.x, cy: swarm.centre.y, r: 46, angle: (i / 6) * Math.PI * 2, speed: 2.2 };
      ring.push(e);
    }
    swarm.received(6);
    await swarm.seq.wait(1600);
    for (const e of ring) {
      if (!e.active || !e.orbit) continue;
      e.orbit = null;
      const a = Math.atan2(swarm.player.y - e.y, swarm.player.x - e.x);
      e.setVelocity(Math.cos(a) * S.ENVELOPE_SPEED * swarm.d.speed, Math.sin(a) * S.ENVELOPE_SPEED * swarm.d.speed);
      e.life = 6;
      await swarm.seq.wait(300);
    }
  },

  // "Thank you for applying": two letters aimed at you. No damage, but they
  // jam your fire for a moment.
  async autoReply(swarm) {
    await swarm.flashWindow();
    for (let i = 0; i < 2; i++) {
      const from = { x: swarm.slotX, y: swarm.floorY - 40 };
      const a = Math.atan2(swarm.player.y - from.y, swarm.player.x - from.x);
      swarm.thanks.shoot(from.x, from.y, { x: Math.cos(a), y: Math.sin(a) });
      if (i === 0) await swarm.seq.wait(300);
    }
    swarm.received(2);
  },

  // Signature, once: "We regret to inform you." Three walls of rejections:
  // the first and last leave a gap at the floor (crouch under them); the
  // middle one is a low stack, two envelopes high (22 px; a jump rises 46),
  // so jump it. A dash or a CV also gets through any of them.
  async regret(swarm) {
    swarm.banner('We regret to inform you');
    const WALLS = {
      crouch: [38, 50, 62, 74, 86, 98, 110], // px above the floor: the lowest clears her crouch (30 px)
      jump: [6, 18],
    };
    for (const gap of ['crouch', 'jump', 'crouch']) {
      await swarm.flashWindow();
      for (const h of WALLS[gap]) swarm.send(swarm.slotX, swarm.floorY - h, LEFT, S.WALL_SPEED);
      swarm.received(WALLS[gap].length);
      await swarm.seq.wait(B.SIGNATURE_GAP * 1600);
    }
  },
});
