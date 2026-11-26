import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PanelBrain, PATTERNS, SIGNATURE } from '../src/entities/boss/PanelBrain.js';
import { Cancelled, SCENE_GONE, Sequencer } from '../src/systems/Sequencer.js';
import { JOB_TITLES, jobAt } from '../src/entities/boss/swarmPatterns.js';
import { bossMusicRate } from '../src/audio/tempo.js';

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
    expect(b.next(0).entry).toBe('exclaimLow'); // still opening above 50%
    b.onHp(11);
    expect(take(b, 4)).toEqual(PATTERNS.pressure);
  });

  it('combined attacks fire both keys', () => {
    const b = brain();
    b.onHp(11);
    expect(b.next(0).keys).toEqual(['exclaimHigh', 'questionFan']);
  });

  it('fires General Failure once, when crossing 25%, outside the sequence', () => {
    const b = brain();
    b.onHp(11);
    b.next(0);                          // exclaimHigh+questionFan
    b.onHp(5);
    expect(b.next(0).entry).toBe(SIGNATURE);
    expect(b.next(0).entry).toBe('bigQuestion'); // sequence resumes where it was
    b.onHp(4);
    b.onHp(1);
    expect(take(b, 8)).not.toContain(SIGNATURE);
  });

  it('skips the signature when there is none (Simple)', () => {
    const b = new PanelBrain({ maxHp: 16, intervalStart: 2.4, intervalEnd: 1.8, rampTime: 26, signatureAt: null });
    for (let hp = 15; hp >= 1; hp--) b.onHp(hp);
    expect(take(b, 10)).not.toContain(SIGNATURE);
  });

  it('every examiner has an attack', () => {
    const all = [...PATTERNS.opening, ...PATTERNS.pressure].flatMap((e) => e.split('+'));
    for (const key of ['exclaimHigh', 'exclaimLow', 'exclaimSlam', 'questionFan', 'bigQuestion']) {
      expect(all).toContain(key);
    }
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

describe('Rejection Email Swarm postings', () => {
  it('shows a different posting after every application', () => {
    for (let n = 0; n < 50; n++) {
      const a = jobAt(n);
      const b = jobAt(n + 1);
      expect(`${a.title}|${a.company}`).not.toBe(`${b.title}|${b.company}`);
    }
  });
  it('goes through every job title', () => {
    const seen = new Set(Array.from({ length: JOB_TITLES.length }, (_, n) => jobAt(n).title));
    expect(seen.size).toBe(JOB_TITLES.length);
  });
});

describe('boss music tempo', () => {
  const rates = [1.08, 1.14, 1.22];
  it('speeds the track up a step at a time as the bar empties', () => {
    expect(bossMusicRate(30, 30, rates)).toBe(1.08); // the entrance
    expect(bossMusicRate(21, 30, rates)).toBe(1.08);
    expect(bossMusicRate(19, 30, rates)).toBe(1.14); // past a third
    expect(bossMusicRate(9, 30, rates)).toBe(1.22);  // past two thirds
    expect(bossMusicRate(0, 30, rates)).toBe(1.22);  // never past the last step
  });
});
