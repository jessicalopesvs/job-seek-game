import Phaser from 'phaser';
import { GameState } from '../state/GameState.js';
import { labels } from '../ui/labels.js';
import { dim, heading, Menu } from '../ui/Menu.js';
import { openOverlay, quitToTitle } from './flow.js';

// Esc or P during a run, or automatically when the tab loses focus.
// The stage is paused, not stopped: the boss's cancellable sequences just wait.
export default class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create() {
    const { width } = this.scale;
    dim(this, 0.6);
    heading(this, 70, labels().paused);

    const stage = GameState.sceneKey;
    const resume = () => {
      this.scene.resume(stage);
      this.scene.stop();
    };
    new Menu(this, {
      x: width / 2 - 60,
      y: 104,
      onBack: resume,
      items: [
        { label: () => labels().resume, onSelect: resume },
        {
          label: () => labels().retry,
          onSelect: () => {
            GameState.resetForRetry();
            this.scene.stop();
            this.scene.get(stage).scene.restart();
          },
        },
        { label: 'Settings', onSelect: () => openOverlay(this, 'Settings') },
        { label: () => labels().quit, onSelect: () => quitToTitle(this) },
      ],
    });
    this.input.keyboard.on('keydown-P', resume);
  }
}
