// Cancellable waits and tweens for async sequences (§11). Every wait belongs
// to a scene and rejects when the scene shuts down, so a retry mid-fight can't
// leave a dead scene's loop running, spawning bullets into nothing.
// No Phaser import: the scene is passed in, so this is unit-tested with a fake.

export class Cancelled {
  constructor(reason) { this.reason = reason; }
}

export const SCENE_GONE = new Cancelled('scene-gone');

export class Sequencer {
  constructor(scene) {
    this.scene = scene;
    this.cancels = new Set();
    scene.events.once('shutdown', () => this.cancelAll(SCENE_GONE));
  }

  /** start(resolve) begins the work and returns a function that stops it. */
  track(start) {
    return new Promise((resolve, reject) => {
      let cancel = null;
      const stop = start((value) => {
        this.cancels.delete(cancel);
        resolve(value);
      });
      cancel = (reason) => {
        this.cancels.delete(cancel);
        stop();
        reject(reason);
      };
      this.cancels.add(cancel);
    });
  }

  wait(ms) {
    return this.track((resolve) => {
      const timer = this.scene.time.delayedCall(ms, () => resolve());
      return () => timer.remove(false);
    });
  }

  tween(config) {
    return this.track((resolve) => {
      const tween = this.scene.tweens.add({ ...config, onComplete: () => resolve() });
      return () => tween.remove();
    });
  }

  /** Rejects every pending wait with `reason` (a Cancelled). */
  cancelAll(reason = new Cancelled('cancelled')) {
    for (const cancel of [...this.cancels]) cancel(reason);
  }

  /** Runs an async sequence; cancellation is a normal exit, not an error. */
  async run(fn) {
    try {
      await fn();
    } catch (e) {
      if (!(e instanceof Cancelled)) throw e;
    }
  }
}
