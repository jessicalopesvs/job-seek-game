import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseLevel } from '../src/level/parseLevel.js';
import { SPAWNS_BY_LEVEL } from '../src/level/spawns.js';
import { validateLevel } from '../src/level/validateLevel.js';
import { GameStateStore, STAGE_SCENES } from '../src/state/GameState.js';
import { levelFile, nextStage, stageById, STAGES } from '../src/stages/registry.js';

describe('stage registry', () => {
  it('numbers stages 1..n with unique scene keys and levels', () => {
    expect(STAGES.map((s) => s.id)).toEqual(STAGES.map((_s, i) => i + 1));
    expect(new Set(STAGES.map((s) => s.key)).size).toBe(STAGES.length);
    expect(new Set(STAGES.map((s) => s.level)).size).toBe(STAGES.length);
  });

  it('knows what comes next', () => {
    expect(nextStage(1)).toBe(stageById(2));
    expect(nextStage(STAGES.length)).toBeNull();
  });

  it('maps the current stage to its scene', () => {
    const s = new GameStateStore();
    s.stage = 2;
    expect(s.sceneKey).toBe(STAGE_SCENES[2]);
    expect(s.stageInfo.name).toBe('Sending Applications');
  });

  for (const stage of STAGES) {
    it(`${stage.level}.txt passes every rule, at Stage 1's size`, () => {
      const level = parseLevel(readFileSync(new URL(`../public/${levelFile(stage)}`, import.meta.url), 'utf8'));
      expect([level.cols, level.rows]).toEqual([147, 12]);
      expect(validateLevel(level, SPAWNS_BY_LEVEL[stage.level])).toEqual([]);
    });
  }
});
