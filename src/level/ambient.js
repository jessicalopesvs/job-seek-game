// Scenery that lives on its own (playtest request): a double-decker bus
// driving along the far street, a Luas tram gliding the other way on the far
// lane, and seagulls crossing the sky. Not playable,
// no collisions. They move in their layer's parallax space, so they stay glued
// to the street / the sky as the camera scrolls.
import { DEPTH } from '../config/depth.js';
import { playSfx } from '../audio/sfx.js';

const rand = (a, b) => a + Math.random() * (b - a);
const TRAM_DROP = 8; // px below the kerb line: on the road, not the pavement (the far lane)
const BUS_DROP = 12; // the bus, on the near lane: in front of the tram, wheels behind the ground tiles

/**
 * @param street     the street tileSprite (buses are cropped to it, so none
 *                   shows past the hall where there's only sky)
 * @param busBottomY world y the bus's wheels sit on (the street's kerb line)
 * @param busScroll  [x, y] scroll factors of the street layer
 * @param skyScroll  [x, y] scroll factors of the sky layer
 * @param gullBand   [top, bottom] y range for gulls, in the sky layer
 */
export function createAmbient(scene, {
  street, busBottomY, busScroll, skyScroll, gullBand, busDepth = DEPTH.BG_STREET + 0.5,
}) {
  const hasBus = scene.textures.exists('bus');
  const hasTram = scene.textures.exists('tram');
  const hasGull = scene.textures.exists('gull');
  if (!hasBus && !hasTram && !hasGull) return null;
  const actors = new Set();
  const viewW = scene.scale.width;
  let busIn = rand(2, 6);
  let tramIn = rand(8, 14);
  let gullIn = rand(1, 3);

  const spawnBus = () => {
    const left = scene.cameras.main.scrollX * busScroll[0];
    const x = left + viewW + 100;
    if (street && (!street.visible || x - 75 > street.width)) return; // no street there
    const bus = scene.add.image(x, busBottomY + BUS_DROP, 'bus').setOrigin(0.5, 1)
      .setScrollFactor(busScroll[0], busScroll[1]).setDepth(busDepth);
    Object.assign(bus, { vx: -rand(55, 70), baseY: busBottomY + BUS_DROP, bob: 0.6, phase: rand(0, 6), sx: busScroll[0], crop: true });
    actors.add(bus);
  };

  // The tram comes in from the left and glides right, on the road in front of
  // the pavement: its bottom a little below the kerb line, so the ground tiles
  // (drawn over the street) hide its wheels. Behind the bus, so they cross.
  const spawnTram = () => {
    const left = scene.cameras.main.scrollX * busScroll[0];
    const x = left - 150;
    if (street && !street.visible) return;
    const tram = scene.add.image(x, busBottomY + TRAM_DROP, 'tram').setOrigin(0.5, 1)
      .setScrollFactor(busScroll[0], busScroll[1]).setDepth(busDepth - 0.1);
    Object.assign(tram, { vx: rand(48, 60), baseY: busBottomY + TRAM_DROP, bob: 0, phase: 0, sx: busScroll[0], crop: true });
    actors.add(tram);
  };

  const spawnGulls = () => {
    const left = scene.cameras.main.scrollX * skyScroll[0];
    const n = Math.random() < 0.5 ? 1 : Math.random() < 0.6 ? 2 : 3; // alone, a pair, or three
    const y = rand(gullBand[0], gullBand[1]);
    const vx = -rand(38, 55);
    for (let i = 0; i < n; i++) {
      const gull = scene.add.sprite(left + viewW + 30 + i * rand(16, 28), y + i * rand(-10, 10), 'gull')
        .setScrollFactor(skyScroll[0], skyScroll[1]).setDepth(DEPTH.SKY + 0.5);
      if (scene.anims.exists('gull_move')) gull.play({ key: 'gull_move', startFrame: Math.floor(rand(0, 4)) });
      Object.assign(gull, { vx: vx * rand(0.95, 1.05), baseY: gull.y, bob: 3, phase: rand(0, 6), sx: skyScroll[0] });
      actors.add(gull);
    }
    // Their cry, now and then (a 6 s clip: not with every flock).
    if (Math.random() < 0.5) playSfx(scene, 'seagull', { gap: 8000, rate: 0.9 + Math.random() * 0.2 });
  };

  const update = (time, delta) => {
    const dt = delta / 1000;
    busIn -= dt;
    gullIn -= dt;
    if (hasBus && busIn <= 0) { busIn = rand(14, 24); spawnBus(); }
    tramIn -= dt;
    if (hasTram && tramIn <= 0) { tramIn = rand(18, 30); spawnTram(); }
    if (hasGull && gullIn <= 0) { gullIn = rand(6, 13); spawnGulls(); }
    const camX = scene.cameras.main.scrollX;
    for (const a of actors) {
      a.x += a.vx * dt;
      a.y = a.baseY + Math.sin(time / 280 + a.phase) * a.bob;
      if (a.x < camX * a.sx - 200 || (a.vx > 0 && a.x > camX * a.sx + viewW + 200)) {
        actors.delete(a);
        a.destroy();
      } else if (a.crop && street) {
        const leftEdge = a.x - a.displayWidth / 2;
        a.setCrop(0, 0, Math.max(0, Math.min(a.width, street.visible ? street.width - leftEdge : 0)), a.height);
      }
    }
  };
  scene.events.on('update', update);
  scene.events.once('shutdown', () => scene.events.off('update', update));
  return actors;
}
