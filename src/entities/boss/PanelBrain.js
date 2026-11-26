// What the Thesis Panel does next (§8). No Phaser: unit-tested.
// Patterns are fixed, never random: a sequence the player can learn. A key
// joined with '+' is a combined attack (both fire together).
//
// Each examiner has its own attacks (playtest, Cuphead-style):
//   supervisor  exclaimHigh / exclaimLow  "!" volley along a lane (crouch / jump)
//               exclaimSlam               big "!" lands where you stood
//   internal    questionFan               small "?"s rain down-left
//   external    bigQuestion               big "?" follows you; answer it with speech

export const PATTERNS = Object.freeze({
  opening: Object.freeze(['exclaimHigh', 'questionFan', 'exclaimLow', 'bigQuestion', 'exclaimSlam']),
  pressure: Object.freeze(['exclaimHigh+questionFan', 'bigQuestion', 'exclaimLow+questionFan', 'exclaimSlam']),
});

export const SIGNATURE = 'generalFailure';

export class PanelBrain {
  /** signatureAt null = no signature move (Simple difficulty). */
  constructor({ maxHp, intervalStart, intervalEnd, rampTime, pressureAt = 0.5, signatureAt = 0.25,
    patterns = PATTERNS, signature = SIGNATURE }) {
    Object.assign(this, {
      maxHp, intervalStart, intervalEnd, rampTime, pressureAt, signatureAt, patterns, signature,
    });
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
    if (this.signatureAt !== null && !this.signatureDone && current <= this.maxHp * this.signatureAt) {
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
      return { entry: this.signature, keys: [this.signature], interval };
    }
    const list = this.patterns[this.phase];
    const entry = list[this.index % list.length];
    this.index++;
    return { entry, keys: entry.split('+'), interval };
  }
}
