import { TUNING as T } from '../config/tuning.js';

// The sprite squashes and fades instead of vanishing on the next frame (§7).
export function deathPop(sprite, onDone) {
  sprite.dead = true;
  if (sprite.body) sprite.body.enable = false;
  sprite.scene.tweens.add({
    targets: sprite,
    scaleX: 1.5,
    scaleY: 0.2,
    alpha: 0,
    duration: T.DEATH_POP_TIME * 1000,
    onComplete: () => {
      onDone?.();
      sprite.destroy();
    },
  });
}
