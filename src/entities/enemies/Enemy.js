// Shared enemy behaviour, composed into each enemy rather than inherited (§11).
import { TUNING as T } from '../../config/tuning.js';
import { DEPTH } from '../../config/depth.js';
import { PLACEHOLDERS } from '../../config/placeholders.js';
import { Health } from '../../systems/Health.js';
import { deathPop } from '../../systems/DeathPop.js';
import { playSfx } from '../../audio/sfx.js';

/**
 * Physics body from the placeholder rect, so art and hitbox agree. The rect is
 * scaled to the real frame when the art is bigger than the stand-in (the
 * supervisor is drawn at adult height, 48 px, over a 32 px stand-in).
 */
export function fitBody(sprite, key) {
  const { w, h, rect: r } = PLACEHOLDERS[key];
  const sx = sprite.frame.width / w;
  const sy = sprite.frame.height / h;
  sprite.body.setSize(Math.round(r.w * sx), Math.round(r.h * sy), false);
  sprite.body.setOffset(Math.round(r.x * sx), Math.round(r.y * sy));
  sprite.setDepth(DEPTH.ENEMIES);
}

/** Adds HP, a white hit flash and the death pop. Bullets call enemy.takeShot(). */
export function makeShootable(enemy, hp) {
  enemy.health = new Health(hp);
  enemy.health.on('died', () => deathPop(enemy));
  enemy.takeShot = () => {
    if (enemy.dead) return;
    playSfx(enemy.scene, 'hit', { gap: 60 });
    enemy.setTintFill(0xffffff);
    enemy.scene.time.delayedCall(T.ENEMY_FLASH_MS, () => enemy.active && enemy.clearTint());
    enemy.health.damage(1);
  };
}

/**
 * For anyone who looks human: nobody human gets killed in this game (design
 * rule). Shots are arguments she makes; an approval bar fills over their head
 * and when it's full they say `line`, nod, and walk off the street. Same hit
 * count as makeShootable, so the difficulty doesn't change.
 */
export function makePersuadable(enemy, hp, line) {
  const scene = enemy.scene;
  enemy.health = new Health(hp);
  const W = 20;
  const top = () => enemy.y - enemy.displayHeight / 2 - 6;
  const bg = scene.add.rectangle(enemy.x, top(), W + 2, 4, 0x1a1a1a).setDepth(DEPTH.ENEMIES + 1).setVisible(false);
  const bar = scene.add.rectangle(enemy.x - W / 2, top(), 0, 2, 0x4ade80).setOrigin(0, 0.5)
    .setDepth(DEPTH.ENEMIES + 2).setVisible(false);
  const follow = () => {
    if (!enemy.active) return;
    bg.setPosition(enemy.x, top());
    bar.setPosition(enemy.x - W / 2, top());
  };
  scene.events.on('postupdate', follow);
  enemy.once('destroy', () => {
    scene.events.off('postupdate', follow);
    bg.destroy();
    bar.destroy();
  });

  enemy.health.on('changed', (current, max) => {
    bg.setVisible(true);
    bar.setVisible(true);
    bar.width = W * (1 - current / max); // approval fills as she convinces them
  });
  enemy.health.on('died', () => winOver(enemy, line, [bg, bar]));
  enemy.takeShot = () => {
    if (enemy.dead) return;
    playSfx(enemy.scene, 'hit', { gap: 60 });
    enemy.setTintFill(0xd9f99d); // a soft green "hm, good point", not a damage flash
    scene.time.delayedCall(T.ENEMY_FLASH_MS, () => enemy.active && enemy.clearTint());
    enemy.health.damage(1);
  };
}

const WALK_OFF_SPEED = 70; // px/s on the ground
const WALK_OFF_AIR = 120;  // px/s while hopping a step or a hole

/**
 * Won over: a speech bubble, a nod, then they turn and walk off against the
 * way of the game (to the left), with the map under their feet: they hop up a
 * step and jump a hole like anyone would, and are gone as soon as they leave
 * the camera. People don't vanish; only the Ghosting recruiter fades away
 * (enemy.vanishOnWin): ghosting is what they do.
 */
