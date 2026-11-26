import { describe, expect, it } from 'vitest';
import { TUNING, jumpEnvelope } from '../src/config/tuning.js';

describe('tuning', () => {
  it('is frozen', () => {
    expect(Object.isFrozen(TUNING)).toBe(true);
    expect(Object.isFrozen(TUNING.STAND_SIZE)).toBe(true);
  });

  // Level design (brief §3) assumes these numbers. If this fails, the map needs regenerating.
  it('keeps the movement envelope the level is built for', () => {
    const { rise, airDistance } = jumpEnvelope();
    expect(rise).toBeCloseTo(82, 0);
    expect(airDistance).toBeCloseTo(98, 0);
    expect(rise).toBeGreaterThan(2 * TUNING.TILE);     // a platform 2 tiles up is reachable (above her head)
    expect(rise).toBeLessThan(3 * TUNING.TILE);        // 3 isn't: high platforms stack on lower ones
    expect(airDistance).toBeGreaterThan(2 * TUNING.TILE + 18); // a 2-tile hole is comfortable
    expect(airDistance).toBeLessThan(5 * TUNING.TILE - 18);    // a moving platform's 5-tile gap isn't jumpable
  });
});
