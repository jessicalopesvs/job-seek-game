import Phaser from 'phaser';
import { PLAYER_ANIMS, PLAYER_ART, USE_JESSICA_ART } from '../config/playerArt.js';
import { levelFile, STAGES } from '../stages/registry.js';
import { FLAG_FRAMES } from '../art/placeholderArt.js';
import { ANIMATED, DERIVED, STAGE_ART } from '../config/stageArt.js';
import { copyTexture, mirrorPair } from '../level/background.js';
import { loadSfx } from '../audio/sfx.js';

const ART_PREFIX = 'art:';

export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload() {
    loadSfx(this); // short effects (the music streams: audio/music.js)
    const { width, height } = this.scale;
    const barW = 200;
    const x = (width - barW) / 2;
    const y = height / 2;
    this.add.rectangle(x, y, barW, 6).setOrigin(0, 0.5).setStrokeStyle(1, 0xffffff);
    const fill = this.add.rectangle(x, y, 0, 6, 0xffffff).setOrigin(0, 0.5);
    this.load.on('progress', (p) => { fill.width = barW * p; });

    for (const stage of STAGES) this.load.text(stage.level, levelFile(stage));
    if (USE_JESSICA_ART) {
      // Each animation is a horizontal strip of uniform frames (§10): no atlas, no JSON.
      const { w, h } = PLAYER_ART.frame;
      for (const { strip } of PLAYER_ANIMS) {
        this.load.spritesheet(`jessart_${strip}`, `${PLAYER_ART.dir}/${strip}.png`, { frameWidth: w, frameHeight: h });
      }
    }
    const title = USE_JESSICA_ART ? PLAYER_ART.titleIdle : null;
    if (title) {
      const { w, h } = PLAYER_ART.frame;
      this.load.spritesheet(`jessart_${title.strip}`, `${PLAYER_ART.dir}/${title.strip}.png`, { frameWidth: w, frameHeight: h });
    }
    // Real stage art (M6): loaded under a prefix, swapped in for the stand-ins in create().
    for (const { enabled, dir, keys } of Object.values(STAGE_ART)) {
      if (!enabled) continue;
      for (const key of keys) {
        const url = `${dir}/${key}.png`;
        const anim = ANIMATED[key];
        if (anim) this.load.spritesheet(`${ART_PREFIX}${key}`, url, { frameWidth: anim.w ?? anim.frame, frameHeight: anim.h ?? anim.frame });
        else this.load.image(`${ART_PREFIX}${key}`, url);
      }
    }
  }

  /** Replaces each stand-in texture with its loaded art, keeping the key. */
  swapInArt() {
    const tex = this.textures;
    for (const key of tex.getTextureKeys()) {
      if (!key.startsWith(ART_PREFIX)) continue;
      const target = key.slice(ART_PREFIX.length);
      if (tex.exists(target)) tex.remove(target);
      tex.renameTexture(key, target);
      const anim = ANIMATED[target];
      if (anim && !this.anims.exists(`${target}_move`)) {
        this.anims.create({
          key: `${target}_move`, frames: this.anims.generateFrameNumbers(target), frameRate: anim.frameRate, repeat: -1,
          yoyo: !!anim.yoyo,
        });
      }
      const derived = DERIVED[target];
      if (derived) {
        if (tex.exists(derived.key)) tex.remove(derived.key);
        if (derived.mode === 'repeat') copyTexture(this, target, derived.key);
        else mirrorPair(this, target, derived.key);
      }
    }
  }

  create() {
    this.swapInArt();
    this.anims.create({ // the Irish flag at the finish of every stage
      key: 'flag_wave', frames: this.anims.generateFrameNumbers('flag', { start: 0, end: FLAG_FRAMES - 1 }),
      frameRate: 9, repeat: -1,
    });
    this.anims.create({ // Brazil's flag, at the celebration
      key: 'flag_brazil_wave', frames: this.anims.generateFrameNumbers('flag_brazil', { start: 0, end: FLAG_FRAMES - 1 }),
      frameRate: 9, repeat: -1,
    });
    const title = USE_JESSICA_ART ? PLAYER_ART.titleIdle : null;
    if (title && this.textures.exists(`jessart_${title.strip}`)) {
      this.anims.create({
        key: 'title_idle', frames: this.anims.generateFrameNumbers(`jessart_${title.strip}`),
        frameRate: title.frameRate, repeat: -1, repeatDelay: title.repeatDelay,
      });
    }
    for (const { key, strip, frameRate, repeat, standIn, frames: pick } of PLAYER_ANIMS) {
      const frames = USE_JESSICA_ART
        ? this.anims.generateFrameNumbers(`jessart_${strip}`, pick ? { frames: pick } : undefined)
        : [{ key: standIn }];
      this.anims.create({ key, frames, frameRate, repeat });
    }
    this.scene.start('Title');
  }
}
