import Phaser from 'phaser';
import { DEBUG } from './config/debug.js';
import { TUNING } from './config/tuning.js';
import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import Stage1Scene from './scenes/Stage1Scene.js';
import UIScene from './scenes/UIScene.js';

export default new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 480,
  height: 270,
  pixelArt: true,          // nearest-neighbour; no blur on pixel art
  roundPixels: true,       // no sub-pixel sprite jitter
  backgroundColor: '#000000',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: TUNING.GRAVITY }, debug: DEBUG },
  },
  scene: [BootScene, PreloadScene, Stage1Scene, UIScene],
});
