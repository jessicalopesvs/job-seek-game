import { describe, expect, it, vi } from 'vitest';
import { TUNING } from '../src/config/tuning.js';
import { attackAt, FLIGHT_ATTACKS, ROUNDS, roundHp, wallRows } from '../src/entities/boss/flightPatterns.js';
import { applyContact, applyHazard, CONTACT } from '../src/systems/ContactHurtbox.js';
import { Health } from '../src/systems/Health.js';

const S = TUNING.STAGE3;

describe('Stage 3 plays like the others: Motivation and Caffeine', () => {
  const player = (over = {}) => ({
    x: 0, dashing: false, health: new Health(5), hurt: vi.fn(() => true), knockback: vi.fn(), ...over,
  });

  it('a question bubble costs Motivation, like any hit', () => {
    const p = player();
    expect(applyHazard(p)).toBe(true);
    expect(p.hurt).toHaveBeenCalledWith(1);
  });

  it('every Stage 3 minion hurts on contact', () => {
    for (const key of ['pandas', 'cloudTimeout', 'overfitBot', 'numpy']) {
      const p = player();
      applyContact({ player: p, enemy: { x: 10 }, effects: CONTACT[key], state: {}, now: 0 });
      expect(p.hurt).toHaveBeenCalledWith(1);
    }
  });

  it('the numpy cube also pushes back', () => {
    const p = player();
    applyContact({ player: p, enemy: { x: 10 }, effects: CONTACT.numpy, state: {}, now: 0 });
    expect(p.knockback).toHaveBeenCalled();
  });

  it('the dash dodges it', () => {
    const p = player({ dashing: true });
    expect(applyHazard(p)).toBe(false);
    expect(p.hurt).not.toHaveBeenCalled();
  });
});

describe('the Interview Flight', () => {
  it('meets the panel one at a time: recruiter, tech lead, manager', () => {
    expect(ROUNDS.map((r) => r.role)).toEqual(['recruiter', 'techLead', 'manager']);
  });

  it('only uses attacks it has, and every round takes turns between its own', () => {
    for (const r of ROUNDS) for (const a of r.attacks) expect(FLIGHT_ATTACKS).toContain(a);
    const r = ROUNDS[1];
    expect([0, 1, 2, 3].map((n) => attackAt(r, n))).toEqual(['bigO', 'brackets', 'bigO', 'brackets']);
  });

  it('splits the impression into rounds that add up to the whole', () => {
    for (const total of [11, 22, 33, 45]) {
      const hps = roundHp(total);
      expect(hps.reduce((a, b) => a + b, 0)).toBe(total);
      expect(hps.every((h) => h >= 1)).toBe(true);
    }
  });

  it('always leaves a gap in the wall of O(n²), inside it', () => {
    for (let gapAt = -3; gapAt < 12; gapAt++) {
      const rows = wallRows(8, gapAt, 2);
      expect(rows.length).toBe(6);
      const gap = [...Array(8).keys()].filter((i) => !rows.includes(i));
      expect(gap[1] - gap[0]).toBe(1);
    }
  });
});