function winOver(enemy, line, ui) {
  const scene = enemy.scene;
  enemy.dead = true; // no more contact, and shots pass by (every overlap checks it)
  enemy.clearTint();
  enemy.setAlpha(1);
  ui.forEach((o) => o.setVisible(false));
  enemy.onWon?.(); // e.g. the supervisor lets her by
  enemy.speech?.destroy(); // whatever they were saying, they've come round
  const bubble = scene.add.text(enemy.x, enemy.y - enemy.displayHeight / 2 - 4, line, {
    fontFamily: 'monospace', fontSize: '8px', color: '#1a1a1a', backgroundColor: '#ffffff', padding: { x: 3, y: 2 },
  }).setOrigin(0.5, 1).setDepth(DEPTH.BULLETS);
  enemy.anims?.pause();
  enemy.setVelocityX?.(0);
  scene.tweens.add({ targets: bubble, alpha: 0, delay: 1100, duration: 300, onComplete: () => bubble.destroy() });
  if (enemy.vanishOnWin || !enemy.body?.allowGravity) {
    if (enemy.body) enemy.body.enable = false;
    scene.tweens.add({ targets: enemy, y: enemy.y + 2, duration: 120, yoyo: true, repeat: 1 }); // a nod
  }
  scene.time.delayedCall(500, () => {
    if (!enemy.active) return;
    enemy.setFlipX(true); // the art faces right: turn left
    if (enemy.vanishOnWin || !enemy.body?.enable) {
      scene.tweens.add({
        targets: enemy, x: enemy.x - 90, alpha: 0, duration: 1400,
        onComplete: () => enemy.destroy(),
      });
      return;
    }
    // Walking back, their walk cycle on, physics on (gravity, the ground).
    enemy.anims?.resume();
    const walk = () => {
      if (!enemy.active) { scene.events.off('update', walk); return; }
      const b = enemy.body;
      const v = scene.cameras.main.worldView;
      if (enemy.x + enemy.displayWidth / 2 < v.x || b.top > (scene.world?.height ?? Infinity)) {
        scene.events.off('update', walk); // out of the frame (or down a hole): gone
        enemy.destroy();
        return;
      }
      if (b.touching.down && !b.blocked.down) {   // on a platform: walk off its end and drop
        b.setVelocityX(-WALK_OFF_SPEED);
      } else if (b.blocked.down) {                // on the ground: steps and holes
        const ground = scene.world?.ground;
        const ahead = b.left - 6;
        const holeAhead = ground && !ground.getTileAtWorldXY(ahead, b.bottom + 4)
          && !ground.getTileAtWorldXY(ahead, b.bottom + 36);
        if (b.blocked.left || holeAhead) b.setVelocityY(T.JUMP_VELOCITY); // hop the step, jump the hole
        b.setVelocityX(-WALK_OFF_SPEED);
      } else {
        b.setVelocityX(-WALK_OFF_AIR);
      }
    };
    scene.events.on('update', walk);
    enemy.once('destroy', () => scene.events.off('update', walk));
  });
}

/**
 * A line over their head for a moment, following them. Replaces their last
 * one if they're still talking. Returns the text object.
 */
export function speak(enemy, text, { bg = '#ffffff', ms = 1600 } = {}) {
  const scene = enemy.scene;
  enemy.speech?.destroy();
  const t = scene.add.text(enemy.x, enemy.y - enemy.displayHeight / 2 - 2, text, {
    fontFamily: 'monospace', fontSize: '8px', color: '#1a1a1a', backgroundColor: bg, padding: { x: 2, y: 1 }, align: 'center',
  }).setOrigin(0.5, 1).setDepth(DEPTH.BULLETS);
  enemy.speech = t;
  const follow = () => {
    if (!t.active || !enemy.active) return;
    t.setPosition(enemy.x, enemy.y - enemy.displayHeight / 2 - 2);
  };
  scene.events.on('postupdate', follow);
  const done = () => {
    scene.events.off('postupdate', follow);
    if (enemy.speech === t) enemy.speech = null;
    t.destroy();
  };
  scene.time.delayedCall(ms, done);
  enemy.once('destroy', done);
  return t;
}

/** True while the enemy is on screen or just outside it. Off-screen enemies wait. */
export function isAwake(sprite) {
  const v = sprite.scene.cameras.main.worldView;
  const m = T.ACTIVATION_MARGIN;
  return sprite.x > v.x - m && sprite.x < v.right + m && sprite.y > v.y - m && sprite.y < v.bottom + m;
}

/** Patrol bounds in px from a column range, kept inside by half the body. */
export function patrolBounds(range, body) {
  const half = body.width / 2;
  return { minX: range[0] * T.TILE + half, maxX: (range[1] + 1) * T.TILE - half };
}

/**
 * One frame of back-and-forth walking inside [minX, maxX]. Turns at the bounds
 * and at anything that blocks the body, so a walker never stands pressed
 * against an edge.
 */
export function patrolStep(enemy, speed) {
  const b = enemy.body;
  if (enemy.x <= enemy.minX || b.blocked.left) enemy.dir = 1;
  else if (enemy.x >= enemy.maxX || b.blocked.right) enemy.dir = -1;
  enemy.setVelocityX(enemy.dir * speed);
  enemy.setFlipX(enemy.dir < 0);
}

export const nearPlayer = (enemy, player, dx, dy = 64) =>
  Math.abs(player.x - enemy.x) < dx && Math.abs(player.y - enemy.y) < dy;
