// The ending (after Stage 3's APPROVED): Jessica got the job. The game ends
// here, with a celebration on the street: everyone she met is there, hopping,
// the rain has stopped, Ireland's and Brazil's flags, confetti in their colours.
import Phaser from 'phaser';
import { Ambience, Music } from '../audio/music.js';
import { PLAYER_ART } from '../config/playerArt.js';
import { STAGE1_SKY_COLOR, STREET_BASE_Y } from '../config/stageArt.js';
import { createAmbient } from '../level/ambient.js';
import { createSky } from '../level/background.js';
import { GameState } from '../state/GameState.js';
import { labels } from '../ui/labels.js';

const FONT = { fontFamily: 'monospace', color: '#ffffff', stroke: '#1a1a1a', strokeThickness: 3 };

// Everyone she met, by texture key. Back row: the bosses (bigger, a step
// behind). Front row: the minions. Flyers hover. `needsArt` cast members only
// appear once their real art exists (Stage 2's minions are stand-in blocks).
const CAST = [
  // back row
  { key: 'examiner_internal', x: 58, row: 'back' },
  { key: 'examiner_external', x: 104, row: 'back' },
  { key: 'examiner_supervisor', x: 150, row: 'back' },
  { key: 'interviewer_recruiter', x: 334, row: 'back' },
  { key: 'interviewer_techLead', x: 374, row: 'back' },
  { key: 'interviewer_manager', x: 414, row: 'back', flip: true },
  // front row
  { key: 'pandas', x: 22, row: 'front' },
  { key: 'deadline', x: 80, row: 'front' },
  { key: 'child', x: 128, row: 'front' },
  { key: 'supervisor', x: 186, row: 'front' },
  { key: 'overfitBot', x: 296, row: 'front', flip: true },
  { key: 'child', x: 350, row: 'front', flip: true },
  { key: 'numpy', x: 392, row: 'front', flip: true },
  { key: 'ghost', x: 430, row: 'front', flip: true, needsArt: true },
  { key: 'autoReply', x: 202, row: 'back', needsArt: true }, // back row: the middle is Jessica's dance floor
  // flyers
  { key: 'exam', x: 70, y: 112, row: 'air' },
  { key: 'book', x: 410, y: 104, row: 'air', flip: true },
  { key: 'cloudTimeout', x: 300, y: 96, row: 'air' },
  { key: 'spinner', x: 190, y: 92, row: 'air', needsArt: true },
];

export default class EndingScene extends Phaser.Scene {
  constructor() {
    super('Ending');
  }

