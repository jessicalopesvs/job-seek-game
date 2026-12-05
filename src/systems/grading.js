// End-of-stage results (playtest request, Cuphead-style): four scores out of
// 25 each, a difficulty multiplier for XP, and a degree classification as the
// grade. No Phaser here: unit-tested.

export const XP_RULES = Object.freeze({
  PART_MAX: 25,
  TIME_PAR: 110,     // s: at or under par scores full time marks (~90 s stage + entrance)
  TIME_ZERO: 240,    // s: at or over this scores nothing for time
  ACCURACY_TARGET: 0.6, // share of shots that hit something, for full marks
  MULTIPLIER: Object.freeze({ simple: 1, regular: 1.25, expert: 1.5 }),
  // Cuphead caps Simple at B+; Undergraduate caps at a 2:1.
  CAP: Object.freeze({ simple: '2:1' }),
});

// Irish/UK degree classifications, best first, with the score they need.
export const GRADES = Object.freeze([
  { key: '1st', min: 90, name: 'First Class Honours' },
  { key: '2:1', min: 75, name: 'Upper Second (2:1)' },
  { key: '2:2', min: 60, name: 'Lower Second (2:2)' },
  { key: '3rd', min: 45, name: 'Third Class' },
  { key: 'pass', min: 0, name: 'Pass' },
]);

const clamp01 = (v) => Math.min(1, Math.max(0, v));

export function gradeFor(score, difficultyKey) {
  let i = GRADES.findIndex((g) => score >= g.min);
  const cap = XP_RULES.CAP[difficultyKey];
  if (cap) i = Math.max(i, GRADES.findIndex((g) => g.key === cap));
  return GRADES[i];
}

/**
 * @param accuracy share of shots that hit something, 0..1
 * @returns {{ parts: {time, motivation, kn, accuracy}, score, xp, grade }}
 */
export function scoreRun({ seconds, motivation, motivationMax, kn, knTotal, accuracy, difficulty }) {
  const R = XP_RULES;
  const timeShare = clamp01((R.TIME_ZERO - seconds) / (R.TIME_ZERO - R.TIME_PAR));
  const parts = {
    time: Math.round(R.PART_MAX * timeShare),
    motivation: Math.round(R.PART_MAX * clamp01(motivation / motivationMax)),
    kn: knTotal ? Math.round(R.PART_MAX * clamp01(kn / knTotal)) : 0,
    accuracy: Math.round(R.PART_MAX * clamp01(accuracy / R.ACCURACY_TARGET)),
  };
  const score = parts.time + parts.motivation + parts.kn + parts.accuracy;
  const xp = Math.round(score * (R.MULTIPLIER[difficulty] ?? 1));
  return { parts, score, xp, grade: gradeFor(score, difficulty) };
}

/**
 * Accuracy (the 4th result; it replaced close calls, which were too hard to
 * get): shots or words that hit something, out of all fired. Each shot counts
 * once, however it lands. Shots that the Spam filter stops, or that fly off
 * into nothing, are misses.
 */
export class Accuracy {
  constructor() {
    this.fired = 0;
    this.hits = 0;
  }

  /** Call when J fires a shot (or a word). */
  fire(shot) {
    this.fired++;
    shot.scored = false;
  }

  /** Call when `shot` hits a target. Returns true if it counted. */
  hit(shot) {
    if (!shot || shot.scored !== false) return false;
    shot.scored = true;
    this.hits++;
    return true;
  }

  /** 0..1; 0 if nothing was fired. */
  get share() {
    return this.fired ? this.hits / this.fired : 0;
  }
}
