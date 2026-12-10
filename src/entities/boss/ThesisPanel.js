import { difficulty } from '../../config/difficulty.js';
import { DEPTH } from '../../config/depth.js';
import { TUNING } from '../../config/tuning.js';
import { EVENTS } from '../../state/events.js';
import { GameState } from '../../state/GameState.js';
import { Settings } from '../../state/Settings.js';
import { labels } from '../../ui/labels.js';
import { Emitter } from '../../systems/Emitter.js';
import { Health } from '../../systems/Health.js';
import { Cancelled, Sequencer } from '../../systems/Sequencer.js';
import { createProjectilePool } from '../Projectile.js';
import { ATTACKS } from './attacks.js';
import { PanelBrain } from './PanelBrain.js';
import { playSfx } from '../../audio/sfx.js';

const B = TUNING.BOSS;
const DEFEATED = new Cancelled('panel-defeated');
export const PANEL_NAME = 'THE THESIS PANEL';

// x positions inside the 480 px hall (§8): three lecterns, the door on the right.
// The supervisor sits on the right, so his "!" volleys cross the whole hall.
const DOOR_X = 442;
const SEATS = [
  { role: 'internal', x: 250 },
  { role: 'external', x: 322 },
  { role: 'supervisor', x: 394 },
];

/**
 * The boss: three empty gowns sharing one HP pool ("Panel's Comprehension").
 * Emits 'defeated' once they have left through the door.
 *
 * Boss interface, used by StageScene (every stage's boss provides it):
 *   mode            'speak' | 'shoot' — what Jessica's J does during the fight
 *   allowCite       true if K (spend 1 KN) works in this fight
 *   hurtboxes       group her attacks hit; hit(target, amount, shot) -> bool
 *   hazards         pools/groups that hurt her
 *   groundHazards   the hazards the ground destroys
 *   answerables     optional pool her attacks can pop; answer(obj)
 *   start()         begins the entrance and fight
 *   'defeated'      emitted when the arena can open
 */
export class ThesisPanel extends Emitter {
  constructor(scene, { arenaX, floorY, player }) {
    super();
    this.scene = scene;
    this.player = player;
    this.floorY = floorY;
    this.right = arenaX + 480;
    this.doorX = arenaX + DOOR_X;
    this.vulnerable = false; // ignores damage during the walk-in (§8)
    this.defeated = false;
    this.temps = new Set();  // telegraph markers, destroyed on defeat
    this.sways = [];
    this.seq = new Sequencer(scene);

    this.d = difficulty(Settings.get('difficulty')); // read once, when the stage starts
    this.health = new Health(this.d.hp);
    this.brain = new PanelBrain({
      maxHp: this.d.hp, intervalStart: this.d.intervalStart, intervalEnd: this.d.intervalEnd,
      rampTime: B.RAMP_TIME, pressureAt: this.d.pressureAt, signatureAt: this.d.signatureAt,
    });
    this.health.on('changed', (current, max) => {
      this.brain.onHp(current);
      GameState.bus.emit(EVENTS.BOSS_HP, current, max);
    });
    this.health.on('died', () => this.defeat());

    this.door = scene.add.image(this.doorX, floorY, 'hall_door').setOrigin(0.5, 1).setDepth(DEPTH.PROPS);
    for (const seat of SEATS) {
      scene.add.image(arenaX + seat.x, floorY, 'lectern').setOrigin(0.5, 1).setDepth(DEPTH.LECTERN);
    }

    this.examiners = scene.physics.add.group({ allowGravity: false, immovable: true });
    this.members = SEATS.map((seat) => {
      const m = this.examiners.create(this.doorX, this.groundY, `examiner_${seat.role}`);
      m.role = seat.role;
      m.seatX = arenaX + seat.x;
      m.setVisible(false).setDepth(DEPTH.BOSS);
      // Hurtbox = only what shows above the lectern (head and shoulders), so
      // nothing lands "through" the lectern. Feet on the floor; the size comes
      // from the art (stand-in 48 x 64, PixelLab bosses 64 x 96).
      const visible = m.height - B.LECTERN_H;
      const bw = Math.round(m.width * 0.6);
      m.body.setSize(bw, visible - 4).setOffset((m.width - bw) / 2, 4);
      return m;
    });

    // Questions and exclamations; glyphs stay upright. Body = the glyph's art.
    const pool = (texture, speed, maxSize, lifetime = B.SHOT_LIFETIME) => {
      const img = scene.textures.get(texture).getSourceImage();
      return createProjectilePool(scene, {
        texture, maxSize, lifetime, rotate: false,
        speed: speed * this.d.speed, size: { w: img.width - 2, h: img.height - 2 },
        walls: null, // the hall has no walls; the low lane skims the floor
      });
    };
    this.pools = {
      exclaim: pool('ex_small', B.EXCLAIM_SPEED, 16),
      slam: pool('ex_big', B.SLAM_SPEED, 4),
      fan: pool('q_small', B.FAN_SPEED, 16),
      bigQuestion: pool('q_big', B.BIG_Q_SPEED, 4, B.BIG_Q_LIFE),
    };
  }

