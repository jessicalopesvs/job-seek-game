import { TUNING as T } from '../config/tuning.js';
import { DEPTH } from '../config/depth.js';

/**
 * Builds a texture of a panel followed by its mirror image. Tiled, the panel's
 * right edge always meets itself, so there is no seam (§6).
 */
export function mirrorPair(scene, srcKey, dstKey) {
  const src = scene.textures.get(srcKey).getSourceImage();
  const { width: w, height: h } = src;
  const dt = scene.textures.addDynamicTexture(dstKey, w * 2, h);
  dt.stamp(srcKey, undefined, w / 2, h / 2);
  dt.stamp(srcKey, undefined, w + w / 2, h / 2, { scaleX: -1 });
  return dt;
}

/**
 * One street background for the whole run, with parallax (§6), and the
 * examination hall at the arena. `baseY` is the world y of the street's
 * pavement line (the base running line).
 */
export function createBackground(scene, { width, baseY, panelBaseY, arena }) {
  const tex = scene.textures.get('bg_street').getSourceImage();
  const street = scene.add.tileSprite(0, baseY - panelBaseY, width, tex.height, 'bg_street')
    .setOrigin(0, 0)
    .setScrollFactor(T.PARALLAX, 1)
    .setDepth(DEPTH.BG_STREET);

  const hall = arena
    ? scene.add.image(arena.x, arena.floorY, 'bg_hall').setOrigin(0, 1).setDepth(DEPTH.BG_HALL)
    : null;
  return { street, hall };
}
