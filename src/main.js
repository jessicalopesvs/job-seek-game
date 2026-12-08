import Phaser from 'phaser';
import { DEBUG } from './config/debug.js';
import { TUNING } from './config/tuning.js';
import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import StageScene from './scenes/StageScene.js';
import { STAGE1 } from './stages/stage1.js';
import { STAGE2 } from './stages/stage2.js';
import { STAGE3 } from './stages/stage3.js';
import UIScene from './scenes/UIScene.js';
import LandingScene from './scenes/LandingScene.js';
import TitleScene from './scenes/TitleScene.js';
import PauseScene from './scenes/PauseScene.js';
import SettingsScene from './scenes/SettingsScene.js';
import ControlsScene from './scenes/ControlsScene.js';
import CreditsScene from './scenes/CreditsScene.js';
import DegreeScene from './scenes/DegreeScene.js';
import EndingScene from './scenes/EndingScene.js';
import { startStage } from './scenes/flow.js';
import { Ambience, Music } from './audio/music.js';
import { initPortfolioBridge } from './systems/portfolioBridge.js';

const game = new Phaser.Game({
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
    // tileBias 8 (Phaser's default is 16): how far below a tile's top she can
    // be and still get lifted onto it. At 16 a dash carried her over holes.
    arcade: { gravity: { y: TUNING.GRAVITY }, debug: DEBUG, tileBias: 8 },
  },
  // Order is draw order: overlays come after the HUD so they sit on top.
  scene: [BootScene, PreloadScene, TitleScene, new StageScene(STAGE1), new StageScene(STAGE2), new StageScene(STAGE3),
    LandingScene, // Stage 3's landing; before the HUD so APPROVED draws over it
    UIScene,
    PauseScene, SettingsScene, ControlsScene, CreditsScene, DegreeScene, EndingScene],
});

// Inside the portfolio: report milestones to the page (it handles consent).
initPortfolioBridge();

// ?debug: jump straight to a stage from the browser console, e.g. __startStage(3).
if (DEBUG) {
  window.__game = game;
  window.__audio = { Music, Ambience }; // what's playing, for checks
  window.__startStage = (id) => {
    const from = game.scene.getScenes(true)[0] ?? game.scene.getScene('Title');
    startStage(from, id);
  };
}

export default game;
