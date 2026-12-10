// Entity placements for stage 1, by column. Heights are never written here:
// standingY() computes them from the real surface of each column (§11).
// lift: 0 = on the running line, 1 = one tile above it.
export const STAGE1_SPAWNS = Object.freeze({
  player: { col: 2 },
  beats: [
    { name: 'Terrace street', fromCol: 0, toCol: 29 },
    { name: 'Liffey quays', fromCol: 30, toCol: 59 },
    { name: 'Staircase to the college', fromCol: 60, toCol: 89 },
    { name: 'Final stretch', fromCol: 90, toCol: 119 },
  ],
  arena: { fromCol: 120, toCol: 134 },
  flag: { col: 142 },
  pickups: [
    // Every prize has someone guarding it (the level checker enforces it).
    { type: 'kn', col: 13, onPlatform: true }, // the first platform KN, a child under it
    { type: 'kn', col: 19, onPlatform: true }, // up on the high awning, past the child on it
    { type: 'kn', col: 40, lift: 1 },          // at the top of the bridge
    { type: 'kn', col: 79, onPlatform: true }, // up on the perch, past the child on it
    { type: 'kn', col: 104 },                  // guarded by the Deadline
    // Two texts from home (Motivation back), none at the start: one up on the
    // last ledge, over a child, and one before the boss.
    { type: 'cheer', col: 93, onPlatform: true },
    { type: 'cheer', col: 110 }, // clear of the CV plane (col 116), which sat on top of it // last breath before the boss
  ],
  // Walkers patrol a column range on flat ground; flyers hover above the
  // surface. Placed for flow (playtest): at least 5 tiles apart, none at the
  // edge of a pit or on a landing, room to breathe after each obstacle.
  enemies: [
    // Beat 1: an exam to learn shooting on, three children, a book
    { type: 'exam', col: 7 },
    { type: 'child', col: 14, range: [12, 16] },
    { type: 'child', col: 18, range: [17, 20], onPlatform: true }, // on the high awning
    { type: 'child', col: 22, range: [20, 23] },
    { type: 'book', col: 28 },
    { type: 'child', col: 30, range: [27, 32] },
    // Beat 2: an exam before the bridge, the supervisor on it, a book after
    { type: 'exam', col: 31 },
    { type: 'supervisor', col: 40, range: [35, 44] },
    { type: 'book', col: 48 },
    // Beat 3: a child off the quay, exams over the staircase, a supervisor at the top, a book past the gap
    { type: 'child', col: 61, range: [59, 63] },
    { type: 'exam', col: 62 },
    { type: 'exam', col: 70 },
    { type: 'supervisor', col: 82, range: [74, 85] },
    { type: 'child', col: 78, range: [77, 80], onPlatform: true }, // on the perch
    { type: 'book', col: 89 },
    // Beat 4: a child, the Deadline guarding a KN between the gaps, a book, a last supervisor
    { type: 'child', col: 94, range: [90, 98] },
    { type: 'deadline', col: 104, range: [102, 106] },
    { type: 'book', col: 111 },
    { type: 'supervisor', col: 117, range: [115, 119] },
  ],
});

// Stage 2 — Sending applications (docs/stage2-design.md). Layout from
// tools/gen-level-stage2.js. Minions take your shot; two simply hurt.
export const STAGE2_SPAWNS = Object.freeze({
  player: { col: 2 },
  beats: [
    { name: 'Desktop', fromCol: 0, toCol: 29 },
    { name: 'Folders', fromCol: 30, toCol: 59 },
    { name: 'Browser tabs', fromCol: 60, toCol: 89 },
    { name: 'The cloud', fromCol: 90, toCol: 119 },
  ],
  arena: { fromCol: 120, toCol: 134 },
  flag: { col: 142 },
  // Five KN (one on the desktop window's title bar) and two texts from home.
  // Every platform with someone on it has something up there to fetch.
  pickups: [
    { type: 'kn', col: 13, onPlatform: true },  // a scammer paces under it
    { type: 'kn', col: 19, onPlatform: true },  // on the high title bar, past the bot
    { type: 'kn', col: 25, onPlatform: true },  // on the small window (it hung under it), a bot below
    { type: 'kn', col: 45, lift: 1 },           // in the recruiter's way
    { type: 'kn', col: 101 },                   // in the bot's way, between the uploads
    { type: 'cheer', col: 71, onPlatform: true }, // on the tab bar, past the recruiter
    { type: 'cheer', col: 112 },                // in the last recruiter's way
  ],
  // 22 minions, five or six a beat, each beat mixing kinds (three come in
  // from behind: fromLeft, see enemies/index.js); walkers patrol
  // flat stretches only (test/stage2.test.js checks it), so none walks into a gap.
  enemies: [
    // Beat 1: the desktop — a spinner drifts in, a scammer under the window,
    // a bot past the first gap, a spinner over the small window
    { type: 'spinner', col: 8 },
    { type: 'scam', col: 15, range: [12, 17] },
    { type: 'autoReply', col: 22, range: [20, 27] },
    { type: 'autoReply', col: 18, range: [17, 20], onPlatform: true }, // up on the high title bar
    { type: 'spinner', col: 28 },
    // ...and from behind: a scammer catches up once she's past the bot
    { type: 'scam', col: 28, range: [20, 29], fromLeft: true, line: 'Psst! Hey, you!' },
    // Beat 2: folders — a spinner on the climb, a recruiter on the middle
    // folder, the Spam filter shielding a bot (and a KN behind), a scammer last
    { type: 'spinner', col: 34 },
    { type: 'ghost', col: 45, range: [43, 47] },
    { type: 'spamFilter', col: 49 },
    { type: 'autoReply', col: 54, range: [52, 55] },
    { type: 'scam', col: 58, range: [56, 59] },
    // Beat 3: browser tabs — a recruiter on the first tab, a spinner at a
    // gap, a bot on the last tab, a scammer and a spinner after the tabs
    { type: 'ghost', col: 65, range: [64, 66] },
    { type: 'ghost', col: 70, range: [70, 71], onPlatform: true }, // pacing the tab bar
    { type: 'spinner', col: 75 },
    { type: 'autoReply', col: 76, range: [75, 77] },
    { type: 'scam', col: 83, range: [79, 88] },
    { type: 'spinner', col: 88 },
    // ...and from behind: a recruiter hurries after her as she leaves the tabs
    { type: 'ghost', col: 88, range: [78, 89], fromLeft: true, line: 'Wait! One more\nquestion!' },
    // Beat 4: the cloud — a spinner at the first upload, a bot between the
    // gaps, a spinner past the second, a recruiter and a scammer before the inbox
    { type: 'spinner', col: 92 },
    { type: 'autoReply', col: 100, range: [98, 102] },
    { type: 'spinner', col: 108 },
    { type: 'ghost', col: 111, range: [108, 114] },
    { type: 'scam', col: 117, range: [115, 119] },
    // ...and from behind: a last spinner drifts after her before the inbox
    { type: 'spinner', col: 117, fromLeft: true },
  ],
});

