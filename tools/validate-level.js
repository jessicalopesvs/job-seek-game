// Fails (exit 1) if a level breaks the movement rules. Runs before every build.
// Usage: node tools/validate-level.js [path/to/level.txt]
import { readFileSync } from 'node:fs';
import { parseLevel } from '../src/level/parseLevel.js';
import { STAGE1_SPAWNS } from '../src/level/spawns.js';
import { validateLevel } from '../src/level/validateLevel.js';

const path = process.argv[2] ?? new URL('../public/levels/stage1.txt', import.meta.url);
const level = parseLevel(readFileSync(path, 'utf8'));
const errors = validateLevel(level, STAGE1_SPAWNS);

if (errors.length) {
  console.error(`Level invalid (${errors.length}):\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log(`Level OK: ${level.cols} x ${level.rows}`);
