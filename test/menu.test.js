import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_BINDINGS, keyLabel, remap, sanitizeBindings } from '../src/input/keymap.js';
import { STAGE_SCENES, GameStateStore } from '../src/state/GameState.js';
import { PROGRESS_KEY, ProgressStore } from '../src/state/Progress.js';
import { SETTINGS_KEY, SettingsStore } from '../src/state/Settings.js';
import { labelsFor } from '../src/ui/labels.js';

const fakeStorage = (data = {}) => ({
  data,
  getItem(k) { return k in this.data ? this.data[k] : null; },
  setItem(k, v) { this.data[k] = v; },
});

describe('Settings', () => {
  it('starts from defaults when nothing is saved', () => {
    const s = new SettingsStore(fakeStorage());
    expect(s.get('musicVolume')).toBe(0.8);
    expect(s.get('themedLabels')).toBe(true);
    expect(s.get('bindings')).toEqual(sanitizeBindings(null));
  });

  it('saves and reloads', () => {
    const storage = fakeStorage();
    const a = new SettingsStore(storage);
    a.set('sfxVolume', 0.3);
    a.set('themedLabels', false);
    const b = new SettingsStore(storage);
    expect(b.get('sfxVolume')).toBe(0.3);
    expect(b.get('themedLabels')).toBe(false);
  });

  it('survives a corrupt or hostile saved value', () => {
    expect(new SettingsStore(fakeStorage({ [SETTINGS_KEY]: '{not json' })).get('musicVolume')).toBe(0.8);
    const s = new SettingsStore(fakeStorage({
      [SETTINGS_KEY]: JSON.stringify({ musicVolume: 7, themedLabels: 'yes', bindings: { jump: [], fire: ['K'] } }),
    }));
    expect(s.get('musicVolume')).toBe(0.8);
    expect(s.get('themedLabels')).toBe(true);
    expect(s.get('bindings').jump).toEqual(['SPACE']); // empty list repaired
    expect(s.get('bindings').fire).toEqual(['K']);     // valid remap kept
  });

  it('works with no storage at all', () => {
    const s = new SettingsStore(null);
    s.set('musicVolume', 0.5);
    expect(s.get('musicVolume')).toBe(0.5);
  });

  it('announces changes', () => {
    const s = new SettingsStore(fakeStorage());
    const fn = vi.fn();
    s.on('changed', fn);
    s.set('themedLabels', false);
    expect(fn).toHaveBeenCalledWith('themedLabels', false);
  });
});

describe('remap', () => {
  const b = sanitizeBindings(null);

  it('moves a saved old Shift dash to the new default (L), keeps real remaps', () => {
    expect(sanitizeBindings({ dash: ['SHIFT'] }).dash).toEqual(['L']);
    expect(sanitizeBindings({ dash: ['Q'] }).dash).toEqual(['Q']);
  });

  it('replaces the main key and keeps the arrow alternative', () => {
    const r = remap(b, 'left', 'Q');
    expect(r.ok).toBe(true);
    expect(r.bindings.left).toEqual(['Q', 'LEFT']);
    expect(b.left).toEqual(['A', 'LEFT']); // input untouched
  });

  it('refuses a key another action uses', () => {
    expect(remap(b, 'fire', 'SPACE')).toEqual({ ok: false, reason: 'taken', by: 'jump' });
  });

  it('refuses keys the game reserves', () => {
    for (const k of ['ESC', 'P', 'ENTER', 'M']) expect(remap(b, 'fire', k).reason).toBe('reserved');
  });

  it('allows rebinding an action to its own alternative', () => {
    expect(remap(b, 'left', 'LEFT').bindings.left).toEqual(['LEFT']);
  });

  it('labels keys readably', () => {
    expect(keyLabel('LEFT')).toBe('←');
    expect(keyLabel('J')).toBe('J');
    expect(Object.keys(DEFAULT_BINDINGS)).toHaveLength(8);
  });
});

describe('Progress', () => {
  it('unlocks the next stage and keeps the best KN', () => {
    const storage = fakeStorage();
    const p = new ProgressStore(storage);
    expect(p.unlocked).toBe(1);
    p.recordClear(1, 3);
    p.recordClear(1, 1);
    const q = new ProgressStore(storage);
    expect(q.unlocked).toBe(2);
    expect(q.best(1)).toBe(3);
  });

  it('ignores a corrupt save', () => {
    const p = new ProgressStore(fakeStorage({ [PROGRESS_KEY]: '[]oops' }));
    expect(p.unlocked).toBe(1);
    expect(p.best(1)).toBeUndefined();
  });
});

describe('menu labels and stage scenes', () => {
  it('themes the new menu words too', () => {
    expect(labelsFor(true).start).toBe('Start Application');
    expect(labelsFor(false).start).toBe('Start');
    expect(labelsFor(true).paused).not.toBe(labelsFor(false).paused);
  });

  it('knows which scene plays the current stage', () => {
    const s = new GameStateStore();
    expect(s.sceneKey).toBe(STAGE_SCENES[1]);
  });
});
