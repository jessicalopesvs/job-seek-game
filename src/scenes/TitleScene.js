import Phaser from 'phaser';
import { Ambience, Music } from '../audio/music.js';
import { PLAYER_ART } from '../config/playerArt.js';
import { STAGE1_SKY_COLOR, STREET_BASE_Y } from '../config/stageArt.js';
import { createSky } from '../level/background.js';
import { createAmbient } from '../level/ambient.js';
import { createRain } from '../level/weather.js';
import { Progress } from '../state/Progress.js';
import { stageById, STAGES } from '../stages/registry.js';
import { difficultyItem } from '../ui/difficultyItem.js';
import { labels } from '../ui/labels.js';
import { heading, Menu, MENU_FONT } from '../ui/Menu.js';
import { openOverlay, startStage } from './flow.js';

// The first screen of the link. Its first click or key press is also the
// gesture browsers require before they play sound (M9).
export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(STAGE1_SKY_COLOR);
    Music.play('menu'); // keeps playing through Settings, Controls and Credits
    Ambience.stop();
    const groundY = height - 32;

    // The street from Stage 1, drifting by; pavement line at the ground.
    this.sky = createSky(this, { width, bottomY: groundY - STREET_BASE_Y + 90 });
    const streetH = this.textures.get('bg_street').getSourceImage().height;
    this.street = this.add.tileSprite(0, groundY - STREET_BASE_Y, width, streetH, 'bg_street').setOrigin(0)
      .setDepth(-0.6); // behind the bus (-0.5); the ground and menu are at 0
    // The cobblestone tile (first cell of Stage 1's tileset) as the ground.
    const tiles = this.textures.get('stage1_tiles');
    if (!tiles.has('cobble')) tiles.add('cobble', 0, 0, 0, 32, 32);
    this.add.tileSprite(0, groundY, width, 32, 'stage1_tiles', 'cobble').setOrigin(0);
    const feetToCentre = PLAYER_ART.feetY - PLAYER_ART.frame.h / 2;
    // Jessica sips her coffee on the title (falls back to the plain idle).
    const idle = this.anims.exists('title_idle') ? 'title_idle' : 'idle';
    this.add.sprite(width - 90, groundY - feetToCentre, PLAYER_ART.texture).play(idle);
    // A bus and gulls pass now and then (they sit under the rain and the menu).
    createAmbient(this, {
      street: null, busBottomY: groundY, busScroll: [0, 0], skyScroll: [0, 0], busDepth: -0.5,
      gullBand: [groundY - STREET_BASE_Y - 40, groundY - STREET_BASE_Y + 30],
    });
    createRain(this).setDepth(0); // under the menu (made after it, same depth)

    heading(this, 26, 'HELP JESSICA', '20px');
    heading(this, 48, 'GET A JOB', '20px');

    // Start Application is always first and selected (never Continue). The
    // first time, it asks for the degree (the Degree screen), then Stage 1.
    // Once a stage is cleared, "Choose stage" picks any unlocked one (◀ ▶).
    const unlocked = Math.min(Progress.unlocked, STAGES.length);
    const items = [{
      label: () => labels().start,
      onSelect: () => (Progress.started ? startStage(this, 1) : openOverlay(this, 'Degree')),
    }];
    if (unlocked > 1) {
      let pick = unlocked;
      const step = (dir) => () => { pick = Math.min(unlocked, Math.max(1, pick + dir)); };
      items.push({
        label: () => {
          const s = stageById(pick);
          return `${labels().chooseStage}: ${pick > 1 ? '◀' : ' '} ${s.id}. ${s.name} ${pick < unlocked ? '▶' : ' '}`;
        },
        onLeft: step(-1),
        onRight: step(1),
        onSelect: () => startStage(this, pick),
      });
    }
    if (Progress.started) items.push(difficultyItem(11)); // the first time, the Degree screen asks
    items.push(
      { label: 'Settings', onSelect: () => openOverlay(this, 'Settings') },
      { label: 'Controls', onSelect: () => openOverlay(this, 'Controls') },
      { label: 'Credits', onSelect: () => openOverlay(this, 'Credits') },
    );
    this.add.rectangle(28, 82, 290, 12 + items.length * 16, 0x000000, 0.55).setOrigin(0);
    new Menu(this, { x: 38, y: 96, items });

    const grade = Progress.bestGrade[1];
    const footer = grade
      ? `XP ${Progress.xp}  ·  Best: ${grade.name}  ·  Esc or P pauses during a run`
      : 'Esc or P pauses during a run';
    // On a dark band, a size up and outlined: over the cobbles it couldn't be read.
    const foot = this.add.text(width / 2, height - 9, footer, {
      ...MENU_FONT, fontSize: '9px', color: '#ffffff', stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(1);
    this.add.rectangle(width / 2, height - 9, foot.width + 16, 14, 0x0d1424, 0.85).setDepth(0.9);
  }

  update(_time, delta) {
    this.street.tilePositionX += delta * 0.012;
    if (this.sky) this.sky.tilePositionX += delta * 0.004; // clouds drift slower
  }
}
