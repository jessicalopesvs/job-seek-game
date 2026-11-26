import { TUNING } from '../src/config/tuning.js';
import { describe, expect, it } from 'vitest';
import { TUNING as T } from '../src/config/tuning.js';
import { aimName, aimVector, bodyFor, selectAnimation } from '../src/entities/playerLogic.js';

describe('bodyFor', () => {
  it('keeps the feet on the feet line standing and crouched', () => {
    for (const crouching of [false, true]) {
      const b = bodyFor(crouching);
      expect(b.offsetY + b.h).toBe(T.FEET_Y);
      expect(b.offsetX * 2 + b.w).toBe(T.FRAME.w);
    }
  });

  it('uses the calibrated sizes', () => {
    expect(bodyFor(false)).toMatchObject({ w: 18, h: 48 }); // head included
    expect(bodyFor(true)).toMatchObject({ w: 18, h: 30 });  // her crouched head included
  });

  it('lets a crouch duck the high lane, and the high lane hit her standing', () => {
    const shotHalf = 5; // a 10 px shot
    expect(TUNING.BOSS.LANE_HIGH - shotHalf).toBeGreaterThan(bodyFor(true).h);
    expect(TUNING.BOSS.LANE_HIGH + shotHalf).toBeLessThan(bodyFor(false).h + shotHalf * 2);
  });
});

describe('aimVector', () => {
  const base = { facing: 1, up: false, down: false, grounded: true, crouching: false };
  const len = ({ x, y }) => Math.hypot(x, y);

  it('fires straight by default', () => {
    expect(aimVector(base)).toEqual({ x: 1, y: 0 });
  });

  it('crouching forces a straight shot', () => {
    expect(aimVector({ ...base, crouching: true, up: true })).toEqual({ x: 1, y: 0 });
  });

  it('aims diagonally up on the ground and in the air', () => {
    for (const grounded of [true, false]) {
      const v = aimVector({ ...base, grounded, up: true });
      expect(v.x).toBeGreaterThan(0);
      expect(v.y).toBeLessThan(0);
      expect(len(v)).toBeCloseTo(1);
    }
  });

  it('aims diagonally down only in the air', () => {
    expect(aimVector({ ...base, down: true })).toEqual({ x: 1, y: 0 });
    const v = aimVector({ ...base, grounded: false, down: true });
    expect(v.y).toBeGreaterThan(0);
    expect(len(v)).toBeCloseTo(1);
  });

  it('follows facing', () => {
    expect(aimVector({ ...base, facing: -1 }).x).toBe(-1);
    expect(aimVector({ ...base, facing: -1, up: true }).x).toBeLessThan(0);
  });
});

describe('aimName', () => {
  it('names the shot direction', () => {
    expect(aimName({ x: 1, y: 0 })).toBe('straight');
    expect(aimName({ x: 0.7, y: -0.7 })).toBe('up');
    expect(aimName({ x: 0.7, y: 0.7 })).toBe('down');
  });
});

describe('selectAnimation', () => {
  const base = { hitPoseTimer: 0, dashing: false, grounded: true, crouching: false, vx: 0 };

  it('holds the hit pose over everything', () => {
    for (const s of [{ vx: 120 }, { grounded: false }, { dashing: true }, { crouching: true }]) {
      expect(selectAnimation({ ...base, ...s, hitPoseTimer: 0.1 })).toBeNull();
    }
  });

  it('picks by priority: dash, jump, crouch, run, idle', () => {
    expect(selectAnimation({ ...base, dashing: true, grounded: false })).toBe('dash');
    expect(selectAnimation({ ...base, grounded: false, vx: 120 })).toBe('jump');
    expect(selectAnimation({ ...base, crouching: true })).toBe('crouch');
    expect(selectAnimation({ ...base, crouching: true, vx: 54 })).toBe('crouch_walk');
    expect(selectAnimation({ ...base, vx: -120 })).toBe('run');
    expect(selectAnimation(base)).toBe('idle');
  });

  it('shows the shooting pose for the aim', () => {
    const shoot = { ...base, shooting: true };
    expect(selectAnimation(shoot)).toBe('shoot_horizontal');
    expect(selectAnimation({ ...shoot, vx: 120 })).toBe('shoot_run');
    expect(selectAnimation({ ...shoot, aim: 'up' })).toBe('shoot_up');
    expect(selectAnimation({ ...shoot, crouching: true })).toBe('crouch'); // holds the crouch: no jump per shot
    expect(selectAnimation({ ...shoot, grounded: false, aim: 'down' })).toBe('shoot_down');
    expect(selectAnimation({ ...shoot, grounded: false })).toBe('jump');
  });

  it('leaves the death animation alone', () => {
    expect(selectAnimation({ ...base, dead: true, vx: 120 })).toBeNull();
  });
});