  create() {
    const { width, height } = this.scale;
    const groundY = height - 32;
    this.cameras.main.setBackgroundColor(STAGE1_SKY_COLOR).fadeIn(600);
    Music.play('ending'); // the celebration
    Ambience.stop();

    // The street, the rain has stopped. The bus and gulls still pass.
    createSky(this, { width, bottomY: groundY - STREET_BASE_Y + 90 });
    const streetH = this.textures.get('bg_street').getSourceImage().height;
    this.add.tileSprite(0, groundY - STREET_BASE_Y, width, streetH, 'bg_street').setOrigin(0).setDepth(-0.6);
    createAmbient(this, {
      street: null, busBottomY: groundY, busScroll: [0, 0], skyScroll: [0, 0], busDepth: -0.5,
      gullBand: [groundY - STREET_BASE_Y - 40, groundY - STREET_BASE_Y + 20],
    });
    const tiles = this.textures.get('stage1_tiles');
    if (!tiles.has('cobble')) tiles.add('cobble', 0, 0, 0, 32, 32);
    this.add.tileSprite(0, groundY, width, 32, 'stage1_tiles', 'cobble').setOrigin(0).setDepth(4);

    // The Irish flag, big, waving behind everyone.
    const flag = this.add.sprite(458, groundY, 'flag', 0).setOrigin(0.5, 1).setScale(1.6).setDepth(-0.2);
    if (this.anims.exists('flag_wave')) flag.play('flag_wave');
    // Brazil's, on the other side: where she's from, where she landed.
    if (this.textures.exists('flag_brazil')) {
      const br = this.add.sprite(26, groundY, 'flag_brazil', 0).setOrigin(0.5, 1).setScale(1.6).setDepth(-0.2);
      if (this.anims.exists('flag_brazil_wave')) br.play({ key: 'flag_brazil_wave', startFrame: 3 }); // not in step with the other
    }

    for (const member of CAST) this.addMember(member, groundY);

    // Jessica in the middle, arm up: cheering.
    const feetToCentre = PLAYER_ART.feetY - PLAYER_ART.frame.h / 2;
    const jess = this.add.sprite(width / 2, groundY - feetToCentre, PLAYER_ART.texture).setDepth(3);
    // She got the job: she dances funk in the middle of the party.
    jess.play(this.anims.exists('dance_funk') ? 'dance_funk' : this.anims.exists('shoot_up') ? 'shoot_up' : 'idle');
    this.hop(jess, 9, 0);

    this.confetti(width);

    const title = this.add.text(width / 2, 34, labels().hired, { ...FONT, fontSize: '22px', color: '#e0b130' })
      .setOrigin(0.5).setDepth(10).setScale(0);
    this.tweens.add({ targets: title, scale: 1, duration: 500, ease: 'Back.out', delay: 400 });
    const sub = this.add.text(width / 2, 60, 'Help Jessica Get a Job  ·  thanks for playing', { ...FONT, fontSize: '8px' })
      .setOrigin(0.5).setDepth(10).setAlpha(0);
    this.tweens.add({ targets: sub, alpha: 1, duration: 600, delay: 1200 });

    // After a moment, any key or click goes back to the title.
    this.time.delayedCall(2500, () => {
      const hint = this.add.text(width / 2, height - 10, 'Enter, Space or click: back to the title', { ...FONT, fontSize: '8px' })
        .setOrigin(0.5).setDepth(10); // on the cobbles, under everyone's feet
      this.tweens.add({ targets: hint, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
      const back = () => {
        GameState.reset();
        this.cameras.main.fadeOut(400);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Title'));
      };
      this.input.keyboard.once('keydown-ENTER', back);
      this.input.keyboard.once('keydown-SPACE', back);
      this.input.once('pointerdown', back);
    });
  }

  addMember({ key, x, y, row, flip = false, needsArt = false }, groundY) {
    if (!this.textures.exists(key)) return;
    if (needsArt && !this.hasRealArt(key)) return;
    const back = row === 'back';
    const s = this.add.sprite(x, 0, key, 0).setFlipX(flip).setScale(back ? 0.85 : 1).setDepth(back ? 1 : 2);
    if (this.anims.exists(`${key}_move`)) s.play({ key: `${key}_move`, startFrame: Phaser.Math.Between(0, 3) });
    if (row === 'air') {
      s.setY(groundY - y);
      this.tweens.add({ targets: s, y: s.y - 7, duration: 1400 + Math.random() * 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      return;
    }
    s.setOrigin(0.5, 1).setY(groundY);
    this.hop(s, back ? 5 : 7, Math.random() * 600);
  }

  /** A loop of little celebratory hops. */
  hop(sprite, height, delay) {
    this.tweens.add({
      targets: sprite, y: sprite.y - height, duration: 220, ease: 'Quad.out', yoyo: true,
      repeat: -1, repeatDelay: 250 + Math.random() * 500, delay,
    });
  }

  // Stage 2's minions are coloured stand-in blocks until their art arrives.
  hasRealArt(key) {
    return this.textures.get(key).source[0]?.image instanceof HTMLImageElement;
  }

  /** Confetti in both flags' colours and gold, falling and spinning. */
  confetti(width) {
    if (!this.textures.exists('confetti')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff).fillRect(0, 0, 4, 2);
      g.generateTexture('confetti', 4, 2);
      g.destroy();
    }
    this.add.particles(0, 0, 'confetti', {
      x: { min: 0, max: width }, y: -6,
      speedY: { min: 40, max: 90 }, speedX: { min: -30, max: 30 },
      gravityY: 15, lifespan: 6000, frequency: 45, quantity: 2,
      rotate: { start: 0, end: 540 },
      tint: [0x169b62, 0xffffff, 0xff883e, 0xe0b130, 0x009c3b, 0xffdf00, 0x002776],
    }).setDepth(9);
  }
}
