import { TUNING as T } from '../config/tuning.js';
import { DEPTH } from '../config/depth.js';
import { createAmbient } from './ambient.js';

/**
 * Builds a texture of a panel followed by its mirror image. Tiled, the panel's
 * right edge always meets itself, so there is no seam (§6).
 */
export function mirrorPair(scene, srcKey, dstKey) {
  const src = scene.textures.get(srcKey).getSourceImage();
  const { width: w, height: h } = src;
  // A canvas texture, not a DynamicTexture: TileSprite can't tile a
  // DynamicTexture under the Canvas renderer (it showed Phaser's missing grid).
  const tex = scene.textures.createCanvas(dstKey, w * 2, h);
  const ctx = tex.getContext();
  ctx.drawImage(src, 0, 0);
  ctx.save();
  ctx.translate(w * 2, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src, 0, 0);
  ctx.restore();
  tex.refresh();
  return tex;
}

/** A plain copy of a texture under a new key (a panel that repeats as it is). */
export function copyTexture(scene, srcKey, dstKey) {
  const src = scene.textures.get(srcKey).getSourceImage();
  const tex = scene.textures.createCanvas(dstKey, src.width, src.height);
  tex.getContext().drawImage(src, 0, 0);
  tex.refresh();
  return tex;
}

/** The far sky layer (Stage 1's clouds), if its texture exists. Bottom at `bottomY`. */
export function createSky(scene, { width, bottomY, texture = 'bg_sky_wide', scroll = 0.25, scrollY = 1 }) {
  if (!scene.textures.exists(texture)) return null;
  const src = scene.textures.get(texture).getSourceImage();
  const h = src.height;
  // Below the sky's bottom edge, its own bottom colour continues down, so
  // where nothing covers it (past the hall) there's no band to the ground.
  const c = src.getContext ? src.getContext('2d').getImageData(Math.floor(src.width / 2), h - 2, 1, 1).data : null;
  if (c) {
    scene.add.rectangle(0, bottomY - 1, width, 400, (c[0] << 16) | (c[1] << 8) | c[2])
      .setOrigin(0, 0).setScrollFactor(scroll, scrollY).setDepth(DEPTH.SKY);
  }
  return scene.add.tileSprite(0, bottomY - h, width, h, texture)
    .setOrigin(0, 0).setScrollFactor(scroll, scrollY).setDepth(DEPTH.SKY);
}

/**
 * One background for the whole run, with parallax (§6), and optionally an
 * arena image (the examination hall). `baseY` is the world y of the running
 * line; `panelBaseY` is where that line sits inside the panel.
 */
export function createBackground(scene, {
  width, baseY, panelBaseY, texture = 'bg_street', arena = null, arenaTexture = 'bg_hall', sky = false,
  mapHeight = null, liftY = 1, arenaCeiling = null, below = null,
}) {
  // Vertical parallax (liftY < 1): when the camera climbs, the background
  // rises with it instead of being buried by the steps. liftY 0 (every stage
  // now) holds it to the screen: its running line stays at eye level. Placed so it lines up exactly while the camera sits at its lowest
  // (the start of the run, scrollY = mapHeight - view height).
  const camY0 = mapHeight ? Math.max(0, mapHeight - scene.scale.height) : 0;
  const lift = (y) => y - camY0 * (1 - liftY);
  // The sky's bottom (the distant city) sits behind the houses' upper floors.
  const skyBottom = lift(baseY - panelBaseY + 90);
  if (sky) createSky(scene, { width, bottomY: skyBottom, scrollY: liftY });
  const tex = scene.textures.get(texture).getSourceImage();
  const street = scene.add.tileSprite(0, lift(baseY - panelBaseY), width, tex.height, texture)
    .setOrigin(0, 0)
    .setScrollFactor(T.PARALLAX, liftY)
    .setDepth(DEPTH.BG_STREET);
  // The panel's picture can end before the screen does (Stage 2's wallpaper
  // stops 20 px above its bottom edge, and the screen goes on further still):
  // `below` ({ from, color }) carries the picture's last colour from panel
  // row `from` down past the bottom of the screen, so the holes show the
  // wallpaper, not a black band across the lower half.
  if (below) {
    const top = street.y + below.from;
    scene.add.rectangle(0, top, width, scene.scale.height + 64, below.color)
      .setOrigin(0, 0).setScrollFactor(T.PARALLAX, liftY).setDepth(DEPTH.BG_STREET);
  }

  const hall = arena
    ? scene.add.image(arena.x, arena.floorY, arenaTexture).setOrigin(0, 1).setDepth(DEPTH.BG_HALL)
    : null;
  // A ceiling over it (Stage 1's hall had none: the sky showed above its walls).
  if (hall && arenaCeiling && scene.textures.exists(arenaCeiling)) {
    scene.add.image(arena.x, arena.floorY - hall.height, arenaCeiling).setOrigin(0, 1).setDepth(DEPTH.BG_HALL);
  }
  // Past the hall (the stretch to the flag) there's only sky: the street is
  // trimmed at the hall's right edge. It scrolls at PARALLAX, so its screen
  // right edge (width - camX * PARALLAX) must meet the hall's (endX - camX).
  if (sky && hall) {
    const endX = hall.x + hall.width;
    let last = -1;
    const trim = () => {
      const w = Math.round(Math.max(0, Math.min(width, endX - scene.cameras.main.scrollX * (1 - T.PARALLAX))));
      if (w === last) return;
      last = w;
      street.setVisible(w > 0);
      if (w > 0) street.setSize(w, street.height);
    };
    scene.events.on('update', trim);
    scene.events.once('shutdown', () => scene.events.off('update', trim));
  }
  // A bus on the street and gulls in the sky (Stage 1's outdoor scenery).
  if (sky) {
    createAmbient(scene, {
      street, busBottomY: lift(baseY), busScroll: [T.PARALLAX, liftY], skyScroll: [0.25, liftY],
      gullBand: [skyBottom - 170, skyBottom - 90],
    });
  }
  return { street, hall };
}
