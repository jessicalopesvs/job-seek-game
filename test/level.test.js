import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { groundSurfaceRow, parseLevel, standingY } from '../src/level/parseLevel.js';
import { STAGE1_SPAWNS } from '../src/level/spawns.js';
import { validateLevel } from '../src/level/validateLevel.js';

const map = (...rows) => parseLevel(rows.join('\n'));

describe('parseLevel', () => {
  it('reads ground, decor, platforms and movers', () => {
    const l = map(
      '..=...',
      '#.M--#',
      '#~~~~#',
    );
    expect(l.errors).toEqual([]);
    expect([l.cols, l.rows]).toEqual([6, 3]);
    expect(l.ground[1][0]).toBe(0);
    expect(l.ground[1][1]).toBe(-1);
    expect(l.decor[2][1]).toBe(2);
    expect(l.platforms).toEqual([{ col: 2, row: 0 }]);
    expect(l.movers).toEqual([{ col: 2, row: 1, from: 2, to: 4 }]);
  });

  it('reports ragged rows and unknown characters', () => {
    expect(map('##', '#').errors).toHaveLength(1);
    expect(map('#?').errors[0]).toMatch(/unknown/);
  });

  it('computes standing heights from the surface', () => {
    const l = map('....', '..##', '####');
    expect(groundSurfaceRow(l, 0)).toBe(2);
    expect(groundSurfaceRow(l, 3)).toBe(1);
    expect(standingY(l, 0)).toBe(64);
    expect(standingY(l, 3, { lift: 1 })).toBe(0);
  });
});

describe('validateLevel terrain rules', () => {
  it('accepts 1-tile steps and 1-tile gaps', () => {
    expect(validateLevel(map('...##', '.####', '##.##'))).toEqual([]);
  });

  it('rejects a step taller than 1 tile', () => {
    expect(validateLevel(map('...#', '...#', '####')).join()).toMatch(/step of 2/);
  });

  it('accepts an unspanned 2-tile gap (a jump clears it, a dash alone does not)', () => {
    expect(validateLevel(map('##..##'))).toEqual([]);
  });

  it('rejects an unspanned 3-tile gap', () => {
    expect(validateLevel(map('##...##')).join()).toMatch(/3-tile jump/);
  });

  it('accepts a wide gap split by a pontoon', () => {
    expect(validateLevel(map('##.P.##'))).toEqual([]);
  });

  it('accepts a wide gap ferried by a moving platform', () => {
    expect(validateLevel(map('##M----##'))).toEqual([]);
  });

  it('rejects a ferried gap a jump plus a dash could clear (the platform would be pointless)', () => {
    expect(validateLevel(map('##M---##')).join()).toMatch(/moving platform's gap/);
  });

  it('rejects a pontoon out of reach', () => {
    const l = map('...P...', '.......', '##...##');
    expect(validateLevel(l).join()).toMatch(/jump/);
  });

  it('rejects a gap at the edge of the map', () => {
    expect(validateLevel(map('.###')).join()).toMatch(/edge/);
  });
});

describe('validateLevel spawn rules', () => {
  // Platform 2 tiles above the street, reached from a 1-tile step at col 0.
  const level = map('..=' + '.'.repeat(17), '#' + '.'.repeat(19), '#'.repeat(20));
  const spawns = (pickups) => ({
    player: { col: 0 },
    flag: { col: 19 },
    arena: { fromCol: 3, toCol: 17 },
    pickups,
    enemies: [3, 6, 9].map((col) => ({ type: 'exam', col })), // guards for every prize
  });
  const valid = [
    { type: 'kn', col: 2, onPlatform: true },
    ...[4, 5, 6, 7].map((col) => ({ type: 'kn', col })),
    ...[8, 9].map((col) => ({ type: 'cheer', col, lift: 1 })),
  ];

  it('accepts the rules from §4', () => {
    expect(validateLevel(level, spawns(valid))).toEqual([]);
  });

  it('rejects a pickup more than one tile above the running line', () => {
    const bad = valid.map((p, i) => (i === 1 ? { ...p, lift: 2 } : p));
    expect(validateLevel(level, spawns(bad)).join()).toMatch(/lift 2/);
  });

  it('requires at least one KN on a platform', () => {
    const none = valid.map((p) => ({ ...p, onPlatform: false, col: p.col === 2 ? 11 : p.col }));
    expect(validateLevel(level, spawns(none)).join()).toMatch(/0 KN on platforms/);
  });

  it('requires something to fetch on a platform someone stands on', () => {
    const guard = { type: 'child', col: 2, range: [2, 2], onPlatform: true };
    const enemies = [...spawns(valid).enemies, guard];
    expect(validateLevel(level, { ...spawns(valid), enemies })).toEqual([]);
    const bare = valid.map((p) => ({ ...p, onPlatform: false, col: p.col === 2 ? 11 : p.col }));
    expect(validateLevel(level, { ...spawns(bare), enemies }).join()).toMatch(/nothing to fetch/);
  });

  it('requires a guard for every prize', () => {
    const lone = valid.map((p) => (p.col === 9 ? { ...p, col: 13 } : p));
    expect(validateLevel(level, spawns(lone)).join()).toMatch(/cheer at col 13: nobody guards it/);
  });

  it('keeps texts from home out of the first stretch', () => {
    const beats = [{ name: 'Start', fromCol: 0, toCol: 8 }];
    expect(validateLevel(level, { ...spawns(valid), beats }).join()).toMatch(/cheer at col 8: in the first stretch/);
  });

  it('checks counts', () => {
    expect(validateLevel(level, spawns(valid.slice(1))).join()).toMatch(/4 KN/);
  });

  it('rejects a platform KN you can collect by walking under it', () => {
    const low = map('.' .repeat(20), '..=' + '.'.repeat(17), '#'.repeat(20));
    expect(validateLevel(low, spawns(valid)).join()).toMatch(/without jumping/);
  });

  it('rejects a platform nobody can reach', () => {
    const high = map('..=' + '.'.repeat(17), '.'.repeat(20), '.'.repeat(20), '#'.repeat(20));
    expect(validateLevel(high, spawns(valid)).join()).toMatch(/out of reach/);
  });

  it('checks enemy placement', () => {
    const s = (enemies) => ({ ...spawns(valid), enemies: [...spawns(valid).enemies, ...enemies] }); // the guards stay
    expect(validateLevel(level, s([{ type: 'exam', col: 5 }, { type: 'child', col: 6, range: [4, 8] }])))
      .toEqual([]);
    expect(validateLevel(level, s([{ type: 'child', col: 6 }])).join()).toMatch(/patrol range/);
    expect(validateLevel(level, s([{ type: 'deadline', col: 2, range: [0, 3] }])).join()).toMatch(/not flat/);
  });
});

describe('stage1.txt', () => {
  const level = parseLevel(readFileSync(new URL('../public/levels/stage1.txt', import.meta.url), 'utf8'));

  it('has the size from §6', () => {
    expect([level.cols, level.rows]).toEqual([147, 12]);
  });

  it('passes every rule', () => {
    expect(validateLevel(level, STAGE1_SPAWNS)).toEqual([]);
  });
});
