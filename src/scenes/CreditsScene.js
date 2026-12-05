import Phaser from 'phaser';
import { CREDITS } from '../ui/credits.js';
import { dim, Menu, MENU_FONT } from '../ui/Menu.js';
import { closeOverlay } from './flow.js';

export default class CreditsScene extends Phaser.Scene {
  constructor() {
    super('Credits');
  }

  init(data) {
    this.overlayData = data;
  }

  create() {
    const { width, height } = this.scale;
    dim(this);
    this.add.text(width / 2, 40, CREDITS.join('\n'), {
      ...MENU_FONT, align: 'center', lineSpacing: 4,
    }).setOrigin(0.5, 0);
    const back = () => closeOverlay(this);
    new Menu(this, { x: width / 2 - 20, y: height - 30, onBack: back, items: [{ label: 'Back', onSelect: back }] });
  }
}
