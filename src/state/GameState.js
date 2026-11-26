// Run state that survives scene restarts (§4): the JS equivalent of the
// original build's autoload. One instance, exported.
import { TUNING } from '../config/tuning.js';
import { Emitter } from '../systems/Emitter.js';
import { EVENTS } from './events.js';

import { stageById, STAGES } from '../stages/registry.js';

// Stage number -> the scene that plays it.
export const STAGE_SCENES = Object.freeze(Object.fromEntries(STAGES.map((s) => [s.id, s.key])));

export class GameStateStore {
  constructor() {
    this.bus = new Emitter(); // shared by gameplay scenes and the HUD
    this.reset();
  }

  reset() {
    this.stage = 1;
    this.kn = 0;
    this.knTotal = 0;
    this.motivation = TUNING.MOTIVATION_MAX;
    this.motivationMax = TUNING.MOTIVATION_MAX;
  }

  get sceneKey() {
    return STAGE_SCENES[this.stage];
  }

  get stageInfo() {
    return stageById(this.stage);
  }

  snapshot() {
    const { stage, kn, knTotal, motivation, motivationMax } = this;
    return { stage, kn, knTotal, motivation, motivationMax };
  }

  startStage(stage, knTotal) {
    this.stage = stage;
    this.knTotal = knTotal;
    this.bus.emit(EVENTS.STAGE_START, this.snapshot());
  }

  setMotivation(current, max = this.motivationMax) {
    this.motivation = current;
    this.motivationMax = max;
    this.bus.emit(EVENTS.MOTIVATION, current, max);
  }

  addKN(n = 1) {
    this.kn = Math.min(this.knTotal || Infinity, this.kn + n);
    this.bus.emit(EVENTS.KN, this.kn, this.knTotal);
  }

  /** The Deadline eats KN (§4). Returns how many were taken. */
  stealKN(n = 1) {
    const taken = Math.min(n, this.kn);
    this.kn -= taken;
    if (taken) this.bus.emit(EVENTS.KN, this.kn, this.knTotal);
    return taken;
  }

  /** Spends KN on purpose (citing a source). Returns false if there isn't enough. */
  spendKN(n = 1) {
    if (this.kn < n) return false;
    this.kn -= n;
    this.bus.emit(EVENTS.KN, this.kn, this.knTotal);
    return true;
  }

  /** Resubmit Application: a deliberate reset of this stage's run state. */
  resetForRetry() {
    this.kn = 0;
    this.motivation = this.motivationMax;
  }
}

export const GameState = new GameStateStore();
