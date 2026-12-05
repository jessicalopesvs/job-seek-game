// Weather over a scene (Stage 1 and the title: Dublin rain). Fixed to the
// camera, drawn over the world but under the HUD (which is its own scene).
import { DEPTH } from '../config/depth.js';

const DROP = 'raindrop';

function ensureDrop(scene) {
  if (scene.textures.exists(DROP)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xd6e2f2, 1).fillRect(2, 0, 1, 3).fillRect(1, 3, 1, 3).fillRect(0, 6, 1, 2); // a slanted streak
  g.generateTexture(DROP, 3, 8);
  g.destroy();
}

/** Light, steady rain, slanting left, across the whole view. */
export function createRain(scene) {
  ensureDrop(scene);
  const { width, height } = scene.scale;
  return scene.add.particles(0, 0, DROP, {
    x: { min: -20, max: width + 60 },
    y: { min: -16, max: -4 },
    speedY: { min: 380, max: 470 },
    speedX: { min: -110, max: -80 },
    lifespan: (height + 40) / 380 * 1000,
    quantity: 2,
    frequency: 14,
    alpha: { min: 0.35, max: 0.7 },
    scale: { min: 0.8, max: 1.3 },
  }).setScrollFactor(0).setDepth(DEPTH.WEATHER);
}
