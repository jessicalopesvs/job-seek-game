import { TUNING } from '../config/tuning.js';
import { MovingPlatform, makeOneWay } from '../entities/MovingPlatform.js';
import { DEPTH } from '../config/depth.js';

const T = TUNING.TILE;

/**
 * Parsed level data -> Phaser tilemaps and platform groups. Options (from the
 * stage definition): `groundFill`, a tile index drawn for ground that has
 * ground right above it (the running line's tile stays on top); `platform`
 * and `mover`, the stage's own platform textures (the stand-ins otherwise).
 */
export function buildLevel(scene, level, tilesetKey = 'stage1_tiles', options = {}) {
  const tex = (key, fallback) => (key && scene.textures.exists(key) ? key : fallback);
  const platformTex = tex(options.platform, 'platform');
  const moverTex = tex(options.mover, 'mover');
  const groundData = options.groundFill === undefined ? level.ground : withFill(level.ground, options.groundFill);
  const layer = (data, depth) => {
    const map = scene.make.tilemap({ data, tileWidth: T, tileHeight: T });
    const tiles = map.addTilesetImage(tilesetKey, tilesetKey, T, T, 0, 0);
    return map.createLayer(0, tiles, 0, 0).setDepth(depth);
  };

  const decor = layer(level.decor, DEPTH.WATER);
  animateWater(scene, level, tilesetKey, decor, options.waterSpeed);
  const ground = layer(groundData, DEPTH.GROUND);
  ground.setCollisionByExclusion([-1]);

  const platforms = scene.physics.add.staticGroup();
  for (const { col, row } of level.platforms) addStatic(platforms, col, row, platformTex, 8);
  for (const { col, row } of level.pontoons) addStatic(platforms, col, row, 'pontoon', 10);

  const movingPlatforms = scene.physics.add.group({
    classType: MovingPlatform,
    allowGravity: false,
    immovable: true,
    runChildUpdate: true,
  });
  for (const m of level.movers) {
    const p = movingPlatforms.create(m.col * T + T / 2, m.row * T + 4, moverTex);
    p.init(m.from * T + T / 2, m.to * T + T / 2).setDepth(DEPTH.PLATFORMS);
  }

  drawBridges(scene, level);

  return {
    ground,
    decor,
    platforms,
    movingPlatforms,
    width: level.cols * T,
    height: level.rows * T,
  };
}

const WATER_TILES = [2, 3]; // DECOR_TILES: the surface, the deep water under it

/**
 * The water flows: each run of water tiles in a row is drawn as a strip of
 * its tile that scrolls sideways (the surface faster than the deep water),
 * in place of the still tiles. `speed`: [surface, deep] in px/s.
 */
function animateWater(scene, level, tilesetKey, decor, speed = [10, 5]) {
  const tex = scene.textures.get(tilesetKey);
  const strips = [];
  WATER_TILES.forEach((tile, i) => {
    const frame = `water_${i}`;
    if (!tex.has(frame)) tex.add(frame, 0, tile * T, 0, T, T);
    level.decor.forEach((row, r) => {
      for (let c = 0; c < level.cols; c++) {
        if (row[c] !== tile) continue;
        let end = c;
        while (end + 1 < level.cols && row[end + 1] === tile) end++;
        const strip = scene.add.tileSprite(c * T, r * T, (end - c + 1) * T, T, tilesetKey, frame)
          .setOrigin(0, 0).setDepth(DEPTH.WATER);
        strips.push({ strip, speed: speed[i] });
        c = end;
      }
    });
  });
  if (!strips.length) return;
  decor.setVisible(false); // the strips draw the water now
  let t = 0;
  const flow = (_time, delta) => {
    t += delta / 1000;
    // Whole pixels, so the pixel art stays crisp.
    for (const { strip, speed: v } of strips) strip.tilePositionX = -Math.round(t * v);
  };
  scene.events.on('update', flow);
  scene.events.once('shutdown', () => scene.events.off('update', flow));
}

/** Ground cells with ground right above them become `fill`, except the bridge deck. */
export function withFill(ground, fill) {
  return ground.map((row, r) => row.map((t, c) => (
    t >= 0 && t !== DECK && r > 0 && ground[r - 1][c] >= 0 ? fill : t
  )));
}

// Static one-way platform whose body is the top `bodyH` px of its cell.
function addStatic(group, col, row, texture, bodyH) {
  const s = group.create(col * T + T / 2, row * T + T / 2, texture).setDepth(DEPTH.PLATFORMS);
  s.body.setSize(T, bodyH, false);
  s.body.setOffset(0, 0);
  makeOneWay(s.body);
  return s;
}

