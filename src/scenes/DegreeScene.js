import Phaser from 'phaser';
import { DIFFICULTY_ORDER } from '../config/difficulty.js';
import { Progress } from '../state/Progress.js';
import { Settings } from '../state/Settings.js';
import { labels } from '../ui/labels.js';
import { dim, heading, Menu, MENU_FONT } from '../ui/Menu.js';
import { closeOverlay, startStage } from './flow.js';

// What each degree means, under its name (they change the bosses, not the run).
const ABOUT = Object.freeze({
  simple: 'Gentler bosses: fewer, slower attacks, longer warnings.',
  regular: 'The intended challenge. Recommended for a first run.',
  expert: 'Tougher bosses: more to win, faster, combos sooner.',
});

/**
 * The first start: choose the degree (the difficulty) before Stage 1. Asked
 * once; after that the title's Degree item changes it. Opened over the title.
 */
export default class DegreeScene extends Phaser.Scene {
  constructor() {
    super('Degree');
  }

  init(data) {
    this.overlayData = data;
  }

  create() {
    const { width, height } = this.scale;
    dim(this, 0.85);
    heading(this, 34, labels().chooseDegree, '16px');
    this.about = this.add.text(width / 2, height - 54, '', { ...MENU_FONT, color: '#c9c2b4', align: 'center' })
      .setOrigin(0.5);

    const pick = (key) => () => {
      Settings.set('difficulty', key);
      Progress.markStarted();
      this.scene.stop('Title');
      startStage(this, 1); // always from the first stage
    };
    const back = () => closeOverlay(this);
    const menu = new Menu(this, {
      x: width / 2 - 50,
      y: 80,
      spacing: 20,
      onBack: back,
      items: [
        ...DIFFICULTY_ORDER.map((key) => ({ label: labels()[key], onSelect: pick(key), key })),
        { label: 'Back', onSelect: back },
      ],
    });
    // Start on the recommended one; say what the highlighted degree means.
    menu.select(DIFFICULTY_ORDER.indexOf('regular'));
    const describe = () => {
      const item = menu.items[menu.index];
      this.about.setText(item.key ? ABOUT[item.key] : '');
    };
    describe();
    const select = menu.select.bind(menu);
    menu.select = (i) => { select(i); describe(); };
  }
}
