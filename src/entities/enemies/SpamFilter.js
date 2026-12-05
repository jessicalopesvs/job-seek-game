import Phaser from 'phaser';
import { DEPTH } from '../../config/depth.js';
import { fitBody } from './Enemy.js';
import { playSfx } from '../../audio/sfx.js';

const SHOW_EVERY = 400; // ms between "FILTERED" pop-ups, so a held fire doesn't spam them

// The Spam filter (Stage 2): a floating shield that eats your bullets. It does
// no harm and can't be destroyed: go round it or over it. It must SHOW that it
// blocks — shooting something with no reaction reads as a bug (§7).
export class SpamFilter extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'spamFilter');
    scene.add.existing(this);
  }

  init() {
    fitBody(this, 'spamFilter');
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.baseY = this.y;
    this.baseX = this.x;
    this.t = Math.random() * 10;
    this.lastShown = -Infinity;
    return this;
  }

  update(_time, delta) {
    this.t += delta / 1000;
    // Patrols its spot: a slow figure-of-eight, so you time your way past it.
    this.y = this.baseY + Math.sin(this.t * 1.6) * 10;
    this.x = this.baseX + Math.sin(this.t * 0.8) * 18;
  }

  /** A bullet hit it. */
  block() {
    playSfx(this.scene, 'spamBlock', { gap: 250 });
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(50, () => this.active && this.clearTint());
    const now = this.scene.time.now;
    if (now - this.lastShown < SHOW_EVERY) return;
    this.lastShown = now;
    const label = this.scene.add.text(this.x, this.y - 20, 'FILTERED', {
      fontFamily: 'monospace', fontSize: '8px', color: '#e8604c', stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(DEPTH.BULLETS);
    this.scene.tweens.add({ targets: label, y: label.y - 10, alpha: 0, duration: 500, onComplete: () => label.destroy() });
  }
}
