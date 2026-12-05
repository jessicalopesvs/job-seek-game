// Stage 2 — Sending applications (§12, docs/stage2-design.md): the Phaser side
// of the definition. Real art: src/config/stageArt.js (stage2).
import { SKILLS } from '../art/placeholderArt.js';
import { LAPTOP_BASE_Y, STAGE_ART } from '../config/stageArt.js';
import { RejectionSwarm } from '../entities/boss/RejectionSwarm.js';
import { createBackground } from '../level/background.js';
import { STAGE2_SPAWNS } from '../level/spawns.js';
import { stageById } from './registry.js';

export const STAGE2 = Object.freeze({
  ...stageById(2),
  spawns: STAGE2_SPAWNS,
  sky: '#0d1424',            // the screen's dark edge
  tileset: 'stage2_tiles',
  groundFill: 4,              // ground below the top row: the circuit board tile
  waterSpeed: [24, 14],       // the data stream in the holes runs faster than a river
  platformTexture: 'platform2', // a window's title bar
  moverTexture: 'mover2',       // an upload progress bar
  // Her shot: her skills in the run (SQL, PYTHON, ...: she argues with what
  // she knows), "APPLY" buttons at the inbox. The finish is the invitation's
  // ACCEPT button, not the flag.
  bulletTexture: `skill_${SKILLS[0]}`,
  bulletTextures: SKILLS.map((s) => `skill_${s}`),
  bossBulletTexture: 'apply_btn',
  finish: { texture: 'accept_btn' },
  bulletRotate: false,        // buttons stay upright when aimed diagonally
  createBackground: (scene, { width, baseY, mapHeight }) => createBackground(scene, {
    width, baseY, panelBaseY: LAPTOP_BASE_Y, texture: 'bg_laptop', mapHeight, liftY: 0, // at eye level, whatever her height
    // The drawn wallpaper's deep blue, carried down to the screen's bottom.
    below: STAGE_ART.stage2.enabled ? { from: 220, color: 0x094065 } : null,
  }),
  createBoss: (scene, { arenaX, floorY, player }) => new RejectionSwarm(scene, { arenaX, floorY, player }),
});
