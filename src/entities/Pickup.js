import { TUNING } from '../config/tuning.js';
import { standingY } from '../level/parseLevel.js';
import { DEPTH } from '../config/depth.js';

const T = TUNING.TILE;
const SIZE = 24; // was 16: too small to read at a glance

/**
 * KN and texts-from-home ("cheer") pickups from the spawn table (§4), as a static physics group.
 * Each sprite carries its `kind`.
 */
export function createPickups(scene, level, spawns) {
  const group = scene.physics.add.staticGroup();
  for (const p of spawns) {
    const bottom = standingY(level, p.col, p);
    const s = group.create(p.col * T + T / 2, bottom - SIZE / 2 - 2, p.type).setDepth(DEPTH.PICKUPS);
    s.kind = p.type;
    scene.tweens.add({ targets: s, y: s.y - 3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  return group;
}
