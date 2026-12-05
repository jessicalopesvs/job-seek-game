// Which stages are unlocked and the best KN per stage, saved between visits.
import { browserStorage, readJSON, writeJSON } from './storage.js';

export const PROGRESS_KEY = 'help-jessica:progress';

export class ProgressStore {
  constructor(storage = browserStorage()) {
    this.storage = storage;
    const saved = readJSON(storage, PROGRESS_KEY) ?? {};
    this.unlocked = Number.isInteger(saved.unlocked) && saved.unlocked >= 1 ? saved.unlocked : 1;
    this.bestKN = saved.bestKN && typeof saved.bestKN === 'object' ? { ...saved.bestKN } : {};
    this.xp = Number.isFinite(saved.xp) && saved.xp >= 0 ? saved.xp : 0;
    this.bestGrade = saved.bestGrade && typeof saved.bestGrade === 'object' ? { ...saved.bestGrade } : {};
    this.started = saved.started === true;           // picked a degree on the first start
    this.tutorialSeen = saved.tutorialSeen === true; // saw the How to play card
  }

  /** The first start: the degree is picked (only asked once). */
  markStarted() {
    this.started = true;
    this.save();
  }

  markTutorialSeen() {
    this.tutorialSeen = true;
    this.save();
  }

  /** Adds a run's XP and keeps the best grade (by score) per stage. Returns the new total. */
  addResult(stage, { xp, score, grade }) {
    this.xp += xp;
    const prev = this.bestGrade[stage];
    if (!prev || score > prev.score) this.bestGrade[stage] = { score, key: grade.key, name: grade.name };
    this.save();
    return this.xp;
  }

  save() {
    writeJSON(this.storage, PROGRESS_KEY, {
      unlocked: this.unlocked, bestKN: this.bestKN, xp: this.xp, bestGrade: this.bestGrade,
      started: this.started, tutorialSeen: this.tutorialSeen,
    });
  }

  /** Records an APPROVED stage: keeps the best KN and unlocks the next stage. */
  recordClear(stage, kn) {
    this.bestKN[stage] = Math.max(this.bestKN[stage] ?? 0, kn);
    this.unlocked = Math.max(this.unlocked, stage + 1);
    this.save();
  }

  best(stage) {
    return this.bestKN[stage];
  }
}

export const Progress = new ProgressStore();
