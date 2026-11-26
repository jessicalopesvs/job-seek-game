import { TUNING as T } from '../../config/tuning.js';
import { standingY } from '../../level/parseLevel.js';
import { Child } from './Child.js';
import { Deadline } from './Deadline.js';
import { Exam } from './Exam.js';
import { FlyingBook } from './FlyingBook.js';
import { Supervisor } from './Supervisor.js';

// type -> class and which group it joins (§11 group table).
export const ENEMY_TYPES = Object.freeze({
  child: { cls: Child, group: 'children', flying: false },
  exam: { cls: Exam, group: 'flying', flying: true, height: T.FLY_HEIGHT },
  book: { cls: FlyingBook, group: 'flying', flying: true, height: T.BOOK_FLY_HEIGHT },
  deadline: { cls: Deadline, group: 'walking', flying: false },
  supervisor: { cls: Supervisor, group: 'walking', flying: false },
});

/**
 * Creates every enemy in the spawn table. Heights come from the real surface
 * of each column (§11): walkers stand on it, flyers hover their height above it.
 */
export function spawnEnemies(scene, level, spawns, groups, deps) {
  for (const spawn of spawns) {
    const { cls, group, flying, height } = ENEMY_TYPES[spawn.type];
    const surface = standingY(level, spawn.col);
    const x = spawn.col * T.TILE + T.TILE / 2;
    const enemy = new cls(scene, x, 0);
    groups[group].add(enemy); // gives it a body with the group's defaults
    const frameH = enemy.height;
    // Walker bodies end at the frame bottom, so the sprite centre is half a frame up.
    enemy.body.reset(x, flying ? surface - height : surface - frameH / 2);
    enemy.init(spawn, deps);
  }
}
