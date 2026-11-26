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
    expect(rise).toBeCloseTo(46, 0);
    expect(airDistance).toBeCloseTo(73, 0);
    expect(rise).toBeLessThan(2 * TUNING.TILE);        // no step taller than 1 tile is reachable-safe
    expect(airDistance).toBeGreaterThan(TUNING.TILE);  // 1-tile gaps are comfortable
    expect(airDistance).toBeLessThan(2.5 * TUNING.TILE);
  });
});
