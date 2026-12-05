// The Interview Flight's rounds (docs/stage3-design.md). No Phaser: unit-tested.
// Jessica flies her CV like a paper plane; the panel comes at her one at a
// time, each in their own aircraft, each a round with its own attacks:
//   recruiter  (hot-air balloon)  tellMe     the big "Tell me about yourself", aimed; 3 hits answer it
//                                 smallTalk  three small "Tell me..." in a fan
//   techLead   (drone)            bigO       three "O(n²)" at her height
//                                 brackets   a spread of five "{" aimed at her
//   manager    (private jet)      fiveYears  three "5 yrs?" aimed, one after another
//                                 bigOWall   a column of "O(n²)" with one gap: fly through it
export const ROUNDS = Object.freeze([
  Object.freeze({ role: 'recruiter', vehicle: 'balloon_recruiter', title: 'Recruiter', share: 0.3,
    attacks: Object.freeze(['smallTalk', 'tellMe']), line: 'Lovely to meet you!' }),
  Object.freeze({ role: 'techLead', vehicle: 'drone_techLead', title: 'Tech Lead', share: 0.35,
    attacks: Object.freeze(['bigO', 'brackets']), line: 'Clean code. Nice.' }),
  Object.freeze({ role: 'manager', vehicle: 'jet_manager', title: 'Hiring Manager', share: 0.35,
    attacks: Object.freeze(['fiveYears', 'bigOWall']), line: 'Welcome aboard!' }),
]);
export const FLIGHT_ATTACKS = Object.freeze(['tellMe', 'smallTalk', 'bigO', 'brackets', 'fiveYears', 'bigOWall']);

/** Each round's share of the total, whole numbers that add up to `total`. */
export function roundHp(total, rounds = ROUNDS) {
  const hps = rounds.map((r) => Math.max(1, Math.round(total * r.share)));
  hps[hps.length - 1] += total - hps.reduce((a, b) => a + b, 0);
  return hps;
}

/** The round's n-th attack (0, 1, 2...): its attacks take turns. */
export function attackAt(round, n) {
  return round.attacks[n % round.attacks.length];
}

/**
 * Rows of a wall with one gap (fly through it): `rows` slots, the gap `size`
 * slots tall starting at `gapAt`, kept inside the wall.
 */
export function wallRows(rows, gapAt, size = 2) {
  const start = Math.max(0, Math.min(rows - size, gapAt));
  return Array.from({ length: rows }, (_, i) => i).filter((i) => i < start || i >= start + size);
}
