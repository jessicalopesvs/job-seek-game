// What the Thesis Panel does next (§8). No Phaser: unit-tested.
// Patterns are fixed, never random: a sequence the player can learn. A key
// joined with '+' is a combined attack (both fire together).

export const PATTERNS = Object.freeze({
  opening: Object.freeze(['question', 'highSweep', 'fan', 'lowSweep', 'revision']),
  pressure: Object.freeze(['question+fan', 'highSweep', 'lowSweep', 'revision']),
});

export const SIGNATURE = 'generalFailure';

export class PanelBrain {
  constructor({ maxHp, intervalStart, intervalEnd, rampTime, pressureAt = 0.5, signatureAt = 0.25,
    patterns = PATTERNS }) {
    Object.assign(this, { maxHp, intervalStart, intervalEnd, rampTime, pressureAt, signatureAt, patterns });
    this.phase = 'opening';
    this.index = 0;
    this.signaturePending = false;
    this.signatureDone = false;
  }

  /** Call whenever HP changes. */
  onHp(current) {
    if (this.phase === 'opening' && current <= this.maxHp * this.pressureAt) {
      this.phase = 'pressure';
      this.index = 0; // the new pattern starts from its beginning, so the turn reads
    }
    if (!this.signatureDone && current <= this.maxHp * this.signatureAt) {
      this.signatureDone = true;
      this.signaturePending = true;
    }
  }

  /** Seconds between attacks, ramping over the first rampTime seconds of the fight. */
  interval(elapsed) {
    const t = Math.min(1, Math.max(0, elapsed / this.rampTime));
    return this.intervalStart + (this.intervalEnd - this.intervalStart) * t;
  }

  /** The next attack: { entry, keys, interval }. */
  next(elapsed) {
    const interval = this.interval(elapsed);
    if (this.signaturePending) {
      this.signaturePending = false; // fires once, outside the sequence
      return { entry: SIGNATURE, keys: [SIGNATURE], interval };
    }
    const list = this.patterns[this.phase];
    const entry = list[this.index % list.length];
    this.index++;
    return { entry, keys: entry.split('+'), interval };
  }
}
