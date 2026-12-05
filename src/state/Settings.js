// Player settings, saved between visits (M8).
import { DEFAULT_DIFFICULTY, DIFFICULTIES } from '../config/difficulty.js';
import { DEFAULT_BINDINGS, sanitizeBindings } from '../input/keymap.js';
import { Emitter } from '../systems/Emitter.js';
import { browserStorage, readJSON, writeJSON } from './storage.js';

export const SETTINGS_KEY = 'help-jessica:settings';

export const DEFAULT_SETTINGS = Object.freeze({
  musicVolume: 0.8,
  sfxVolume: 0.8,
  themedLabels: true,
  difficulty: DEFAULT_DIFFICULTY,
  bindings: DEFAULT_BINDINGS,
});

const volume = (v, fallback) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : fallback);

/** Emits 'changed' (key, value). */
export class SettingsStore extends Emitter {
  constructor(storage = browserStorage()) {
    super();
    this.storage = storage;
    this.values = this.load();
  }

  load() {
    const saved = readJSON(this.storage, SETTINGS_KEY) ?? {};
    const d = DEFAULT_SETTINGS;
    return {
      musicVolume: volume(saved.musicVolume, d.musicVolume),
      sfxVolume: volume(saved.sfxVolume, d.sfxVolume),
      themedLabels: typeof saved.themedLabels === 'boolean' ? saved.themedLabels : d.themedLabels,
      difficulty: saved.difficulty in DIFFICULTIES ? saved.difficulty : d.difficulty,
      bindings: sanitizeBindings(saved.bindings),
    };
  }

  get(key) {
    return this.values[key];
  }

  set(key, value) {
    this.values[key] = value;
    writeJSON(this.storage, SETTINGS_KEY, this.values);
    this.emit('changed', key, value);
  }

  resetBindings() {
    this.set('bindings', sanitizeBindings(null));
  }
}

export const Settings = new SettingsStore();
