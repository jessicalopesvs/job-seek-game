import { describe, expect, it } from 'vitest';
import { shotHitsWall, solidAt, solidBetween } from '../src/level/solid.js';

// A fake ground layer: 32 px tiles, a wall in column 3 (x 96..127).
const layer = {
  getTileAtWorldXY: (x) => (Math.floor(x / 32) === 3 ? { collides: true } : null),
};

describe('solid ground for shots', () => {
  it('finds the wall', () => {
    expect(solidAt(layer, 100, 10)).toBe(true);
    expect(solidAt(layer, 90, 10)).toBe(false);
    expect(solidAt(null, 100, 10)).toBe(false);
  });

  it('a muzzle past the wall face is blocked from her centre', () => {
    expect(solidBetween(layer, 85, 10, 110, 10)).toBe(true); // pressed against the step
    expect(solidBetween(layer, 40, 10, 64, 10)).toBe(false); // open air
  });

  it('samples finely enough not to skip a tile', () => {
    expect(solidBetween(layer, 0, 0, 300, 0)).toBe(true);
  });
});

describe('a shot running into a wall', () => {
  // A step: solid from y 256 down, x 384 on (columns 12+).
  const step = { getTileAtWorldXY: (x, y) => (x >= 384 && y >= 256 ? { collides: true } : null) };
  const shoot = (y) => shotHitsWall(step, 360, y, 400, y, 12, 10);

  it('stops a shot grazing the top of a step (centre above, the rest in it)', () => {
    expect(shoot(253)).toBe(true);
  });

  it('lets one clearly above it fly on', () => {
    expect(shoot(248)).toBe(false);
  });

  it('stops a shot fired from inside the wall', () => {
    expect(shotHitsWall(step, 380, 270, 390, 270, 12, 10)).toBe(true);
  });

  it('needs a layer', () => {
    expect(shotHitsWall(null, 360, 253, 400, 253, 12, 10)).toBe(false);
  });
});
