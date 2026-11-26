import { describe, expect, it, vi } from 'vitest';
import { GameStateStore } from '../src/state/GameState.js';
import { EVENTS } from '../src/state/events.js';
import { Emitter } from '../src/systems/Emitter.js';
import { Health } from '../src/systems/Health.js';
import { BURNED_OUT, labelsFor } from '../src/ui/labels.js';

describe('Emitter', () => {
  it('calls, removes and fires once', () => {
    const e = new Emitter();
    const a = vi.fn();
    const b = vi.fn();
    e.on('x', a).once('x', b);
    e.emit('x', 1);
    e.emit('x', 2);
    expect(a).toHaveBeenCalledTimes(2);
    expect(b).toHaveBeenCalledOnce();
    e.off('x', a);
    e.emit('x', 3);
    expect(a).toHaveBeenCalledTimes(2);
  });
});

describe('Health', () => {
  it('clamps damage and dies exactly once', () => {
    const h = new Health(5, 2);
    const died = vi.fn();
    h.on('died', died);
    expect(h.damage(3)).toBe(2);
    expect(h.current).toBe(0);
    expect(h.damage(1)).toBe(0);
    expect(died).toHaveBeenCalledOnce();
  });

  it('emits changed and damaged', () => {
    const h = new Health(5);
    const changed = vi.fn();
    const damaged = vi.fn();
    h.on('changed', changed).on('damaged', damaged);
    h.damage(1);
    expect(changed).toHaveBeenCalledWith(4, 5);
    expect(damaged).toHaveBeenCalledWith(1);
  });

  it('heals nothing at full, which keeps a text from home in the scene (§4)', () => {
    const h = new Health(5);
    const changed = vi.fn();
    h.on('changed', changed);
    expect(h.heal(1)).toBe(0);
    expect(changed).not.toHaveBeenCalled();
    h.damage(2);
    expect(h.heal(1)).toBe(1);
    expect(h.current).toBe(4);
  });

  it('cannot be healed once dead', () => {
    const h = new Health(5, 1);
    h.damage(1);
    expect(h.heal(1)).toBe(0);
  });
});

describe('GameState', () => {
  it('collects and loses KN, and announces it', () => {
    const s = new GameStateStore();
    const kn = vi.fn();
    s.bus.on(EVENTS.KN, kn);
    s.startStage(1, 5);
    s.addKN();
    s.addKN();
    expect(s.stealKN()).toBe(1);
    expect(s.stealKN(5)).toBe(1);
    expect(s.stealKN()).toBe(0);
    expect(s.kn).toBe(0);
    expect(kn).toHaveBeenLastCalledWith(0, 5);
  });

  it('never counts past the stage total', () => {
    const s = new GameStateStore();
    s.startStage(1, 1);
    s.addKN();
    s.addKN();
    expect(s.kn).toBe(1);
  });

  it('retry resets KN and Motivation on purpose', () => {
    const s = new GameStateStore();
    s.startStage(1, 5);
    s.addKN();
    s.setMotivation(1, 5);
    s.resetForRetry();
    expect(s.snapshot()).toMatchObject({ kn: 0, motivation: 5, knTotal: 5, stage: 1 });
  });
});

describe('labels', () => {
  it('switches between themed and neutral', () => {
    expect(labelsFor(true).retry).toBe('Resubmit Application');
    expect(labelsFor(false).retry).toBe('Retry');
    expect(labelsFor(true).motivation).not.toBe(labelsFor(false).motivation);
  });

  it('keeps BURNED OUT fixed', () => {
    expect(BURNED_OUT).toBe('BURNED OUT');
  });
});
