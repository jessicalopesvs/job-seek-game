import Phaser from 'phaser';
import { DEPTH } from '../../config/depth.js';
import { TUNING as T } from '../../config/tuning.js';
import { fitBody, isAwake, makePersuadable, patrolBounds, patrolStep } from './Enemy.js';

const SPEED = 55;
const ASKS = ['Tell me more about\nyour experience!', "Let's hop on a call!", 'You seem like a\ngreat fit!'];

// The Ghosting recruiter (Stage 2): a person who walks up and down asking
// about your experience, then every few seconds ghosts you: turns into a
// bedsheet ghost. While ghosted, your bullets go straight through: shots
// wasted on nobody. Human, so won over, never killed.
export class GhostingRecruiter extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'ghost');
    scene.add.existing(this);
  }

  init({ range }) {
    fitBody(this, 'ghost');
    this.contactKey = 'ghost'; // what touching them does, whichever texture they wear
    this.vanishOnWin = true;   // ghosting: the only one who disappears when won over
    makePersuadable(this, T.STAGE2.HP.ghost, "We'll be in touch!"); // human: won over, never killed
    Object.assign(this, patrolBounds(range, this.body));
    this.dir = -1;
    this.ghosted = false;
    this.phase = T.STAGE2.GHOST_SHOWN * Math.random();
    return this;
  }

  update(_time, delta) {
    if (this.dead) { // won over: their own line takes over
      this.bubble?.destroy();
      this.bubble = null;
      return;
    }
    if (!isAwake(this)) { this.setVelocityX(0); return; }
    this.phase -= delta / 1000;
    if (this.phase <= 0) {
      this.ghosted = !this.ghosted;
      this.phase = this.ghosted ? T.STAGE2.GHOST_HIDDEN : T.STAGE2.GHOST_SHOWN;
      // With real art the recruiter (walking) turns into a bedsheet ghost (a
      // see-through one, so it still reads as "not there"); the stand-in just fades.
      const sheet = this.scene.textures.exists('ghost_sheet');
      if (sheet && this.ghosted) this.stop().setTexture('ghost_sheet');
      else if (sheet) {
        this.setTexture('ghost');
        if (this.scene.anims.exists('ghost_move')) this.play('ghost_move');
      }
      this.scene.tweens.add({ targets: this, alpha: this.ghosted ? (sheet ? 0.55 : 0.2) : 1, duration: 200 });
      if (this.ghosted) this.say('...');
      else this.say(ASKS[Math.floor(Math.random() * ASKS.length)]);
    }
    patrolStep(this, SPEED);
    this.bubble?.setPosition(this.x, this.y - this.displayHeight / 2 - 2);
  }

  /** A speech bubble over their head for a moment: keen, then nothing. */
  say(text) {
    this.bubble?.destroy();
    const b = this.scene.add.text(this.x, this.y - this.displayHeight / 2 - 2, text, {
      fontFamily: 'monospace', fontSize: '8px', color: '#1a1a1a', backgroundColor: '#ffffff',
      padding: { x: 2, y: 1 }, align: 'center',
    }).setOrigin(0.5, 1).setDepth(DEPTH.BULLETS);
    this.bubble = b;
    this.scene.time.delayedCall(1300, () => {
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