// Stage 3 — The interview (docs/stage3-design.md). Layout from
// tools/gen-level-stage3.js.
export const STAGE3_SPAWNS = Object.freeze({
  player: { col: 2 },
  beats: [
    { name: 'The editor', fromCol: 0, toCol: 29 },
    { name: 'Test cases', fromCol: 30, toCol: 59 },
    { name: 'Off-by-one', fromCol: 60, toCol: 89 },
    { name: 'The whiteboard', fromCol: 90, toCol: 119 },
  ],
  arena: { fromCol: 120, toCol: 134 },
  flag: { col: 142 },
  pickups: [
    { type: 'kn', col: 15, onPlatform: true },
    { type: 'kn', col: 20, onPlatform: true }, // on the high ledge, past the pandas
    { type: 'kn', col: 48 },
    { type: 'kn', col: 94, onPlatform: true }, // on the whiteboard ledge, past the pandas
    { type: 'kn', col: 106 },
    // Two texts from home, not three; one over the failing tests, past the bot.
    { type: 'cheer', col: 42, onPlatform: true },
    { type: 'cheer', col: 110 }, // clear of the CV plane (col 116), which sat on top of it
  ],
  enemies: [
    // Beat 1: the editor — a syntax error, a timer, a "tell me", an off-by-one
    { type: 'pandas', col: 8, range: [4, 11] },
    { type: 'cloudTimeout', col: 15 }, // guarding the ledge KN
    { type: 'pandas', col: 19, range: [18, 21], onPlatform: true }, // on the high ledge
    { type: 'overfitBot', col: 21, range: [20, 23] },
    { type: 'numpy', col: 28, range: [26, 29] },
    // Beat 2: test cases — between the failing tests
    { type: 'overfitBot', col: 34, range: [30, 37] },
    { type: 'cloudTimeout', col: 47 },
    { type: 'overfitBot', col: 41, range: [41, 43], onPlatform: true }, // up over the failing tests
    { type: 'pandas', col: 49, range: [47, 51] },
    { type: 'numpy', col: 56, range: [53, 59] },
    // Beat 3: off-by-one — around the moving line
    { type: 'pandas', col: 64, range: [61, 72] },
    { type: 'cloudTimeout', col: 70 },
    { type: 'overfitBot', col: 79, range: [78, 79] },
    { type: 'numpy', col: 85, range: [81, 89] },
    // ...and from behind: an interviewer hurries after her on the long line
    { type: 'overfitBot', col: 66, range: [54, 70], fromLeft: true },
    { type: 'cloudTimeout', col: 88 },
    // Beat 4: the whiteboard
    { type: 'overfitBot', col: 95, range: [90, 99] },
    { type: 'pandas', col: 93, range: [92, 95], onPlatform: true }, // up on the whiteboard ledge
    { type: 'pandas', col: 105, range: [102, 109] },
    { type: 'cloudTimeout', col: 108 },
    { type: 'cloudTimeout', col: 112 },
    { type: 'numpy', col: 115, range: [111, 118] },
    // ...and from behind: an off-by-one scuttles after her, and a last
    // interviewer catches her before the room
    { type: 'numpy', col: 107, range: [101, 109], fromLeft: true },
    { type: 'overfitBot', col: 118, range: [110, 119], fromLeft: true },
  ],
});

/** Level key (registry `level`) -> its spawn table, for the game and the checker. */
export const SPAWNS_BY_LEVEL = Object.freeze({ stage1: STAGE1_SPAWNS, stage2: STAGE2_SPAWNS, stage3: STAGE3_SPAWNS });
