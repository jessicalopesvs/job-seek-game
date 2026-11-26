import Phaser from 'phaser';
import { PLAYER_ANIMS, PLAYER_ART, USE_JESSICA_ART } from '../config/playerArt.js';

export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload() {
    const { width, height } = this.scale;
    const barW = 200;
    const x = (width - barW) / 2;
    const y = height / 2;
    this.add.rectangle(x, y, barW, 6).setOrigin(0, 0.5).setStrokeStyle(1, 0xffffff);
    const fill = this.add.rectangle(x, y, 0, 6, 0xffffff).setOrigin(0, 0.5);
    this.load.on('progress', (p) => { fill.width = barW * p; });

    this.load.text('stage1', 'levels/stage1.txt');
    if (USE_JESSICA_ART) {
      // Each animation is a horizontal strip of uniform frames (§10): no atlas, no JSON.
      const { w, h } = PLAYER_ART.frame;
      for (const { strip } of PLAYER_ANIMS) {
        this.load.spritesheet(`jessart_${strip}`, `sprites/jessica/${strip}.png`, { frameWidth: w, frameHeight: h });
      }
    }
    // Spritesheets land here as art arrives (M6).
  }

  create() {
    for (const { key, strip, frameRate, repeat, standIn } of PLAYER_ANIMS) {
      const frames = USE_JESSICA_ART
        ? this.anims.generateFrameNumbers(`jessart_${strip}`)
        : [{ key: standIn }];
      this.anims.create({ key, frames, frameRate, repeat });
    }
    this.scene.start('Stage1');
    this.scene.launch('UI');
  }
}