  // Examiner centre, standing on the floor (half the art's height up).
  get groundY() { return this.floorY - this.scene.textures.get('examiner_internal').getSourceImage().height / 2; }

  // --- boss interface (see the class comment) ---
  get mode() { return 'speak'; } // the thesis defence: words, not bullets
  /** Play time in ms (the stage's counter: it stops while paused, unlike time.now). */
  get playNow() { return this.scene.playTime ?? this.scene.time.now; }
  get allowCite() { return true; }
  get citeDamage() { return B.CITE_DAMAGE; }
  get citePierces() { return false; }
  get citeTexture() { return 'citation'; }
  get citeHint() { return 'cite a source'; }
  get hurtboxes() { return this.examiners; }
  get hazards() { return Object.values(this.pools); }
  get groundHazards() { return [this.pools.fan, this.pools.slam, this.pools.bigQuestion]; }
  get answerables() { return this.pools.bigQuestion; }

  member(role) { return this.members.find((m) => m.role === role); }

  laneY(lane) { return this.floorY - (lane === 'high' ? B.LANE_HIGH : B.LANE_LOW); }

  /** Starts the entrance, then the fight. Safe to call once. */
  start() {
    this.seq.run(() => this.entrance());
  }

  // §8 entrance, in beats. The name card and HP bar come last, as confirmation.
  async entrance() {
    await this.seq.wait(700);            // the empty hall; the camera settles
    await this.shakeDoor(this.seq);      // something is coming (audio hook: bell)
    for (const m of this.members) {      // one at a time, walking right to left
      await this.walkIn(m);
      await this.personality(m);
    }
    // The bar fills as the panel comes to understand the thesis.
    GameState.bus.emit(EVENTS.BOSS_INTRO, PANEL_NAME, this.health.current, this.health.max,
      { label: labels().bossHp, fills: true });
    await this.seq.wait(1000);
    this.vulnerable = true;
    this.members.forEach((m, i) => this.sways.push(this.scene.tweens.add({
      targets: m, angle: { from: -2, to: 2 }, duration: 900 + i * 130, yoyo: true, repeat: -1, ease: 'Sine.inOut',
    })));
    this.fightStart = this.playNow;
    await this.fightLoop();
  }

  async fightLoop() {
    while (!this.defeated) {
      const elapsed = (this.playNow - this.fightStart) / 1000;
      const { keys, interval } = this.brain.next(elapsed);
      await Promise.all(keys.map((k) => ATTACKS[k](this)));
      await this.seq.wait(interval * 1000);
    }
  }

  async shakeDoor(seq) {
    await seq.tween({ targets: this.door, x: this.doorX + 2, duration: 40, yoyo: true, repeat: 5 });
    this.door.x = this.doorX;
  }

  async walkIn(m) {
    this.door.setAlpha(0.35); // door open
    m.setPosition(this.doorX, this.groundY).setVisible(true).setFlipX(true);
    await this.seq.wait(150);
    this.door.setAlpha(1);
    await this.walk(this.seq, m, m.seatX, B.WALK_SPEED);
  }

