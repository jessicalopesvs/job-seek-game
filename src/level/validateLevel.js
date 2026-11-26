// Level rules from the movement envelope (brief §3, §4). Returns a list of
// problems; empty means the level is valid.
import { groundSurfaceRow, platformRowAt } from './parseLevel.js';

export const RULES = Object.freeze({
  MAX_STEP: 1,       // tiles
  MAX_GAP: 1,        // tiles, for a gap with nothing spanning it
  KN_COUNT: 5,
  COFFEE_COUNT: 3,
  ARENA_WIDTH: 15,   // tiles, one screen
});

export function validateLevel(level, spawns) {
  const errors = [...level.errors];
  const surf = Array.from({ length: level.cols }, (_, c) => groundSurfaceRow(level, c));

  checkSteps(surf, errors);
  checkGaps(level, surf, errors);
  checkPlatformsReachable(level, surf, errors);
  if (spawns) checkSpawns(level, surf, spawns, errors);
  return errors;
}

function checkSteps(surf, errors) {
  let prev = null;
  surf.forEach((row, col) => {
    if (row === null) return;
    if (prev && Math.abs(row - prev.row) > RULES.MAX_STEP) {
      errors.push(`col ${col}: step of ${Math.abs(row - prev.row)} tiles from col ${prev.col}`);
    }
    prev = { col, row };
  });
}

function checkGaps(level, surf, errors) {
  for (let col = 0; col < surf.length; col++) {
    if (surf[col] !== null) continue;
    const start = col;
    while (col + 1 < surf.length && surf[col + 1] === null) col++;
    const end = col;

    const left = surf[start - 1];
    const right = surf[end + 1];
    if (left === undefined || right === undefined) {
      errors.push(`cols ${start}-${end}: gap at the edge of the map`);
      continue;
    }

    // Columns inside the gap that something reachable spans.
    const bankRow = Math.min(left, right);
    const reachable = (row) => Math.abs(row - left) <= 1 && Math.abs(row - right) <= 1;
    const covered = new Set();
    for (const p of level.pontoons) {
      if (p.col >= start && p.col <= end && reachable(p.row)) covered.add(p.col);
    }
    for (const m of level.movers) {
      if (!reachable(m.row)) continue;
      for (let c = m.from; c <= m.to; c++) if (c >= start && c <= end) covered.add(c);
    }

    let run = 0;
    for (let c = start; c <= end; c++) {
      run = covered.has(c) ? 0 : run + 1;
      if (run > RULES.MAX_GAP) {
        errors.push(`cols ${start}-${end}: ${run}-tile jump with nothing spanning it (bank row ${bankRow})`);
        break;
      }
    }
  }
}

// Every static platform run must have ground within 2 columns that is at most
// 1 tile below it, or nobody can get on it.
function checkPlatformsReachable(level, surf, errors) {
  const cols = [...level.platforms].sort((a, b) => a.row - b.row || a.col - b.col);
  for (let i = 0; i < cols.length; i++) {
    const { row, col: start } = cols[i];
    let end = start;
    while (cols[i + 1]?.row === row && cols[i + 1].col === end + 1) end = cols[++i].col;
    let reachable = false;
    for (let c = start - 2; c <= end + 2; c++) {
      if (surf[c] !== null && surf[c] !== undefined && surf[c] - row >= 0 && surf[c] - row <= 1) reachable = true;
    }
    if (!reachable) errors.push(`platform cols ${start}-${end} row ${row}: out of reach`);
  }
}

function checkSpawns(level, surf, spawns, errors) {
  const onGround = (col, what) => {
    if (surf[col] === null || surf[col] === undefined) errors.push(`${what} at col ${col}: no ground`);
  };
  onGround(spawns.player.col, 'player spawn');
  onGround(spawns.flag.col, 'flag');

  const { fromCol, toCol } = spawns.arena;
  if (toCol - fromCol + 1 !== RULES.ARENA_WIDTH) {
    errors.push(`arena: ${toCol - fromCol + 1} tiles wide, expected ${RULES.ARENA_WIDTH}`);
  }
  for (let c = fromCol; c <= toCol; c++) {
    if (surf[c] !== surf[fromCol]) {
      errors.push(`arena col ${c}: floor must be flat (§8)`);
      break;
    }
  }

  const pickups = spawns.pickups ?? [];
  const count = (type) => pickups.filter((p) => p.type === type).length;
  if (count('kn') !== RULES.KN_COUNT) errors.push(`${count('kn')} KN, expected ${RULES.KN_COUNT}`);
  if (count('coffee') !== RULES.COFFEE_COUNT) {
    errors.push(`${count('coffee')} coffees, expected ${RULES.COFFEE_COUNT}`);
  }

  let onPlatforms = 0;
  for (const p of pickups) {
    const what = `${p.type} at col ${p.col}`;
    const lift = p.lift ?? 0;
    if (lift < 0 || lift > 1) errors.push(`${what}: lift ${lift}, must be on the running line or 1 tile above`);
    if (p.onPlatform) {
      onPlatforms++;
      if (p.type !== 'kn') errors.push(`${what}: only one KN may sit on a platform`);
      const pRow = platformRowAt(level, p.col);
      if (pRow === null) errors.push(`${what}: no platform there`);
      // Jessica is 44 px tall: anything less than 2 tiles up is collected by walking under it.
      else if (surf[p.col] !== null && surf[p.col] - pRow < 2) {
        errors.push(`${what}: platform is reachable from the ground without jumping`);
      }
    } else {
      onGround(p.col, what);
    }
  }
  if (onPlatforms !== 1) errors.push(`${onPlatforms} pickups on platforms, expected exactly 1 KN (§4)`);

  const FLYERS = new Set(['exam', 'book']);
  for (const e of spawns.enemies ?? []) {
    const what = `${e.type} at col ${e.col}`;
    if (surf[e.col] === null || surf[e.col] === undefined) {
      errors.push(`${what}: no ground to measure its height from`);
      continue;
    }
    if (FLYERS.has(e.type)) continue;
    const [from, to] = e.range ?? [];
    if (from === undefined || e.col < from || e.col > to) {
      errors.push(`${what}: needs a patrol range that contains its column`);
      continue;
    }
    for (let c = from; c <= to; c++) {
      if (surf[c] !== surf[e.col]) {
        errors.push(`${what}: patrol range ${from}-${to} is not flat ground`);
        break;
      }
    }
  }
}
