import { describe, expect, it, vi } from 'vitest';
import { PanelBrain } from '../src/entities/boss/PanelBrain.js';
import { replyDue, SWARM_FORMATIONS, SWARM_PATTERNS, SWARM_SIGNATURE } from '../src/entities/boss/swarmPatterns.js';
import { readFileSync } from 'node:fs';
import { groundSurfaceRow, parseLevel, platformRowAt } from '../src/level/parseLevel.js';
import { STAGE2_SPAWNS, STAGE3_SPAWNS } from '../src/level/spawns.js';
import { FLYERS } from '../src/level/validateLevel.js';
import { GameStateStore } from '../src/state/GameState.js';
import { applyContact, applyHazard, CONTACT } from '../src/systems/ContactHurtbox.js';
import { Health } from '../src/systems/Health.js';

const player = (over = {}) => ({
  x: 0, dashing: false, health: new Health(5), hurt: vi.fn(() => true),
  knockback: vi.fn(), slow: vi.fn(), jam: vi.fn(), ...over,
});

describe('Stage 2 takes your shot', () => {
  it('a Loading spinner jams fire, no damage', () => {
    const p = player();
    applyContact({ player: p, enemy: { x: 0 }, effects: CONTACT.spinner, state: new GameStateStore(), now: 0 });
    expect(p.jam).toHaveBeenCalledWith(1.5);
    expect(p.hurt).not.toHaveBeenCalled();
  });

  it('the people (scammer, recruiter) and the bot cost Motivation; nobody here pushes', () => {
    const types = ['spamFilter', 'spinner', 'ghost', 'autoReply', 'scam'];
    const harmful = types.filter((t) => CONTACT[t]?.damage);
    expect(harmful.sort()).toEqual(['autoReply', 'ghost', 'scam']);
    expect(types.filter((t) => CONTACT[t]?.knockback)).toEqual([]);
    expect(CONTACT.spamFilter).toBeUndefined(); // it only blocks bullets
  });

  it('hazards default to 1 damage; a "thank you" letter jams instead', () => {
    const a = player();
    expect(applyHazard(a)).toBe(true);
    expect(a.hurt).toHaveBeenCalledWith(1);
    const b = player();
    expect(applyHazard(b, { jam: 1.5 })).toBe(true);
    expect(b.jam).toHaveBeenCalledWith(1.5);
    expect(b.hurt).not.toHaveBeenCalled();
  });

  it('the dash dodges hazards too', () => {
    const p = player({ dashing: true });
    expect(applyHazard(p)).toBe(false);
    expect(p.hurt).not.toHaveBeenCalled();
  });

  it.each([['stage2', STAGE2_SPAWNS], ['stage3', STAGE3_SPAWNS]])('%s walkers patrol flat ground only: none walks into a gap or up a step', (name, spawns) => {
    const level = parseLevel(readFileSync(new URL(`../public/levels/${name}.txt`, import.meta.url), 'utf8'));
    for (const e of spawns.enemies.filter((q) => q.range && !FLYERS.has(q.type))) {
      const rows = new Set();
      const at = (c) => (e.onPlatform ? platformRowAt(level, c) : groundSurfaceRow(level, c));
      for (let c = e.range[0]; c <= e.range[1]; c++) rows.add(at(c));
      expect([...rows], `${e.type} at col ${e.col}`).toEqual([at(e.col)]);
    }
  });

  it('places every minion type in the stage', () => {
    const placed = new Set(STAGE2_SPAWNS.enemies.map((e) => e.type));
    for (const t of ['spamFilter', 'spinner', 'ghost', 'autoReply', 'scam']) expect(placed.has(t)).toBe(true);
  });
});

describe('the Rejection Email Swarm', () => {
  it('only uses formations it has', () => {
    const keys = [...SWARM_PATTERNS.opening, ...SWARM_PATTERNS.pressure].flatMap((e) => e.split('+'));
    for (const k of keys) expect(SWARM_FORMATIONS).toContain(k);
  });

  it('plays its patterns in order and its own signature once', () => {
    const b = new PanelBrain({
      maxHp: 22, intervalStart: 2, intervalEnd: 1.3, rampTime: 26,
      patterns: SWARM_PATTERNS, signature: SWARM_SIGNATURE,
    });
    expect(Array.from({ length: 5 }, () => b.next(0).entry)).toEqual([...SWARM_PATTERNS.opening]);
    b.onHp(11);
    expect(b.next(0).keys).toEqual(['lineHigh', 'autoReply']);
    b.onHp(5);
    expect(b.next(0).entry).toBe('regret');
    b.onHp(1);
    expect(Array.from({ length: 8 }, () => b.next(0).entry)).not.toContain('regret');
  });

  it('answers every few applications, and on its own if you stop', () => {
    const rule = { every: 4, idle: 3.5 };
    expect(replyDue({ ...rule, pending: 3, sinceLast: 1 })).toBe(false);
    expect(replyDue({ ...rule, pending: 4, sinceLast: 0 })).toBe(true);   // you applied: it answers
    expect(replyDue({ ...rule, pending: 0, sinceLast: 3.5 })).toBe(true); // rejections come anyway
  });
});
