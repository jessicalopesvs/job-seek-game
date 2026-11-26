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
    { type: 'kn', col: 12, onPlatform: true }, // the one platform KN, early (§4)
    { type: 'kn', col: 26, lift: 1 },
    { type: 'kn', col: 46 },
    { type: 'kn', col: 79, lift: 1 },
    { type: 'kn', col: 108 },
    { type: 'coffee', col: 57 },  // leaving the quay
    { type: 'coffee', col: 69 },  // mid-staircase
    { type: 'coffee', col: 116 }, // last breath before the boss
  ],
  // Walkers patrol a column range on flat ground; flyers hover FLY_HEIGHT above
  // the surface. Beat composition follows the table in §6.
  enemies: [
    // Beat 1: children, surprise exam
    { type: 'child', col: 16, range: [14, 19] },
    { type: 'exam', col: 18 },
    { type: 'child', col: 26, range: [23, 29] },
    { type: 'exam', col: 28 },
    // Beat 2: the Deadline (guarding a KN), surprise exam
    { type: 'exam', col: 34 },
    { type: 'deadline', col: 44, range: [42, 48] },
    { type: 'exam', col: 56 },
    // Beat 3: supervisor, surprise exam
    { type: 'supervisor', col: 66, range: [64, 67] },
    { type: 'exam', col: 70 },
    { type: 'supervisor', col: 78, range: [73, 84] },
    { type: 'exam', col: 86 },
    // Beat 4: flying book, supervisor
    { type: 'book', col: 95 },
    { type: 'book', col: 106 },
    { type: 'supervisor', col: 113, range: [109, 118] },
  ],
});
