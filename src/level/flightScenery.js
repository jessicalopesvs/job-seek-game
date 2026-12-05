// Stage 3's arena is the sky (the Interview Flight). While Jessica flies, the
// world goes by: the sky over the city scrolls (the image and its mirror, so
// it never shows a seam) and under her the airfield runs past, the same
// runway as the landing scene (LandingScene), so one leads into the other.
import { DEPTH } from '../config/depth.js';

const SKY_SPEED = 20;     // px/s: the far city drifts
const GROUND_SPEED = 110; // px/s: the runway right below rushes past
const APRON = 0x2f333c;   // the tarmac below the runway (LandingScene's)

/**
 * Builds the arena's scenery from `x` (world) over `width`, the sky's bottom
 * at `floorY`, the runway from `floorY` down to `mapHeight`. It moves while
 * `isFlying()` says so.
 */
export function createFlightScenery(scene, { x, floorY, width, mapHeight, isFlying }) {
  const skyTex = scene.textures.exists('bg_flight_wide') ? 'bg_flight_wide' : 'bg_flight';
  const skyH = scene.textures.get(skyTex).getSourceImage().height;
  const sky = scene.add.tileSprite(x, floorY, width, skyH, skyTex).setOrigin(0, 1).setDepth(DEPTH.BG_HALL);
  // Over the arena's floor tiles: the runway, then the apron to the bottom of the map.
  scene.add.rectangle(x, floorY, width, mapHeight - floorY + 64, APRON).setOrigin(0).setDepth(DEPTH.GROUND + 1);
  const runway = scene.add.tileSprite(x, floorY, width, 32, 'runway_tile').setOrigin(0).setDepth(DEPTH.GROUND + 1);

  const update = (_time, delta) => {
    if (!isFlying()) return;
    const dt = delta / 1000;
    sky.tilePositionX += SKY_SPEED * dt;
    runway.tilePositionX += GROUND_SPEED * dt;
  };
  scene.events.on('update', update);
  scene.events.once('shutdown', () => scene.events.off('update', update));
  return { sky, runway };
}
