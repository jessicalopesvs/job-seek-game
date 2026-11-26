// Player rules with no Phaser dependency, so they can be unit-tested in Node.
import { TUNING as T } from '../config/tuning.js';

// Physics body for standing or crouching. The body shrinks from the top:
// its bottom stays on the feet line, so crouching never sinks into the floor (§3).
export function bodyFor(crouching) {
  const w = T.STAND_SIZE.w;
  const h = crouching ? T.CROUCH_HEIGHT : T.STAND_SIZE.h;
  return { w, h, offsetX: (T.FRAME.w - w) / 2, offsetY: T.FEET_Y - h };
}

const D = Math.SQRT1_2;

// Shot direction, normalised. Crouched shots are straight only (§3).
export function aimVector({ facing, up, down, grounded, crouching }) {
  if (crouching) return { x: facing, y: 0 };
  if (up) return { x: facing * D, y: -D };
  if (down && !grounded) return { x: facing * D, y: D };
  return { x: facing, y: 0 };
}

// Which animation should be playing. Returns null while dead or while the hit
// pose is running, so the per-frame selector never overwrites them (the §3 bug).
// `shooting` is true for a moment after each shot; `aim` is 'up', 'down' or 'straight'.
export function selectAnimation({
  hitPoseTimer, dead = false, dashing, grounded, crouching, vx, shooting = false, aim = 'straight',
}) {
  if (dead || hitPoseTimer > 0) return null;
  if (dashing) return 'dash';
  if (!grounded) return shooting && aim === 'down' ? 'shoot_down' : 'jump';
  if (crouching) {
    // Shooting crouched keeps the crouch pose: the crouch_shoot frames sit 4 px
    // higher and switching to them on every shot made her jump (shaky).
    return vx !== 0 ? 'crouch_walk' : 'crouch';
  }
  if (shooting) {
    if (aim === 'up') return 'shoot_up';
    return vx !== 0 ? 'shoot_run' : 'shoot_horizontal';
  }
  if (vx !== 0) return 'run';
  return 'idle';
}

/** Aim name for the animation selector, from the shot direction. */
export function aimName(dir) {
  if (dir.y < 0) return 'up';
  if (dir.y > 0) return 'down';
  return 'straight';
}

// Sprite centre y for a given feet position (origin 0.5, feet on FEET_Y).
export function spriteYForFeet(feetY) {
  return feetY - (T.FEET_Y - T.FRAME.h / 2);
}
