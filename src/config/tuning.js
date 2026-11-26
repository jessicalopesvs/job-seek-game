// Every tunable number in the game. One frozen object, one source (brief §3, §7).
import { PLAYER_ART } from './playerArt.js';
export const TUNING = Object.freeze({
  GRAVITY: 980,               // px/s²
  SPEED: 120,                 // px/s
  JUMP_VELOCITY: -300,        // px/s
  DASH_SPEED_MULTIPLIER: 2.5,
  DASH_DURATION: 0.2,         // s, i-frames cover the whole dash
  DASH_COOLDOWN: 0.6,         // s, also the Caffeine refill time
  SHOOT_COOLDOWN: 0.2,        // s, 5 shots/second held
  STAND_SIZE: Object.freeze({ w: 18, h: 44 }),
  CROUCH_HEIGHT: 24,          // px, shrinks from the top; feet stay put
  CROUCH_SPEED_FACTOR: 0.45,
  HIT_POSE_TIME: 0.35,        // s
  HIT_IFRAMES: 1.0,           // s of invulnerability after a hit ("short", §4)
  BLINK_HZ: 12,

  FRAME: PLAYER_ART.frame,    // Jessica's sprite frame (§10); depends on the art in use
  FEET_Y: PLAYER_ART.feetY,   // feet line inside the frame; body bottom sits here
  SHOT_HEIGHT: 26,            // px above the feet, standing (§7)
  CROUCH_SHOT_HEIGHT: 14,     // px above the feet, crouched
  MUZZLE_X: PLAYER_ART.muzzleX, // px in front of the sprite centre
  SHOOT_POSE_TIME: 0.25,      // s the shooting pose holds after the last shot

  BULLET_SIZE: Object.freeze({ w: 12, h: 10 }),
  BULLET_SPEED: 360,
  BULLET_LIFETIME: 1.2,       // s
  BULLET_POOL: 30,
  DEATH_POP_TIME: 0.14,       // s

  MOTIVATION_MAX: 5,
  TILE: 32,

  // Contact effects (§7)
  CONTACT_COOLDOWN: 0.8,      // s before the same enemy can affect you again
  KNOCKBACK_X: 220,           // px/s
  KNOCKBACK_Y: -160,          // px/s
  KNOCKBACK_LOCK: 0.25,       // s of no steering after a knockback
  CHILD_SLOW_FACTOR: 0.35,
  CHILD_SLOW_TIME: 1.4,       // s

  // Enemies
  FLY_HEIGHT: 32,             // px, flyer centre above the surface; sways 28-36 (§3, §7)
  BOOK_FLY_HEIGHT: 96,        // px, the flying book hovers high: shoot it diagonally up
  // Enemy HP. Raised from the brief's values (2 / 3) after playtesting: too easy to kill.
  HP: Object.freeze({ exam: 4, deadline: 6, supervisor: 6, book: 6 }),
  ACTIVATION_MARGIN: 48,      // px outside the camera where enemies wake up
  ENEMY_SHOT_SPEED: 150,
  ENEMY_SHOT_SIZE: Object.freeze({ w: 10, h: 6 }),
  ENEMY_FLASH_MS: 50,

  // The Thesis Panel (§8)
  BOSS: Object.freeze({
    HP: 22,
    INTERVAL_START: 2.0,      // s between attacks at the start of the fight
    INTERVAL_END: 1.3,
    RAMP_TIME: 26,            // s to go from start to end interval
    PRESSURE_AT: 0.5,         // HP fraction: combined attacks below this
    SIGNATURE_AT: 0.25,       // HP fraction: General Failure, once
    LANE_HIGH: 38,            // px above the arena floor (y=250 on a 288 floor): crouch
    LANE_LOW: 8,              // px above the floor (y=280): jump
    PULPIT_RISE: 48,          // px the examiners stand above the floor, behind lecterns
    WALK_SPEED: 70,           // px/s, walk-in and walk-out
    TELEGRAPH: 0.4,           // s warning before a shot or sweep
    REVISION_TELEGRAPH: 0.8,  // s the floor mark shows before the strike lands
    SIGNATURE_GAP: 0.75,      // s between General Failure's sweeps
    QUESTION_SPEED: 220,
    SWEEP_SPEED: 180,
    FAN_SPEED: 140,
    STRIKE_SPEED: 520,
    FAN_ANGLES: Object.freeze([140, 150, 160, 170]), // degrees, 180 = straight left
  }),

  MOVER_SPEED: 40,            // px/s, moving platforms
  PARALLAX: 0.6,              // background scrollFactor (§6)
  CAMERA_LERP: 0.15,
});

// Derived movement envelope; level design depends on these (brief §3).
export function jumpEnvelope(t = TUNING) {
  const v = Math.abs(t.JUMP_VELOCITY);
  return {
    rise: (v * v) / (2 * t.GRAVITY),
    airDistance: ((2 * v) / t.GRAVITY) * t.SPEED,
  };
}
