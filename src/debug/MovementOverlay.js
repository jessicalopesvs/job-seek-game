import { jumpEnvelope } from '../config/tuning.js';
import { DEPTH } from '../config/depth.js';

// Fixed-to-camera readout for tuning movement. Shown with ?debug.
export default class MovementOverlay {
  constructor(scene) {
    const { rise, airDistance } = jumpEnvelope();
    this.expected = `expected rise ${rise.toFixed(1)}  dist ${airDistance.toFixed(1)}`;
    this.text = scene.add.text(4, 16, '', {
      fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', backgroundColor: '#00000088',
    }).setScrollFactor(0).setDepth(DEPTH.OVERLAY);
  }

  update(p) {
    const v = p.body.velocity;
    this.text.setText([
      `fps ${Math.round(p.scene.game.loop.actualFps)}  col ${Math.floor(p.x / 32)}  anim ${p.anims.currentAnim?.key ?? '-'}  grounded ${p.grounded}  crouch ${p.crouching}`,
      `vx ${v.x.toFixed(0)}  vy ${v.y.toFixed(0)}  caffeine ${p.caffeine.toFixed(2)}`,
      `invuln ${p.isInvulnerable}  slowed ${p.slowed}  bullets ${p.bullets.countActive()}`,
      `last jump rise ${p.jumpStats.rise.toFixed(1)}  dist ${p.jumpStats.distance.toFixed(1)}`,
      this.expected,
    ]);
  }
}
