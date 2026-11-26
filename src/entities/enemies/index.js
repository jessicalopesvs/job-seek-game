import { TUNING as T } from '../../config/tuning.js';
import { standingY } from '../../level/parseLevel.js';
import { Child } from './Child.js';
import { Deadline } from './Deadline.js';
import { Exam } from './Exam.js';
import { FlyingBook } from './FlyingBook.js';
import { Supervisor } from './Supervisor.js';
import { AutoReplyBot } from './AutoReplyBot.js';
import { GhostingRecruiter } from './GhostingRecruiter.js';
import { LoadingSpinner } from './LoadingSpinner.js';
import { ScamOffer } from './ScamOffer.js';
import { SpamFilter } from './SpamFilter.js';
import { Numpy } from './Numpy.js';
import { Pandas } from './Pandas.js';
import { OverfitBot } from './OverfitBot.js';
import { CloudTimeout } from './CloudTimeout.js';

// type -> class and which group it joins (§11 group table).
export const ENEMY_TYPES = Object.freeze({
  child: { cls: Child, group: 'children', flying: false },
  exam: { cls: Exam, group: 'flying', flying: true, height: T.FLY_HEIGHT },
  book: { cls: FlyingBook, group: 'flying', flying: true, height: T.BOOK_FLY_HEIGHT },
  deadline: { cls: Deadline, group: 'walking', flying: false },
  supervisor: { cls: Supervisor, group: 'walking', flying: false },
  // Stage 2
  spamFilter: { cls: SpamFilter, group: 'shields', flying: true, height: T.FLY_HEIGHT + 14 }, // a 48 px shield, clear of the floor
  spinner: { cls: LoadingSpinner, group: 'flying', flying: true, height: T.FLY_HEIGHT },
  scam: { cls: ScamOffer, group: 'walking', flying: false },
  ghost: { cls: GhostingRecruiter, group: 'walking', flying: false },
  autoReply: { cls: AutoReplyBot, group: 'walking', flying: false },
  // Stage 3
  pandas: { cls: Pandas, group: 'walking', flying: false },
  cloudTimeout: { cls: CloudTimeout, group: 'flying', flying: true, height: T.FLY_HEIGHT },
  overfitBot: { cls: OverfitBot, group: 'walking', flying: false },
  numpy: { cls: Numpy, group: 'flying', flying: true, height: T.FLY_HEIGHT + 6 }, // a flying bug
});

/**
 * Creates every enemy in the spawn table. Heights come from the real surface
 * of each column (§11): walkers stand on it, flyers hover their height above it.
 */
export function spawnEnemies(scene, level, spawns, groups, deps) {
  for (const spawn of spawns) {
    const { cls, group, flying, height } = ENEMY_TYPES[spawn.type];
    const surface = standingY(level, spawn.col, { onPlatform: !!spawn.onPlatform }); // on the ground, or on a platform
    const x = spawn.col * T.TILE + T.TILE / 2;
    const enemy = new cls(scene, x, 0);
    groups[group].add(enemy); // gives it a body with the group's defaults
    const frameH = enemy.height;
    // Walker bodies end at the frame bottom, so the sprite centre is half a frame up.
    enemy.body.reset(x, flying ? surface - height : surface - frameH / 2);
    enemy.init(spawn, deps);
    // Real art with a loop (stageArt.js ANIMATED): walk / run / flap. Started at
    // a random frame so a group of the same minion doesn't move in lockstep.
    const move = `${enemy.texture.key}_move`;
    if (scene.anims.exists(move)) enemy.play({ key: move, startFrame: Math.floor(Math.random() * 3) });
    if (spawn.fromLeft) enterFromLeft(scene, enemy, spawn, deps.player);
  }
}

/**
 * A minion that comes in from behind (spawn.fromLeft): hidden until Jessica
 * passes its column, then it appears just off the left edge of the screen
 * (never left of its patrol range, so it lands on ground) heading right, and
 * says spawn.line if it can talk. Then it behaves as usual.
 */
function enterFromLeft(scene, enemy, spawn, player) {
  const update = enemy.update.bind(enemy);
  const trigger = spawn.col * T.TILE;
  enemy.setVisible(false);
  enemy.body.enable = false;
  enemy.update = (time, delta) => {
    if (player.x < trigger) return;
    enemy.update = update;
    const view = scene.cameras.main.worldView;
    const floor = spawn.range ? spawn.range[0] * T.TILE + T.TILE / 2 : -Infinity;
    const x = Math.max(view.x - 24, floor);
    enemy.body.enable = true;
    enemy.body.reset(x, enemy.y);
    if (enemy.homeY !== undefined) enemy.homeY = enemy.y; // a flyer keeps its height
    enemy.dir = 1;
    enemy.setVisible(true).setFlipX(false);
    if (spawn.line) enemy.say?.(spawn.line);
    update(time, delta);
  };
}
