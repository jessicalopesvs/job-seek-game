// Text map -> plain data. No Phaser here: the game, the tests and
// tools/validate-level.js all share this parser.
import { DECOR_TILES, EMPTY, GROUND_TILES, OBJECT_CHARS as O } from './legend.js';

export function parseLevel(text) {
  const lines = text.replace(/\r/g, '').split('\n');
  while (lines.length && lines[lines.length - 1] === '') lines.pop();

  const rows = lines.length;
  const cols = Math.max(0, ...lines.map((l) => l.length));
  const errors = [];
  const grid = (fill) => Array.from({ length: rows }, () => Array(cols).fill(fill));
  const ground = grid(-1);
  const decor = grid(-1);
  const platforms = [];
  const pontoons = [];
  const movers = [];

  lines.forEach((line, row) => {
    if (line.length !== cols) errors.push(`row ${row}: length ${line.length}, expected ${cols}`);
    [...line].forEach((ch, col) => {
      if (ch in GROUND_TILES) ground[row][col] = GROUND_TILES[ch];
      else if (ch in DECOR_TILES) decor[row][col] = DECOR_TILES[ch];
      else if (ch === O.PLATFORM) platforms.push({ col, row });
      else if (ch === O.PONTOON) pontoons.push({ col, row });
      else if (ch === O.MOVER) movers.push(trackFor(line, row, col));
      else if (ch !== EMPTY && ch !== O.TRACK) errors.push(`row ${row} col ${col}: unknown '${ch}'`);
    });
  });

  return { rows, cols, ground, decor, platforms, pontoons, movers, errors };
}

// A moving platform travels over the contiguous run of M/- cells around its M.
function trackFor(line, row, col) {
  const onTrack = (c) => line[c] === O.TRACK || line[c] === O.MOVER;
  let from = col;
  let to = col;
  while (onTrack(from - 1)) from--;
  while (onTrack(to + 1)) to++;
  return { col, row, from, to };
}

/** Topmost ground row in a column, or null if the column is a gap. */
export function groundSurfaceRow(level, col) {
  for (let row = 0; row < level.rows; row++) {
    if (level.ground[row]?.[col] >= 0) return row;
  }
  return null;
}

/** Row of a static platform or pontoon in a column, or null. */
export function platformRowAt(level, col) {
  const hit = [...level.platforms, ...level.pontoons].find((p) => p.col === col);
  return hit ? hit.row : null;
}

/**
 * World y (px) of the bottom of something placed at `col`: on the ground,
 * or on the platform there, raised by `lift` tiles. Enemies and pickups use
 * this so nobody works out heights by hand (§11).
 */
export function standingY(level, col, { onPlatform = false, lift = 0 } = {}, tile = 32) {
  const row = onPlatform ? platformRowAt(level, col) : groundSurfaceRow(level, col);
  if (row === null) return null;
  return (row - lift) * tile;
}
