import { describe, expect, it, vi } from 'vitest';
import { GameStateStore } from '../src/state/GameState.js';
import { applyContact, CONTACT } from '../src/systems/ContactHurtbox.js';
import { Health } from '../src/systems/Health.js';

const fakePlayer = (over = {}) => ({
  x: 100,
  dashing: false,
  health: new Health(5),
  hurt: vi.fn(() => true),
  slow: vi.fn(),
  ...over,
});

const setup = (over) => {
  const state = new GameStateStore();
  state.startStage(1, 5);
  state.addKN();
  state.addKN();
  return { player: fakePlayer(over), enemy: { x: 90 }, state };
};

describe('applyContact', () => {
  it('the Deadline steals KN and costs Motivation (§7)', () => {
    const { player, enemy, state } = setup();
    applyContact({ player, enemy, effects: CONTACT.deadline, state, now: 0 });
    expect(state.kn).toBe(1);
    expect(player.hurt).toHaveBeenCalledWith(1);
  });

  it('touching the supervisor costs Motivation, not KN', () => {
    const { player, enemy, state } = setup();
    applyContact({ player, enemy, effects: CONTACT.supervisor, state, now: 0 });
    expect(player.hurt).toHaveBeenCalledWith(1);
    expect(state.kn).toBe(2);
  });

  it('nobody pushes her (a shove sent her into the gaps between steps)', () => {
    for (const effects of Object.values(CONTACT)) expect(effects).not.toHaveProperty('knockback');
  });

  it('children slow to 35% for 1.4 s and never damage', () => {
    const { player, enemy, state } = setup();
    applyContact({ player, enemy, effects: CONTACT.child, state, now: 0 });
    expect(player.slow).toHaveBeenCalledWith(0.35, 1.4);
    expect(player.hurt).not.toHaveBeenCalled();
  });

  it('exams and books cost Motivation', () => {
    for (const effects of [CONTACT.exam, CONTACT.book]) {
      const { player, enemy, state } = setup();
      applyContact({ player, enemy, effects, state, now: 0 });
      expect(player.hurt).toHaveBeenCalledWith(1);
    }
  });

  it('the dash dodges every contact', () => {
    const { player, enemy, state } = setup({ dashing: true });
    expect(applyContact({ player, enemy, effects: CONTACT.deadline, state, now: 0 })).toBe(false);
    expect(state.kn).toBe(2);
  });

  it('each enemy has a cooldown so sustained contact does not drain every frame', () => {
    const { player, enemy, state } = setup();
    applyContact({ player, enemy, effects: CONTACT.deadline, state, now: 0 });
    applyContact({ player, enemy, effects: CONTACT.deadline, state, now: 0.1 });
    expect(state.kn).toBe(1);
    applyContact({ player, enemy, effects: CONTACT.deadline, state, now: 1 });
    expect(state.kn).toBe(0);
  });
});
