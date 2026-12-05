import { describe, expect, it } from 'vitest';
import { sanitizeBindings } from '../src/input/keymap.js';
import { GameStateStore } from '../src/state/GameState.js';
import { ProgressStore } from '../src/state/Progress.js';
import { Accuracy, GRADES, gradeFor, scoreRun, XP_RULES } from '../src/systems/grading.js';

const perfect = {
  seconds: 90, motivation: 5, motivationMax: 5, kn: 5, knTotal: 5, accuracy: 0.6, difficulty: 'regular',
};

describe('scoreRun', () => {
  it('a perfect run scores 100 and a First', () => {
    const r = scoreRun(perfect);
    expect(r.score).toBe(100);
    expect(r.parts).toEqual({ time: 25, motivation: 25, kn: 25, accuracy: 25 });
    expect(r.grade.key).toBe('1st');
    expect(r.xp).toBe(125); // Bachelor x1.25
  });

  it('time scores full at par, nothing past the limit, linear between', () => {
    expect(scoreRun({ ...perfect, seconds: XP_RULES.TIME_PAR }).parts.time).toBe(25);
    expect(scoreRun({ ...perfect, seconds: XP_RULES.TIME_ZERO }).parts.time).toBe(0);
    const mid = (XP_RULES.TIME_PAR + XP_RULES.TIME_ZERO) / 2;
    expect(scoreRun({ ...perfect, seconds: mid }).parts.time).toBe(13);
  });

  it('KN spent on citations is KN not scored: a trade-off', () => {
    expect(scoreRun({ ...perfect, kn: 2 }).parts.kn).toBe(10);
    expect(scoreRun({ ...perfect, kn: 0 }).parts.kn).toBe(0);
  });

  it('accuracy scores up to the target share, then caps', () => {
    expect(scoreRun({ ...perfect, accuracy: 1 }).parts.accuracy).toBe(25);
    expect(scoreRun({ ...perfect, accuracy: 0.3 }).parts.accuracy).toBe(13);
    expect(scoreRun({ ...perfect, accuracy: 0 }).parts.accuracy).toBe(0);
  });

  it('scales XP by difficulty', () => {
    expect(scoreRun({ ...perfect, difficulty: 'simple' }).xp).toBe(100);
    expect(scoreRun({ ...perfect, difficulty: 'expert' }).xp).toBe(150);
  });
});

describe('gradeFor', () => {
  it('uses the degree classifications', () => {
    expect([95, 80, 65, 50, 10].map((s) => gradeFor(s, 'regular').key)).toEqual(['1st', '2:1', '2:2', '3rd', 'pass']);
    expect(GRADES.at(-1).min).toBe(0);
  });

  it('caps Undergraduate at a 2:1, like Cuphead caps Simple', () => {
    expect(gradeFor(100, 'simple').key).toBe('2:1');
    expect(gradeFor(50, 'simple').key).toBe('3rd');
    expect(gradeFor(100, 'expert').key).toBe('1st');
  });
});

describe('Accuracy', () => {
  it('counts each shot once, and misses as misses', () => {
    const a = new Accuracy();
    const shots = [{}, {}, {}, {}];
    shots.forEach((s) => a.fire(s));
    expect(a.hit(shots[0])).toBe(true);
    expect(a.hit(shots[0])).toBe(false); // the same shot can't count twice
    a.hit(shots[1]);
    expect(a.share).toBe(0.5);
  });

  it('a reused pooled shot counts again once fired again', () => {
    const a = new Accuracy();
    const shot = {};
    a.fire(shot);
    a.hit(shot);
    a.fire(shot);
    expect(a.hit(shot)).toBe(true);
    expect(a.share).toBe(1);
  });

  it('is 0 with nothing fired', () => {
    expect(new Accuracy().share).toBe(0);
  });
});
