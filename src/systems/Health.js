import { Emitter } from './Emitter.js';

/**
 * Hit points, composed into any entity (§4): the player, minions and the boss.
 * Emits 'changed' (current, max), 'damaged' (amount) and 'died'. The owner
 * decides what dying means.
 */
export class Health extends Emitter {
  constructor(max, current = max) {
    super();
    this.max = max;
    this.current = Math.max(0, Math.min(max, current));
  }

  get isDead() { return this.current === 0; }
  get isFull() { return this.current === this.max; }

  /** Returns the damage actually taken. */
  damage(amount = 1) {
    if (this.isDead || amount <= 0) return 0;
    const taken = Math.min(amount, this.current);
    this.current -= taken;
    this.emit('changed', this.current, this.max);
    this.emit('damaged', taken);
    if (this.isDead) this.emit('died');
    return taken;
  }

  /** Returns the amount actually healed (0 at full health). */
  heal(amount = 1) {
    if (this.isDead || amount <= 0) return 0;
    const healed = Math.min(amount, this.max - this.current);
    if (healed === 0) return 0;
    this.current += healed;
    this.emit('changed', this.current, this.max);
    return healed;
  }
}
