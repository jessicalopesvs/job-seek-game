import Phaser from 'phaser';
import { DEPTH } from '../../config/depth.js';
import { TUNING as T } from '../../config/tuning.js';
import { fitBody, isAwake, makePersuadable, nearPlayer, patrolBounds, patrolStep } from './Enemy.js';

const STROLL = 40;  // px/s, pacing about
const HUSTLE = 75;  // px/s, closing in on Jessica
const SEE = 200;    // px: spots her from here
const PITCH_EVERY = 2.2; // s between sales lines
const BACK_OFF = 1.4;     // s he backs away after touching her (or he sticks to her)
const CLOSE = 14;         // px: near enough, he stops instead of jittering on her
const PITCHES = [
  'Earn money from home!', 'No experience needed!', '$5000 a week!!',
  'Just pay a small fee!', 'Be your own boss!', 'Limited spots, act now!',
  "It's NOT a pyramid!", 'Send me your bank\ndetails, quick!',
];

// The Job scammer (Stage 2): a shady type in a trench coat and sunglasses,
// waving a fan of cash. Paces about, then hustles toward Jessica with a
// too-good-to-be-true pitch. Touching him costs Motivation. A person, so he's
// won over (talked out of it), never killed.
export class ScamOffer extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'scam');
    scene.add.existing(this);
  }

  init({ range, col }, { player }) {
    fitBody(this, 'scam');
    this.contactKey = 'scam';
    makePersuadable(this, T.STAGE2.HP.scam, "...fine, I'll get\na real job.");
    Object.assign(this, patrolBounds(range ?? [col - 3, col + 3], this.body));
    this.player = player;
    this.dir = -1;
    this.pitchIn = Math.random() * PITCH_EVERY;
    this.backOff = 0;
    return this;
  }

  update(_time, delta) {
    if (this.dead) {
      this.bubble?.destroy();
      this.bubble = null;
      return;
    }
    if (!isAwake(this)) { this.setVelocityX(0); return; }
    const dt = delta / 1000;
    const spotted = nearPlayer(this, this.player, SEE, 80);
    const dx = this.player.x - this.x;
    if (this.backOff > 0) { // just got her: step back, still facing her, then try again
      this.backOff -= dt;
      const away = dx < 0 ? 1 : -1;
      const atEdge = (away < 0 && this.x <= this.minX) || (away > 0 && this.x >= this.maxX);
      this.setVelocityX(atEdge ? 0 : away * STROLL);
      this.setFlipX(dx < 0);
    } else if (spotted) { // straight at her, within his patch
      this.dir = dx < 0 ? -1 : 1;
      const atEdge = (this.dir < 0 && this.x <= this.minX) || (this.dir > 0 && this.x >= this.maxX);
      this.setVelocityX(atEdge || Math.abs(dx) < CLOSE ? 0 : this.dir * HUSTLE);
      this.setFlipX(this.dir < 0);
    } else {
      patrolStep(this, STROLL);
    }
    this.pitchIn -= dt;
    if (spotted && this.pitchIn <= 0) {
      this.pitchIn = PITCH_EVERY;
      this.say(PITCHES[Math.floor(Math.random() * PITCHES.length)]);
    }
    this.bubble?.setPosition(this.x, this.y - this.displayHeight / 2 - 2);
  }

  /** He got her: he backs off before trying again. */
  onTouched() {
    this.backOff = BACK_OFF;
    this.pitchIn = 0.3;
    this.say(Math.random() < 0.5 ? 'Think about it!' : 'Call me!');
  }

  say(text) {
    this.bubble?.destroy();
    const b = this.scene.add.text(this.x, this.y - this.displayHeight / 2 - 2, text, {
      fontFamily: 'monospace', fontSize: '8px', color: '#1a1a1a', backgroundColor: '#ffe9a8',
      padding: { x: 2, y: 1 }, align: 'center',
    }).setOrigin(0.5, 1).setDepth(DEPTH.BULLETS);
    this.bubble = b;
    this.scene.time.delayedCall(1500, () => {
      if (this.bubble === b) this.bubble = null;
      b.destroy();
    });
  }

  destroy(fromScene) {
    this.bubble?.destroy();
    this.bubble = null;
    super.destroy(fromScene);
  }
}
