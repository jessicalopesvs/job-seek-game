// Fails (exit 1) if any stage's level breaks the movement rules. Runs before every build.
// Usage: node tools/validate-level.js
import { readFileSync } from 'node:fs';
import { parseLevel } from '../src/level/parseLevel.js';
import { SPAWNS_BY_LEVEL } from '../src/level/spawns.js';
import { validateLevel } from '../src/level/validateLevel.js';
import { levelFile, STAGES } from '../src/stages/registry.js';

let failed = false;
for (const stage of STAGES) {
  const path = new URL(`../public/${levelFile(stage)}`, import.meta.url);
  const level = parseLevel(readFileSync(path, 'utf8'));
  const errors = validateLevel(level, SPAWNS_BY_LEVEL[stage.level]);
  if (errors.length) {
    failed = true;
    console.error(`${stage.level}: invalid (${errors.length}):\n  ${errors.join('\n  ')}`);
  } else {
    console.log(`${stage.level}: OK (${level.cols} x ${level.rows})`);
  }
}
if (failed) process.exit(1);
