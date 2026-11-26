// Writes public/levels/stage1.txt. Re-running it overwrites hand edits, so
// either edit the text map directly or change this script — not both.
// Usage: node tools/gen-level-stage1.js
import { writeFileSync } from 'node:fs';

const COLS = 147;   // 4 beats x 30 + 15 arena + 12 flag corridor
const ROWS = 12;
const BASE = 9;     // street surface row (y = 288)

const surf = Array(COLS).fill(BASE);
const mat = Array(COLS).fill('#');
const grid = Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
const span = (a, b, fn) => { for (let c = a; c <= b; c++) fn(c); };

// Beat 1: a shopfront step (cols 9-10) to climb onto the high awning.
span(9, 10, (c) => { surf[c] = BASE - 1; });

// Beat 3: staircase climbing to the college, 1 tile per step.
span(64, 67, (c) => { surf[c] = 8; });
span(68, 71, (c) => { surf[c] = 7; });
span(72, COLS - 1, (c) => { surf[c] = 6; });

// Beat 2: two water gaps on the quay. Beat 4: one plain 1-tile gap.
span(38, 40, (c) => { surf[c] = null; }); // pontoon in the middle -> two 1-tile jumps
span(50, 53, (c) => { surf[c] = null; }); // moving platform ferries across
surf[100] = null;

// The examination hall and the corridor beyond it.
span(120, COLS - 1, (c) => { mat[c] = 'h'; });

surf.forEach((top, c) => {
  if (top === null) return;
  for (let r = top; r < ROWS; r++) grid[r][c] = mat[c];
});

// Water under the quay gaps.
for (const c of [38, 39, 40, 50, 51, 52, 53]) {
  grid[BASE + 1][c] = '~';
  grid[BASE + 2][c] = 'w';
}

// Beat 1 awnings. The first is 2 tiles up, reached from the step, and holds the
// platform KN out of reach from the pavement: you have to jump for it (§4).
// The second is 1 tile up, at shot height, to prove bullets pass through (§7).
span(11, 13, (c) => { grid[BASE - 2][c] = '='; });
span(20, 22, (c) => { grid[BASE - 1][c] = '='; });

grid[BASE][39] = 'P';
grid[BASE][50] = 'M';
span(51, 53, (c) => { grid[BASE][c] = '-'; });

const out = grid.map((row) => row.join('')).join('\n') + '\n';
writeFileSync(new URL('../public/levels/stage1.txt', import.meta.url), out);
console.log(`stage1.txt: ${COLS} x ${ROWS}`);
