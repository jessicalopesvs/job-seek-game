// Stage 3 — The interview (§12, docs/stage3-design.md): the Phaser side of the
// definition. Motivation and Caffeine, like Stages 1 and 2. Real art: src/config/stageArt.js (stage3).
import { EDITOR_BASE_Y, STAGE_ART } from '../config/stageArt.js';
import { InterviewFlight } from '../entities/boss/InterviewFlight.js';
import { createBackground } from '../level/background.js';
import { createIdeScreens } from '../level/ideScreens.js';
import { createFlightScenery } from '../level/flightScenery.js';
import { STAGE3_SPAWNS } from '../level/spawns.js';
import { stageById } from './registry.js';

export const STAGE3 = Object.freeze({
  ...stageById(3),
  spawns: STAGE3_SPAWNS,
  sky: '#0e101a',              // the panel's top colour: no band if the view ever reaches past it
  tileset: 'stage3_tiles',
  groundFill: 4,               // ground below the top row: a plain block of code
  platformTexture: 'platform3', // a comment line
  moverTexture: 'mover3',       // a selected line, moving
  pitSign: 'test_fail',         // every hole is a failing test: a red "X FAIL" at its edge
  waterSpeed: [7, 3],           // the holes hold a data lake: still water, it barely moves
  // The wide hole is the Data Lake itself: its sign, and files bobbing in it.
  lake: { sign: 'data_lake', minWidth: 4, floaters: ['lake_csv', 'lake_json', 'lake_sql'] },
  bulletTexture: 'code_shot', // she answers in code: "</>"
  bulletRotate: false,
  createBackground: (scene, { width, baseY, arena, mapHeight }) => {
    const bg = createBackground(scene, {
      width, baseY, panelBaseY: EDITOR_BASE_Y, texture: 'bg_editor', arena, arenaTexture: 'bg_flight', mapHeight, liftY: 0, // at eye level
      // The panel ends 40 px under the running line; when the camera climbs, its
      // last colour carries on down, or a black band showed under it.
      below: { from: 236, color: 0x161924 },
    });
    // The windows type code and run a dashboard (real art only: the stand-in panel has no empty windows).
    if (STAGE_ART.stage3.enabled) createIdeScreens(scene, bg.street.y);
    // The arena is the sky: it scrolls while she flies (in place of the still picture).
    if (bg.hall) {
      const { x } = bg.hall;
      bg.hall.destroy();
      bg.hall = createFlightScenery(scene, {
        x, floorY: arena.floorY, width: width - x, mapHeight, isFlying: () => scene.player?.flying,
      }).sky;
    }
    return bg;
  },
  createBoss: (scene, { arenaX, floorY, player }) => new InterviewFlight(scene, { arenaX, floorY, player }),
  // No flag: once the panel makes the offer, a scene of its own to land the
  // plane on a runway marked ACCEPT OFFER ("Jessica Landed a Job"): LandingScene.
  landing: 'Landing',
  // Before the arena: the plane to pick up (her CV, folded). Taking it flies her in.
  vehicle: { col: 116, texture: 'cv_plane' },
});
