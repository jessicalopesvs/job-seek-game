import { TUNING } from '../config/tuning.js';
import { MovingPlatform, makeOneWay } from '../entities/MovingPlatform.js';
import { DEPTH } from '../config/depth.js';

const T = TUNING.TILE;

/** Parsed level data -> Phaser tilemaps and platform groups. */
export function buildLevel(scene, level, tilesetKey = 'stage1_tiles') {
  const layer = (data, depth) => {
    const map = scene.make.tilemap({ data, tileWidth: T, tileHeight: T });
    const tiles = map.addTilesetImage(tilesetKey, tilesetKey, T, T, 0, 0);
    return map.createLayer(0, tiles, 0, 0).setDepth(depth);
  };

  const decor = layer(level.decor, DEPTH.WATER);
  const ground = layer(level.ground, DEPTH.GROUND);
  ground.setCollisionByExclusion([-1]);

  const platforms = scene.physics.add.staticGroup();
  for (const { col, row } of level.platforms) addStatic(platforms, col, row, 'platform', 8);
  for (const { col, row } of level.pontoons) addStatic(platforms, col, row, 'pontoon', 10);

  const movingPlatforms = scene.physics.add.group({
    classType: MovingPlatform,
    allowGravity: false,
    immovable: true,
    runChildUpdate: true,
  });
  for (const m of level.movers) {
    const p = movingPlatforms.create(m.col * T + T / 2, m.row * T + 4, 'mover');
    p.init(m.from * T + T / 2, m.to * T + T / 2).setDepth(DEPTH.PLATFORMS);
  }

  return {
    ground,
    decor,
    platforms,
    movingPlatforms,
    width: level.cols * T,
    height: level.rows * T,
  };
}

// Static one-way platform whose body is the top `bodyH` px of its cell.
function addStatic(group, col, row, texture, bodyH) {
  const s = group.create(col * T + T / 2, row * T + T / 2, texture).setDepth(DEPTH.PLATFORMS);
  s.body.setSize(T, bodyH, false);
  s.body.setOffset(0, 0);
  makeOneWay(s.body);
  return s;
}
