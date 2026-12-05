import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, DIFFICULTY_ORDER, difficulty, stepDifficulty } from '../src/config/difficulty.js';
import { TUNING } from '../src/config/tuning.js';
import { SETTINGS_KEY, SettingsStore } from '../src/state/Settings.js';
import { labelsFor } from '../src/ui/labels.js';

describe('difficulty', () => {
  it('Regular is the brief (§8)', () => {
    const r = DIFFICULTIES.regular;
    expect(r.hp).toBe(TUNING.BOSS.HP);
    expect([r.intervalStart, r.intervalEnd]).toEqual([2.0, 1.3]);
    expect(r.signatureAt).toBe(0.25);
  });

  it('gets harder from Simple to Expert', () => {
    const [s, r, e] = DIFFICULTY_ORDER.map((k) => DIFFICULTIES[k]);
    expect(s.hp).toBeLessThan(r.hp);
    expect(r.hp).toBeLessThan(e.hp);
    expect(s.intervalEnd).toBeGreaterThan(r.intervalEnd);
    expect(r.intervalEnd).toBeGreaterThan(e.intervalEnd);
    expect(s.telegraph).toBeGreaterThan(e.telegraph);
    expect(s.signatureAt).toBeNull(); // no General Failure on Simple
  });

  it('steps and clamps', () => {
    expect(stepDifficulty('regular', 1)).toBe('expert');
    expect(stepDifficulty('expert', 1)).toBe('expert');
    expect(stepDifficulty('simple', -1)).toBe('simple');
    expect(difficulty('nonsense')).toBe(DIFFICULTIES.regular);
  });

  it('is a saved setting, repaired if invalid', () => {
    const store = { data: { [SETTINGS_KEY]: JSON.stringify({ difficulty: 'nightmare' }) }, getItem(k) { return this.data[k]; }, setItem(k, v) { this.data[k] = v; } };
    expect(new SettingsStore(store).get('difficulty')).toBe('regular');
    const s = new SettingsStore(store);
    s.set('difficulty', 'expert');
    expect(new SettingsStore(store).get('difficulty')).toBe('expert');
  });

  it('has themed names', () => {
    expect(DIFFICULTY_ORDER.map((k) => labelsFor(true)[k])).toEqual(['Undergraduate', 'Bachelor', "Master's"]);
    expect(DIFFICULTY_ORDER.map((k) => labelsFor(false)[k])).toEqual(['Simple', 'Regular', 'Expert']);
  });
});
