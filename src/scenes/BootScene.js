import Phaser from 'phaser';
import {
  drawExaminer, drawHallDoor, drawHallPanel, drawHallProps, drawStreetPanel, drawTileset,
} from '../art/placeholderArt.js';
import { PLACEHOLDERS } from '../config/placeholders.js';
import { mirrorPair } from '../level/background.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    for (const [key, { w, h, color, rect }] of Object.entries(PLACEHOLDERS)) {
      const r = rect ?? { x: 0, y: 0, w, h };
      const outline = Phaser.Display.Color.IntegerToColor(color).darken(40).color;
      g.clear();
      g.fillStyle(outline).fillRect(r.x, r.y, r.w, r.h);
      g.fillStyle(color).fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      g.generateTexture(key, w, h);
    }
    drawTileset(g, 'stage1_tiles');
    drawStreetPanel(g, 'bg_street_panel');
    drawHallPanel(g, 'bg_hall');
    drawHallDoor(g, 'hall_door');
    drawHallProps(g);
    for (const v of ['supervisor', 'external', 'internal']) drawExaminer(g, `examiner_${v}`, v);
    g.destroy();

    mirrorPair(this, 'bg_street_panel', 'bg_street');
    this.scene.start('Preload');
  }
}
