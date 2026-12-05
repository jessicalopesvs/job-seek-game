// Writes public/levels/stage3.txt (docs/stage3-design.md). Same size and rules
// as Stages 1 and 2. Re-running it overwrites hand edits.
// Usage: node tools/gen-level-stage3.js
import { writeFileSync } from 'node:fs';

const COLS = 147;
const ROWS = 12;
const BASE = 9;

const surf = Array(COLS).fill(BASE);
const grid = Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
const span = (a, b, fn) => { for (let c = a; c <= b; c++) fn(c); };

// Beat 1: the editor — indented lines of code as steps; the platform KN sits
// on a "comment" ledge two tiles up, beside the first indent.
span(12, 13, (c) => { surf[c] = BASE - 1; });
span(20, 23, (c) => { surf[c] = BASE - 1; });
span(24, 25, (c) => { surf[c] = BASE - 2; });
span(26, 29, (c) => { surf[c] = BASE - 1; });
// Beat 2: test cases — three failing tests are 1-tile holes.
for (const c of [38, 45, 52]) span(c, c + 1, (x) => { surf[x] = null; }); // 2 wide: a jump, not a dash
// Beat 3: off-by-one — a 3-tile gap crossed by a moving line, then up a step.
span(73, 77, (c) => { surf[c] = null; }); // 5 wide: past a jump + dash
span(80, 89, (c) => { surf[c] = BASE - 1; });
// Beat 4: the whiteboard — a raised run with one hole, then down to the room.
span(90, 99, (c) => { surf[c] = BASE - 1; });
span(100, 101, (c) => { surf[c] = null; });
span(102, 109, (c) => { surf[c] = BASE - 1; });

surf.forEach((top, c) => {
  if (top === null) { // a hole: the data lake at its bottom (Stage 1's river, as a pun)
    grid[ROWS - 2][c] = '~';
    grid[ROWS - 1][c] = 'w';
    return;
  }
  for (let r = top; r < ROWS; r++) grid[r][c] = c >= 120 ? 'h' : '#';
});
span(14, 16, (c) => { grid[BASE - 2][c] = '='; }); // the comment ledge, 2 tiles up (the platform KN)
span(18, 21, (c) => { grid[BASE - 4][c] = '='; }); // a higher one, a syntax error crawling on it
span(41, 43, (c) => { grid[BASE - 2][c] = '='; }); // over the failing tests, an interviewer on it
span(92, 95, (c) => { grid[BASE - 3][c] = '='; }); // over the whiteboard run, another syntax error
grid[BASE][73] = 'M';
span(74, 77, (c) => { grid[BASE][c] = '-'; });

writeFileSync(new URL('../public/levels/stage3.txt', import.meta.url), grid.map((r) => r.join('')).join('\n') + '\n');
console.log(`stage3.txt: ${COLS} x ${ROWS}`);