const DECK = 4; // GROUND_TILES.b: the bridge deck

/**
 * Stage 1's footbridge over the Liffey, in the Ha'penny Bridge's spirit: a
 * white cast-iron arch under the deck (springing from the water at both
 * banks) and a railing with three lamp arches on top. Drawn in code so it fits
 * the deck tiles exactly, whatever the bridge's length or hump.
 */
function drawBridges(scene, level) {
  const deckRow = [];
  for (let c = 0; c < level.cols; c++) {
    deckRow[c] = level.ground.findIndex((row) => row[c] === DECK);
  }
  for (let c = 0; c < level.cols; c++) {
    if (deckRow[c] < 0) continue;
    let end = c;
    while (end + 1 < level.cols && deckRow[end + 1] >= 0) end++;
    drawBridge(scene, c, end, deckRow, level);
    c = end;
  }
}

function drawBridge(scene, from, to, deckRow, level) {
  const WHITE = 0xf0ede4;
  const SHADE = 0xbfb9ad;
  const LINE = 0x3a3a46;
  const LAMP = 0xffd27a;
  const x0 = from * T;
  const x1 = (to + 1) * T;
  const waterRow = level.decor.findIndex((row) => row.slice(from, to + 1).some((t) => t >= 0));
  const waterY = (waterRow >= 0 ? waterRow : level.rows - 1) * T + 4;
  const deckBottom = (c) => deckRow[c] * T + 11; // under the girder
  const top = Math.min(...deckRow.slice(from, to + 1)) * T + 11;
  const archAt = (x) => { // an elliptical arch from bank to bank, its crown just under the deck
    const t = (x - x0) / (x1 - x0) * 2 - 1;
    return waterY - (waterY - top - 6) * Math.sqrt(Math.max(0, 1 - t * t));
  };

  // Under the deck: the arch and its lattice spandrels.
  const under = scene.add.graphics().setDepth(DEPTH.GROUND - 1);
  for (let x = x0 + 4; x < x1 - 2; x += 6) {
    const c = Math.floor(x / T);
    under.fillStyle(SHADE).fillRect(x, deckBottom(c), 2, Math.max(0, archAt(x) - deckBottom(c)));
  }
  // Each column spans from the previous column's height to its own, so the
  // steep ends near the banks stay a solid line instead of breaking into dots.
  let prevArch = null;
  for (let x = x0; x < x1; x++) {
    const y = Math.round(archAt(x));
    const hi = Math.min(y, prevArch ?? y);
    const lo = Math.max(y, prevArch ?? y);
    under.fillStyle(LINE).fillRect(x, hi - 1, 1, lo - hi + 6);
    under.fillStyle(WHITE).fillRect(x, hi, 1, lo - hi + 4);
    prevArch = y;
  }

  // On the deck: a railing (behind Jessica) with three lamp arches.
  const rail = scene.add.graphics().setDepth(DEPTH.GROUND + 1);
  for (let c = from; c <= to; c++) {
    const y = deckRow[c] * T;
    rail.fillStyle(LINE).fillRect(c * T, y - 16, T, 3);
    rail.fillStyle(WHITE).fillRect(c * T, y - 15, T, 1);
    for (let x = c * T + 2; x < (c + 1) * T; x += 5) {
      rail.fillStyle(WHITE).fillRect(x, y - 13, 1, 13);
    }
  }
  const lampsAt = [0.2, 0.5, 0.8].map((f) => Math.round(from + (to - from) * f));
  for (const c of lampsAt) {
    const cx = c * T + T / 2;
    const y = deckRow[c] * T - 16;
    let prev = null;
    for (let dx = -16; dx <= 16; dx++) { // the iron arch over the walkway
      const ay = y - Math.round(18 * Math.sqrt(1 - (dx / 16) ** 2));
      // Fill down to the previous column's height so the steep sides have no gaps.
      const hi = Math.min(ay, prev ?? ay);
      const lo = Math.max(ay, prev ?? ay);
      rail.fillStyle(LINE).fillRect(cx + dx, hi - 1, 1, lo - hi + 3);
      rail.fillStyle(WHITE).fillRect(cx + dx, hi, 1, lo - hi + 1);
      prev = ay;
    }
    rail.fillStyle(LINE).fillRect(cx - 3, y - 27, 7, 8);  // the lantern on top
    rail.fillStyle(LAMP).fillRect(cx - 2, y - 26, 5, 6);
    rail.fillStyle(WHITE).fillRect(cx - 1, y - 30, 3, 3);
  }
}
