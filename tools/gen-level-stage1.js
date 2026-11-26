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

// Beat 1, terrace street: a shopfront step (9-10) to climb onto the high
// awning, an open cellar hatch (18), another shop step (24-26).
span(9, 10, (c) => { surf[c] = BASE - 1; });
span(18, 19, (c) => { surf[c] = null; }); // holes are 2 wide: a jump, not a dash
span(24, 26, (c) => { surf[c] = BASE - 1; });

// Beat 2, the quays: a white iron footbridge over the Liffey (deck 33-46, like
// the Ha'penny Bridge), then a pontoon gap and a ferry gap. The deck is flat
// and level with the quay, so you walk across (a stepped hump made you jump
// every tile; Arcade physics has no slopes). The river runs a row lower under
// it, which leaves room for the arch.
const BRIDGE = [33, 46];
span(BRIDGE[0], BRIDGE[1], (c) => { mat[c] = 'b'; });
span(50, 52, (c) => { surf[c] = null; }); // pontoon in the middle -> two 1-tile jumps
span(54, 58, (c) => { surf[c] = null; }); // moving platform ferries across: 5 wide, past a jump + dash

// Beat 3, staircase to the college, 1 tile per step, and a gap near the top.
span(64, 67, (c) => { surf[c] = 8; });
span(68, 71, (c) => { surf[c] = 7; });
span(72, COLS - 1, (c) => { surf[c] = 6; });
span(86, 87, (c) => { surf[c] = null; });

// Beat 4, final stretch: two gaps and a last shop step before the hall.
span(100, 101, (c) => { surf[c] = null; });
span(108, 109, (c) => { surf[c] = null; });
span(112, 114, (c) => { surf[c] = 5; });

// The examination hall (parquet). Beyond it, the way to the flag is outdoors
// again, under the sky: cobbles.
span(120, 134, (c) => { mat[c] = 'h'; });

surf.forEach((top, c) => {
  if (top === null) return;
  if (mat[c] === 'b') { grid[top][c] = 'b'; return; } // a bridge is just its deck: river below
  for (let r = top; r < ROWS; r++) grid[r][c] = mat[c];
});

// The Liffey: under the bridge (a row lower, room for the arch) and the quay gaps.
span(BRIDGE[0], BRIDGE[1], (c) => { grid[BASE + 2][c] = '~'; });
const water = (c) => { grid[BASE + 1][c] = '~'; grid[BASE + 2][c] = 'w'; };
span(50, 52, water);
span(54, 58, water);

// Awnings. Beat 1: the first is 2 tiles up, reached from the step, and holds
// the platform KN out of reach from the pavement (§4); the second is 1 tile
// up, at shot height, to prove bullets pass through (§7). Beat 3: one over the
// top of the staircase, a perch above the supervisor.
// Beat 1: an awning 2 tiles up (the platform KN), and a higher one 2 above
// that, over the cellar hatch, with a child on it. (A jump rises 2.5 tiles.)
span(12, 15, (c) => { grid[BASE - 2][c] = '='; });
span(17, 20, (c) => { grid[BASE - 4][c] = '='; });
span(77, 80, (c) => { grid[4][c] = '='; });  // a perch 2 tiles over the top of the stairs (a child on it)
span(92, 95, (c) => { grid[4][c] = '='; });  // and one over the final stretch

grid[BASE][51] = 'P';
grid[BASE][54] = 'M';
span(55, 58, (c) => { grid[BASE][c] = '-'; });

const out = grid.map((row) => row.join('')).join('\n') + '\n';
writeFileSync(new URL('../public/levels/stage1.txt', import.meta.url), out);
console.log(`stage1.txt: ${COLS} x ${ROWS}`);
