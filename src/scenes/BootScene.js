import Phaser from 'phaser';
import {
  drawBrazilFlag, drawEditorPanel, drawInterviewer, drawIrishFlag, drawOfficePanel, drawStage3Props, drawStage3Tileset, drawTextTextures,
  drawCitation, drawExaminer, drawGlyphs, drawHallDoor, drawLaptopPanel, drawStage2Props, drawStage2Tileset, drawHallCeiling, drawHallPanel, drawHallProps, drawSpeech, drawStreetPanel,
  drawTileset,
} from '../art/placeholderArt.js';
import { PLACEHOLDERS } from '../config/placeholders.js';
import { mirrorPair } from '../level/background.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    for (const [key, { w, h, color, rect, custom }] of Object.entries(PLACEHOLDERS)) {
      if (custom) continue; // drawn by its stage's art function below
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
    drawStage2Tileset(g, 'stage2_tiles');
    drawLaptopPanel(g, 'bg_laptop_panel');
    drawStage2Props(g);
    drawHallDoor(g, 'hall_door');
    drawHallProps(g);
    drawHallCeiling(g, 'hall_ceiling');
    drawSpeech(g, 'speech');
    drawCitation(g, 'citation');
    drawGlyphs(g);
    for (const v of ['supervisor', 'external', 'internal']) drawExaminer(g, `examiner_${v}`, v);
    drawStage3Tileset(g, 'stage3_tiles');
    drawEditorPanel(g, 'bg_editor_panel');
    drawOfficePanel(g, 'bg_office');
    drawStage3Props(g);
    for (const v of ['recruiter', 'techLead', 'manager']) drawInterviewer(g, `interviewer_${v}`, v);
    g.destroy();
    drawTextTextures(this);
    drawIrishFlag(this); // the finish flag in every stage
    drawBrazilFlag(this); // beside it at the celebration

    mirrorPair(this, 'bg_street_panel', 'bg_street');
    mirrorPair(this, 'bg_laptop_panel', 'bg_laptop');
    mirrorPair(this, 'bg_editor_panel', 'bg_editor');
    mirrorPair(this, 'bg_flight', 'bg_flight_wide');
    this.scene.start('Preload');
  }
}
