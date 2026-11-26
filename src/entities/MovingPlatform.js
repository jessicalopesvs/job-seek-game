import Phaser from 'phaser';
import { TUNING as T } from '../config/tuning.js';

// Horizontal ferry between two x positions. Riders are carried explicitly by
// carryRider(), not by Arcade's body friction: Arcade only carries on steps where
// it separates the bodies, so a rider standing still gets left behind.
export class MovingPlatform extends Phaser.Physics.Arcade.Sprite {
  init(minX, maxX, speed = T.MOVER_SPEED) {
    this.minX = minX;
    this.maxX = maxX;
    this.speed = speed;
    this.lastFrameX = this.x;
    this.frameDx = 0;
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setFriction(0, 0); // carryRider() does this job; avoid double carry
    makeOneWay(this.body);
    this.setVelocityX(this.x <= (minX + maxX) / 2 ? speed : -speed);
    return this;
  }

  update() {
    if (this.x <= this.minX) this.setVelocityX(this.speed);
    else if (this.x >= this.maxX) this.setVelocityX(-this.speed);
  }
}

/**
 * Moves `rider` by however far the platform under its feet travelled this frame.
 * Call once per frame, after physics. Returns the platform ridden, or null.
 */
export function carryRider(rider, group) {
  let ridden = null;
  const b = rider.body;
  for (const p of group.getChildren()) {
    p.frameDx = p.x - p.lastFrameX;
    p.lastFrameX = p.x;
    const pb = p.body;
    const onTop = Math.abs(b.bottom - pb.top) <= 2 && b.velocity.y >= 0
      && b.right > pb.left && b.left < pb.right;
    if (onTop && !ridden) ridden = p;
  }
  if (ridden) {
    rider.x += ridden.frameDx;
    // Standing still, she's kept a whole number of pixels from the platform.
    // It moves 0.67 px a frame, so both sit between pixels; rounded
    // separately when drawn, she and the deck drifted 1 px apart and back
    // every frame (she shook while standing on it). Not while she walks:
    // rounding would eat a slow crouch-walk. Against the platform's body:
    // physics has already moved it this frame; its sprite catches up after.
    const px = ridden.body.center.x;
    if (b.velocity.x === 0) rider.x = px + Math.round(rider.x - px);
  }
  return ridden;
}

/** Solid only from above: jump up through it, walk through its sides (§7). */
export function makeOneWay(body) {
  body.checkCollision.down = false;
  body.checkCollision.left = false;
  body.checkCollision.right = false;
}
