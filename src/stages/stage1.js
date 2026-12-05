// Stage 1 — College (§6, §8): the Phaser side of the definition.
import { STREET_PANEL } from '../art/placeholderArt.js';
import { ThesisPanel } from '../entities/boss/ThesisPanel.js';
import { createBackground } from '../level/background.js';
import { STAGE1_SPAWNS } from '../level/spawns.js';
import { stageById } from './registry.js';
import { STAGE1_SKY_COLOR, STREET_BASE_Y } from '../config/stageArt.js';

export const STAGE1 = Object.freeze({
  ...stageById(1),
  spawns: STAGE1_SPAWNS,
  sky: STAGE1_SKY_COLOR,     // overcast Dublin
  weather: 'rain',
  ambience: ['street', 'rain'], // under the music (audio/music.js)
  tileset: 'stage1_tiles',
  bulletTexture: 'idea_bolt', // her shot: a bolt of an idea (was a plain yellow rectangle)
  createBackground: (scene, { width, baseY, arena, mapHeight }) => createBackground(scene, {
    width, baseY, panelBaseY: STREET_BASE_Y, texture: 'bg_street', arena, arenaTexture: 'bg_hall', arenaCeiling: 'hall_ceiling', sky: true, mapHeight,
    liftY: 0, // held to the screen vertically: the houses stay at eye level when she climbs (0.5 sank them below the tiles)
  }),
  createBoss: (scene, { arenaX, floorY, player }) => new ThesisPanel(scene, { arenaX, floorY, player }),
});
