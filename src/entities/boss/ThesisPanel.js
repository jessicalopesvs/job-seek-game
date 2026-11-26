import { DEPTH } from '../../config/depth.js';
import { TUNING } from '../../config/tuning.js';
import { EVENTS } from '../../state/events.js';
import { GameState } from '../../state/GameState.js';
import { Emitter } from '../../systems/Emitter.js';
import { Health } from '../../systems/Health.js';
import { Cancelled, Sequencer } from '../../systems/Sequencer.js';
import { createProjectilePool } from '../Projectile.js';
import { ATTACKS } from './attacks.js';
import { PanelBrain } from './PanelBrain.js';

const B = TUNING.BOSS;
const DEFEATED = new Cancelled('panel-defeated');
export const PANEL_NAME = 'THE THESIS PANEL';

// x positions inside the 480 px hall (§8): three lecterns, the door on the right.
const DOOR_X = 442;
const SEATS = [
  { role: 'supervisor', x: 250 },
  { role: 'external', x: 322 },
  { role: 'internal', x: 394 },
];

/**
 * The boss: three empty gowns sharing one HP pool ("Panel's Patience").
 * Emits 'defeated' once they have left through the door.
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

    this.health = new Health(B.HP);
    this.brain = new PanelBrain({
      maxHp: B.HP, intervalStart: B.INTERVAL_START, intervalEnd: B.INTERVAL_END,
      rampTime: B.RAMP_TIME, pressureAt: B.PRESSURE_AT, signatureAt: B.SIGNATURE_AT,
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
      m.body.setSize(30, 56).setOffset(9, 4);
      return m;
    });

    const pool = (texture, speed, maxSize) => {
      const img = scene.textures.get(texture).getSourceImage(); // body = the shot's art
      return createProjectilePool(scene, { texture, speed, maxSize, size: { w: img.width, h: img.height } });
    };
    this.pools = {
      question: pool('question', B.QUESTION_SPEED, 6),
      sweep: pool('sweep', B.SWEEP_SPEED, 8),
      paper: pool('paper', B.FAN_SPEED, 16),
      strike: pool('strike', B.STRIKE_SPEED, 4),
    };
  }

  get groundY() { return this.floorY - 32; }                 // examiner centre, standing on the floor
  get pulpitY() { return this.groundY - B.PULPIT_RISE; }      // standing behind a lectern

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
    GameState.bus.emit(EVENTS.BOSS_INTRO, PANEL_NAME, this.health.current, this.health.max);
    await this.seq.wait(1000);
    this.vulnerable = true;
    this.members.forEach((m, i) => this.sways.push(this.scene.tweens.add({
      targets: m, angle: { from: -2, to: 2 }, duration: 900 + i * 130, yoyo: true, repeat: -1, ease: 'Sine.inOut',
    })));
    this.fightStart = this.scene.time.now;
    await this.fightLoop();
  }

  async fightLoop() {
    while (!this.defeated) {
      const elapsed = (this.scene.time.now - this.fightStart) / 1000;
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
    await this.seq.tween({ targets: m, x: m.seatX, duration: (Math.abs(this.doorX - m.seatX) / B.WALK_SPEED) * 1000 });
    await this.seq.tween({ targets: m, y: this.pulpitY, duration: 250, ease: 'Quad.out' });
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
  hit(m) {
    if (!this.vulnerable || this.defeated) return false;
    m.setTintFill(0xffffff);
    this.scene.time.delayedCall(TUNING.ENEMY_FLASH_MS, () => m.active && m.clearTint());
    this.health.damage(1);
    return true;
  }

  // --- telegraphs --------------------------------------------------------

  async telegraph(m) {
    m.setTint(0xff5050);
    try { await this.seq.wait(B.TELEGRAPH * 1000); } finally { if (m.active) m.clearTint(); }
  }

  laneWarning(lane) {
    return this.marker(this.right - 6, this.laneY(lane), 6, 6, B.TELEGRAPH);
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
    const outro = new Sequencer(this.scene);
    outro.run(async () => {
      await outro.wait(400);
      for (const m of [...this.members].reverse()) { // nearest the door leaves first
        m.body.enable = false;
        m.setAngle(0).clearTint().setFlipX(false);
        await outro.tween({ targets: m, y: this.groundY, duration: 200 });
        await outro.tween({ targets: m, x: this.doorX, duration: (Math.abs(this.doorX - m.x) / B.WALK_SPEED) * 1000 });
        await outro.tween({ targets: m, alpha: 0, duration: 150 });
      }
      await this.shakeDoor(outro);
      this.emit('defeated');
    });
  }
}
