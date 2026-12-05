import Phaser from 'phaser';
import { DEPTH } from '../../config/depth.js';
import { TUNING as T } from '../../config/tuning.js';
import { fitBody, isAwake, makeShootable, nearPlayer } from './Enemy.js';

const S = T.STAGE3;

// The Cloud timeout (Stage 3, a cloud service that won't answer; was the
// ticking timer): a grumpy cloud with a clock face, hanging in the air. When
// you come near it counts down 3, 2, 1 over its head, then times out ("504"):
// if you're inside the ring, you lose Motivation. Shoot it before it goes off, or get out of range.
export class CloudTimeout extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'cloudTimeout');
    scene.add.existing(this);
  }

  init(_spawn, { player }) {
    fitBody(this, 'cloudTimeout');
    makeShootable(this, S.HP.cloudTimeout);
    this.body.setAllowGravity(false);
    this.player = player;
    this.fuse = 0;      // > 0 while counting down
    this.rest = 0;      // s before it can start again
    this.home = { x: this.x, y: this.y };
    this.t = Math.random() * 10;
    this.label = this.scene.add.text(this.x, this.y - 18, '', {
      fontFamily: 'monospace', fontSize: '10px', color: '#ffffff', stroke: '#b91c1c', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(DEPTH.ENEMIES + 1);
    this.once('destroy', () => this.label.destroy());
    return this;
  }

  update(_time, delta) {
    if (this.dead) { this.label.setVisible(false); return; }
    this.setVelocity(0, 0);
    if (!isAwake(this)) return;
    const dt = delta / 1000;
    // It hovers about its spot, restless, a lazy loop (still while it counts down).
    if (this.fuse <= 0) {
      this.t += dt;
      this.setPosition(this.home.x + Math.sin(this.t * 1.1) * 22, this.home.y + Math.sin(this.t * 2.2) * 8);
    }
    this.label.setPosition(this.x, this.y - 22);
    this.rest = Math.max(0, this.rest - dt);
    if (this.fuse > 0) {
      this.fuse -= dt;
      this.label.setText(String(Math.max(1, Math.ceil(this.fuse)))).setVisible(true);
      this.angle = Math.sin(this.fuse * 40) * 8; // it shakes as it ticks
      if (this.fuse <= 0) this.ring();
    } else if (this.rest === 0 && nearPlayer(this, this.player, S.TICKER_RADIUS + 60, 90)) {
      this.fuse = S.TICKER_FUSE;
    }
  }

  ring() {
    this.fuse = 0;
    this.rest = S.TICKER_REST;
    this.angle = 0;
    this.label.setVisible(false);
    const t = this.scene.add.text(this.x, this.y - 22, '504 TIMEOUT', {
      fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', backgroundColor: '#b91c1c', padding: { x: 2, y: 1 },
    }).setOrigin(0.5).setDepth(DEPTH.BULLETS);
    this.scene.tweens.add({ targets: t, y: t.y - 10, alpha: 0, duration: 700, onComplete: () => t.destroy() });
    const ring = this.scene.add.circle(this.x, this.y, S.TICKER_RADIUS)
      .setStrokeStyle(3, 0xef4444).setDepth(DEPTH.BULLETS).setScale(0.2);
    this.scene.tweens.add({
      targets: ring, scale: 1, alpha: 0, duration: 300, onComplete: () => ring.destroy(),
    });
    const p = this.player;
    if (Math.hypot(p.x - this.x, p.y - this.y) <= S.TICKER_RADIUS) p.hurt(1); // the dash's i-frames dodge it
  }
}
