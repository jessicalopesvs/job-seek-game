import Phaser from 'phaser';
import { PLAYER_ART } from '../config/playerArt.js';
import { TUNING } from '../config/tuning.js';
import { createControls } from '../input/bindings.js';
import { Ambience, Music } from '../audio/music.js';
import { playSfx } from '../audio/sfx.js';

const S = TUNING.STAGE3;
const RUNWAY_Y = 222;     // the top of the runway (the ground line)
const DRIFT = 46;         // px/s: the plane always glides forward a little
const SPEED = 110;        // px/s: her control on top of the drift
const SINK = 18;          // px/s: it settles down on its own, gently

/**
 * The end of the Interview Flight (Stage 3): the offer is in, and she brings
 * her CV in to land. Its own scene: the sky going by, and the ground is all
 * runway, ACCEPT OFFER painted on it. When the plane touches the ground: it
 * bounces, rolls to a stop, "Jessica Landed a Job!", and the stage scene (asleep
 * meanwhile) is told to clear: APPROVED and the results, then the celebration.
 * Started by StageScene with { stageKey }; stops itself when that stage stops.
 */
export default class LandingScene extends Phaser.Scene {
  constructor() {
    super('Landing');
  }

  init({ stageKey }) {
    this.stageKey = stageKey;
    this.landed = false;
  }

  create() {
    const { width, height } = this.scale;
    const stage = this.scene.get(this.stageKey);
    stage.events.once('shutdown', () => this.scene.stop()); // retry, next, title: all go with it

    this.cameras.main.setBackgroundColor('#9fd0f0').fadeIn(500);
    Music.play('landing');
    Ambience.play(['wind']);
    this.sky = this.add.tileSprite(0, RUNWAY_Y - 268 + 30, width, 268, 'bg_flight_wide').setOrigin(0); // tiles without a seam
    // The ground is runway, end to end.
    this.add.rectangle(0, RUNWAY_Y, width, height - RUNWAY_Y, 0x2f333c).setOrigin(0); // the apron below
    this.runway = this.add.tileSprite(0, RUNWAY_Y, width, 32, 'runway_tile').setOrigin(0);
    this.sign = this.add.image(width * 0.62, RUNWAY_Y + 10, 'accept_runway').setScale(1.5);

    this.jessica = this.add.sprite(-40, 70, PLAYER_ART.texture).setScale(S.FLY_SCALE).setDepth(2);
    this.jessica.play('crouch');
    this.plane = this.add.image(0, 0, 'cv_plane').setScale(S.FLY_SCALE + 0.1).setDepth(1);
    this.feet = (TUNING.FEET_Y - TUNING.FRAME.h / 2) * S.FLY_SCALE;
    this.controls = createControls(this);
    this.entering = true;
    this.tweens.add({ targets: this.jessica, x: 90, duration: 1100, ease: 'Quad.out', onComplete: () => { this.entering = false; } });

    this.hint = this.add.text(width / 2, 34, 'Bring your CV in: land on the runway!', {
      fontFamily: 'monospace', fontSize: '11px', color: '#ffffff', backgroundColor: '#2a4f9e', padding: { x: 6, y: 3 },
    }).setOrigin(0.5);
    this.tweens.add({ targets: this.hint, alpha: 0.6, duration: 600, yoyo: true, repeat: -1 });
  }

  update(_time, delta) {
    const dt = delta / 1000;
    const { width } = this.scale;
    const j = this.jessica;
    // The world goes by while she's in the air, and slows to a stop once she lands.
    const pace = this.landed ? this.rollSpeed : DRIFT + 60;
    this.sky.tilePositionX += pace * 0.15 * dt;
    this.runway.tilePositionX += pace * dt;
    this.sign.x -= pace * dt;
    if (this.sign.x < -this.sign.displayWidth) this.sign.x = width + this.sign.displayWidth;

    if (!this.landed && !this.entering) {
      const c = this.controls;
      const sx = (c.isDown('right') ? 1 : 0) - (c.isDown('left') ? 1 : 0);
      const sy = (c.isDown('down') ? 1 : 0) - (c.isDown('up') || c.isDown('jump') ? 1 : 0);
      j.x = Phaser.Math.Clamp(j.x + (sx * SPEED) * dt, 40, width - 60);
      j.y = Math.max(40, j.y + (sy * SPEED + SINK) * dt);
      if (j.y + this.feet + 8 >= RUNWAY_Y) this.touchDown();
    }
    if (this.landed) this.rollSpeed = Math.max(0, this.rollSpeed - 90 * dt);
    this.plane.setPosition(j.x - 2, j.y + this.feet + 2);
  }

  /** Wheels (well, paper) on the ground: bounce, roll, the line, then the results. */
  touchDown() {
    this.landed = true;
    this.rollSpeed = DRIFT + 60;
    this.hint.destroy();
    const j = this.jessica;
    j.y = RUNWAY_Y - this.feet - 8;
    this.tweens.add({ targets: j, y: j.y - 6, duration: 120, yoyo: true, repeat: 1 });
    this.cameras.main.shake(140, 0.004);
    playSfx(this, 'jump', { volume: 1.2, rate: 0.7 }); // the bump of the touchdown
    playSfx(this, 'bell');
    for (let i = 0; i < 6; i++) { // a puff of dust off the runway
      const p = this.add.circle(j.x - 10 - i * 4, RUNWAY_Y - 2, 3, 0xe9edf5).setDepth(3);
      this.tweens.add({ targets: p, x: p.x - 20, y: p.y - 8 - i * 2, alpha: 0, scale: 2, duration: 600, onComplete: () => p.destroy() });
    }
    const msg = this.add.text(this.scale.width / 2, 80, 'Jessica Landed a Job!', {
      fontFamily: 'monospace', fontSize: '18px', color: '#ffffff', backgroundColor: '#15803d', padding: { x: 10, y: 6 },
    }).setOrigin(0.5).setDepth(5).setScale(0);
    this.tweens.add({ targets: msg, scale: 1, duration: 320, ease: 'Back.out' });
    this.time.delayedCall(2600, () => this.scene.get(this.stageKey)?.clear());
  }
}
