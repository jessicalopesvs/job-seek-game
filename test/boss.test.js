import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PanelBrain, PATTERNS, SIGNATURE } from '../src/entities/boss/PanelBrain.js';
import { Cancelled, SCENE_GONE, Sequencer } from '../src/systems/Sequencer.js';

const brain = () => new PanelBrain({ maxHp: 22, intervalStart: 2, intervalEnd: 1.3, rampTime: 26 });
const take = (b, n) => Array.from({ length: n }, () => b.next(0).entry);

describe('PanelBrain', () => {
  it('runs the opening pattern in order and loops it (§8)', () => {
    const b = brain();
    expect(take(b, 6)).toEqual([...PATTERNS.opening, PATTERNS.opening[0]]);
  });

  it('switches to pressure at 50% and restarts from its beginning', () => {
    const b = brain();
    take(b, 2);
    b.onHp(12);
    expect(b.next(0).entry).toBe('fan'); // still opening above 50%
    b.onHp(11);
    expect(take(b, 4)).toEqual(PATTERNS.pressure);
  });

  it('combined attacks fire both keys', () => {
    const b = brain();
    b.onHp(11);
    expect(b.next(0).keys).toEqual(['question', 'fan']);
  });

  it('fires General Failure once, when crossing 25%, outside the sequence', () => {
    const b = brain();
    b.onHp(11);
    b.next(0);                          // question+fan
    b.onHp(5);
    expect(b.next(0).entry).toBe(SIGNATURE);
    expect(b.next(0).entry).toBe('highSweep'); // sequence resumes where it was
    b.onHp(4);
    b.onHp(1);
    expect(take(b, 8)).not.toContain(SIGNATURE);
  });

  it('ramps the interval from 2.0 to 1.3 s over 26 s, then holds', () => {
    const b = brain();
    expect(b.interval(0)).toBeCloseTo(2.0);
    expect(b.interval(13)).toBeCloseTo(1.65);
    expect(b.interval(26)).toBeCloseTo(1.3);
    expect(b.interval(60)).toBeCloseTo(1.3);
  });
});

// A scene with just enough clock, tweens and events for the Sequencer.
function fakeScene() {
  const handlers = {};
  return {
    time: {
      delayedCall: (ms, fn) => {
        const id = setTimeout(fn, ms);
        return { remove: () => clearTimeout(id) };
      },
    },
    tweens: {
      add: (cfg) => {
        const id = setTimeout(cfg.onComplete, cfg.duration ?? 0);
        return { remove: () => clearTimeout(id) };
      },
    },
    events: { once: (e, fn) => { handlers[e] = fn; } },
    shutdown: () => handlers.shutdown?.(),
  };
}

describe('Sequencer (§11: async sequences must be cancellable)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('waits and tweens resolve', async () => {
    const seq = new Sequencer(fakeScene());
    const done = vi.fn();
    seq.wait(100).then(done);
    seq.tween({ duration: 50 }).then(done);
    await vi.advanceTimersByTimeAsync(100);
    expect(done).toHaveBeenCalledTimes(2);
  });

  it('scene shutdown rejects pending waits with SCENE_GONE and stops the loop', async () => {
    const scene = fakeScene();
    const seq = new Sequencer(scene);
    const spawned = vi.fn();
    const finished = seq.run(async () => {
      for (;;) { await seq.wait(100); spawned(); }
    });
    await vi.advanceTimersByTimeAsync(250);
    expect(spawned).toHaveBeenCalledTimes(2);
    scene.shutdown();
    await finished; // resolves: cancellation is a normal exit
    await vi.advanceTimersByTimeAsync(1000);
    expect(spawned).toHaveBeenCalledTimes(2); // nothing spawns into a dead scene
  });

  it('cancelAll rejects with its reason', async () => {
    const seq = new Sequencer(fakeScene());
    const reason = new Cancelled('defeated');
    const p = seq.wait(1000);
    seq.cancelAll(reason);
    await expect(p).rejects.toBe(reason);
  });

  it('run() rethrows real errors', async () => {
    const seq = new Sequencer(fakeScene());
    await expect(seq.run(async () => { throw new Error('bug'); })).rejects.toThrow('bug');
    await expect(seq.run(async () => { throw SCENE_GONE; })).resolves.toBeUndefined();
  });
});
