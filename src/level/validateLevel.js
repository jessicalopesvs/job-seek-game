// Level rules from the movement envelope (brief §3, §4). Returns a list of
// problems; empty means the level is valid.
import { groundSurfaceRow, platformRowAt } from './parseLevel.js';

/** Minions that hover: their height is measured from the ground, and their range may cross holes. */
export const FLYERS = new Set(['exam', 'book', 'spamFilter', 'spinner', 'cloudTimeout', 'numpy']);

export const RULES = Object.freeze({
  MAX_STEP: 1,       // tiles
  MAX_GAP: 2,        // tiles, for a gap with nothing spanning it (a jump clears 2; a dash alone doesn't)
  // A gap a moving platform ferries across must be wider than a jump plus a
  // dash can clear (~110 px, ~3.4 tiles plus her width), or the platform is pointless.
  MIN_MOVER_GAP: 5,
  KN_COUNT: 5,
  CHEER_COUNT: 2,    // texts from home: Motivation back (was 3: too much)
  ARENA_WIDTH: 15,   // tiles, one screen
  PLATFORM_REACH: 2, // tiles a jump lands on above where she stands (it rises ~2.5)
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

    const ferried = level.movers.some((m) => m.from <= end && m.to >= start);
    if (ferried && end - start + 1 < RULES.MIN_MOVER_GAP) {
      errors.push(`cols ${start}-${end}: a moving platform's gap must be ${RULES.MIN_MOVER_GAP}+ tiles (a jump + dash clears less)`);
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
// Every static platform run must be reachable: ground, or another platform,
// within 2 columns and at most PLATFORM_REACH tiles below it (a jump rises
// ~2.5 tiles). Platforms can stack: a high one is reached from a lower one.
function checkPlatformsReachable(level, surf, errors) {
  const cols = [...level.platforms].sort((a, b) => b.row - a.row || a.col - b.col); // lowest first
  const runs = [];
  for (let i = 0; i < cols.length; i++) {
    const { row, col: start } = cols[i];
    let end = start;
    while (cols[i + 1]?.row === row && cols[i + 1].col === end + 1) end = cols[++i].col;
    runs.push({ row, start, end });
  }
  const within = (below, row) => below - row >= 0 && below - row <= RULES.PLATFORM_REACH;
  const reached = [];
  for (const r of runs) {
    let ok = false;
    for (let c = r.start - 2; c <= r.end + 2 && !ok; c++) {
      if (surf[c] !== null && surf[c] !== undefined && within(surf[c], r.row)) ok = true;
    }
    ok ||= reached.some((o) => o.start <= r.end + 2 && o.end >= r.start - 2 && within(o.row, r.row) && o.row !== r.row);
    if (ok) reached.push(r);
    else errors.push(`platform cols ${r.start}-${r.end} row ${r.row}: out of reach`);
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
  if (count('cheer') !== RULES.CHEER_COUNT) {
    errors.push(`${count('cheer')} texts from home, expected ${RULES.CHEER_COUNT}`);
  }

  let onPlatforms = 0;
  for (const p of pickups) {
    const what = `${p.type} at col ${p.col}`;
    const lift = p.lift ?? 0;
    if (lift < 0 || lift > 1) errors.push(`${what}: lift ${lift}, must be on the running line or 1 tile above`);
    if (p.onPlatform) {
      if (p.type === 'kn') onPlatforms++;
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
  if (onPlatforms < 1) errors.push('0 KN on platforms, expected at least 1 (§4)');

  // Every prize is guarded: someone walks over its column (a patrol range,
  // give or take a tile) or hovers next to it. Nothing comes for free.
  for (const p of pickups) {
    const guarded = (spawns.enemies ?? []).some((e) => {
      const [from, to] = e.range ?? [e.col, e.col];
      const reach = FLYERS.has(e.type) ? 2 : 1;
      return p.col >= from - reach && p.col <= to + reach;
    });
    if (!guarded) errors.push(`${p.type} at col ${p.col}: nobody guards it`);
  }
  // No text from home in the first stretch: she starts with full Motivation.
  const firstBeat = spawns.beats?.[0];
  for (const p of pickups) {
    if (p.type === 'cheer' && firstBeat && p.col <= firstBeat.toCol) {
      errors.push(`cheer at col ${p.col}: in the first stretch (${firstBeat.name}), where she's still fresh`);
    }
  }

  // Someone up on a platform guards something: a KN or a text from home sits
  // on the same platform, so climbing up there is worth it.
  for (const e of spawns.enemies ?? []) {
    if (!e.onPlatform || FLYERS.has(e.type)) continue;
    const [from, to] = e.range ?? [e.col, e.col];
    const row = platformRowAt(level, e.col);
    const guarded = pickups.some((p) => p.onPlatform && p.col >= from - 1 && p.col <= to + 1
      && platformRowAt(level, p.col) === row);
    if (!guarded) errors.push(`${e.type} at col ${e.col}: on a platform with nothing to fetch there`);
  }

  for (const e of spawns.enemies ?? []) {
    const what = `${e.type} at col ${e.col}`;
    if (e.onPlatform ? platformRowAt(level, e.col) === null : (surf[e.col] === null || surf[e.col] === undefined)) {
      errors.push(`${what}: no ${e.onPlatform ? 'platform' : 'ground'} to measure its height from`);
      continue;
    }
    if (FLYERS.has(e.type)) continue;
    const [from, to] = e.range ?? [];
    if (from === undefined || e.col < from || e.col > to) {
      errors.push(`${what}: needs a patrol range that contains its column`);
      continue;
    }
    // A walker patrols flat ground, or a platform (onPlatform) along its whole range.
    const at = (c) => (e.onPlatform ? platformRowAt(level, c) : surf[c]);
    for (let c = from; c <= to; c++) {
      if (at(c) === null || at(c) !== at(e.col)) {
        errors.push(`${what}: patrol range ${from}-${to} is not flat ${e.onPlatform ? 'platform' : 'ground'}`);
        break;
      }
    }
  }
}
