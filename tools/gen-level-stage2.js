// Writes public/levels/stage2.txt (docs/stage2-design.md). Same size and rules
// as Stage 1 (steps of 1 tile, unspanned gaps of 1 tile). Re-running it
// overwrites hand edits.
// Usage: node tools/gen-level-stage2.js
import { writeFileSync } from 'node:fs';

const COLS = 147;
const ROWS = 12;
const BASE = 9; // the taskbar: the running line at the start

const surf = Array(COLS).fill(BASE);
const grid = Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
const span = (a, b, fn) => { for (let c = a; c <= b; c++) fn(c); };
const ground = (a, b, row) => span(a, b, (c) => { surf[c] = row; });
const gap = (a, b = a) => span(a, b, (c) => { surf[c] = null; });
const platform = (a, b, row) => span(a, b, (c) => { grid[row][c] = '='; }); // a window's title bar
const mover = (a, b, row) => { grid[row][a] = 'M'; span(a + 1, b, (c) => { grid[row][c] = '-'; }); }; // an upload bar

// Beat 1 — the desktop (0-29): a desktop icon to step on, a window's title
// bar above it (the platform KN), a first 1-tile gap, a small window to hop on.
ground(10, 11, BASE - 1);
platform(12, 15, BASE - 2); // a window's title bar, 2 tiles up (the platform KN)
platform(17, 20, BASE - 4); // and a higher one, over the hole, with a bot on it
gap(18, 19); // holes are 2 wide: a jump, not a dash
platform(23, 26, BASE - 2);

// Beat 2 — folders (30-59): nested folders as steps up and down
// (Applications/final/final_v3/...), two gaps between them.
ground(33, 35, BASE - 1);
ground(36, 38, BASE - 2);
ground(39, 41, BASE - 1);
gap(42, 43);
ground(43, 47, BASE - 1);
ground(48, 50, BASE - 2);
gap(51, 52);
ground(52, 55, BASE - 2);
ground(56, 59, BASE - 1);

// Beat 3 — browser tabs (60-89): a row of tabs up high with gaps between
// them, and a higher tab bar for the brave.
ground(60, 63, BASE - 1);
ground(64, 66, BASE - 2);
gap(67, 68);
ground(69, 72, BASE - 2);
gap(73, 74);
ground(75, 77, BASE - 2);
platform(70, 71, BASE - 4); // the tab bar, 2 tiles over the tabs, a recruiter pacing it
ground(78, 89, BASE - 1);

// Beat 4 — the cloud (90-119): upload bars carry you over two wide gaps.
ground(90, 119, BASE - 1);
// 5 wide: a jump plus a dash can't clear them, the upload bar is the way.
gap(93, 97);
mover(93, 97, BASE - 2);
gap(103, 107);
mover(103, 107, BASE - 2);

// The inbox (120-134) and the stretch past it: flat, at the cloud's height.
ground(120, COLS - 1, BASE - 1);

surf.forEach((top, c) => {
  if (top === null) { // a hole: the data stream runs at its bottom (Stage 1's river)
    grid[ROWS - 2][c] = '~';
    grid[ROWS - 1][c] = 'w';
    return;
  }
  for (let r = top; r < ROWS; r++) grid[r][c] = c >= 120 ? 'h' : '#';
});

writeFileSync(new URL('../public/levels/stage2.txt', import.meta.url), grid.map((r) => r.join('')).join('\n') + '\n');
console.log(`stage2.txt: ${COLS} x ${ROWS}`);