  /**
   * Walks an examiner to `toX` with a small bob, so a gown steps instead of
   * gliding (the stand-in art has no walk frames yet).
   */
  async walk(seq, m, toX, speed) {
    const bob = this.scene.tweens.add({ targets: m, y: this.groundY - 2, duration: 140, yoyo: true, repeat: -1 });
    try {
      await seq.tween({ targets: m, x: toX, duration: (Math.abs(m.x - toX) / speed) * 1000 });
    } finally {
      bob.remove();
      m.y = this.groundY;
    }
  }

  // A personality beat for each, from tweens on the existing sprite (§8).
  async personality(m) {
    if (m.role === 'supervisor') {         // raises the pen
      await this.seq.tween({ targets: m, y: m.y - 5, angle: -8, duration: 180, yoyo: true, hold: 250 });
    } else if (m.role === 'external') {    // adjusts the glasses
      await this.seq.tween({ targets: m, scaleX: 0.85, duration: 110, yoyo: true, repeat: 1 });
    } else {                               // leafs through papers
      await this.seq.tween({ targets: m, angle: 5, duration: 70, yoyo: true, repeat: 3 });
    }
    m.setAngle(0);
    await this.seq.wait(250);
  }

  /** A player bullet touched an examiner. Returns true if it counted. */
  hit(m, amount = 1) {
    if (!this.vulnerable || this.defeated) return false;
    m.setTintFill(0xffffff);
    this.scene.time.delayedCall(TUNING.ENEMY_FLASH_MS, () => m.active && m.clearTint());
    this.health.damage(amount);
    return true;
  }

  // --- telegraphs --------------------------------------------------------

  async telegraph(m) {
    playSfx(this.scene, 'telegraph');
    m.setTint(0xff5050);
    try { await this.seq.wait(B.TELEGRAPH * this.d.telegraph * 1000); } finally { if (m.active) m.clearTint(); }
  }

  /** A line of speech hit a big "?". Returns true when it has been answered. */
  answer(q) {
    q.hp -= 1;
    q.setTintFill(0xffffff);
    this.scene.time.delayedCall(TUNING.ENEMY_FLASH_MS, () => q.active && q.clearTint());
    if (q.hp > 0) return false;
    q.kill();
    return true;
  }

  floorMark(x, secs) {
    return this.marker(x, this.floorY - 2, 24, 4, secs);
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

  // --- defeat ------------------------------------------------------------

  defeat() {
    this.defeated = true;
    this.vulnerable = false;
    this.seq.cancelAll(DEFEATED); // the fight loop exits through its catch
    for (const p of Object.values(this.pools)) p.getChildren().forEach((b) => b.active && b.kill());
    this.temps.forEach((t) => t.destroy());
    this.sways.forEach((t) => t.remove());
    GameState.bus.emit(EVENTS.BOSS_DEFEATED);

    // The panel doesn't end the stage: the gowns withdraw through the same door (§8).
    // They understood: all three nod together, the door opens, and they file out
    // in a short queue (nearest the door first), each fading as it goes through.
    const outro = new Sequencer(this.scene);
    outro.run(async () => {
      for (const m of this.members) {
        m.body.enable = false;
        m.setAngle(0).setY(this.groundY);
      }
      await outro.wait(350);
      this.members.forEach((m) => m.clearTint()); // after the last hit's flash
      await outro.tween({ targets: this.members, y: this.groundY + 3, duration: 130, yoyo: true, repeat: 1 });
      await outro.wait(250);

      this.door.setAlpha(0.35); // open
      await Promise.all([...this.members].reverse().map(async (m, i) => {
        await outro.wait(i * 320);
        m.setFlipX(false); // face the door
        await this.walk(outro, m, this.doorX, B.WALK_SPEED * 1.5);
        await outro.tween({ targets: m, alpha: 0, duration: 150 });
      }));
      this.door.setAlpha(1); // closed behind them
      this.emit('defeated');
    });
  }
}
