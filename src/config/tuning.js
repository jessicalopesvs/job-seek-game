// Every tunable number in the game. One frozen object, one source (brief §3, §7).
import { PLAYER_ART } from './playerArt.js';
export const TUNING = Object.freeze({
  GRAVITY: 980,               // px/s²
  SPEED: 120,                 // px/s
  JUMP_VELOCITY: -400,        // px/s: rises ~82 px (2.5 tiles, above her head), so platforms can sit 2 tiles up (was -300: 46 px, less than her height)
  DASH_SPEED_MULTIPLIER: 2.5,
  DASH_DURATION: 0.2,         // s, i-frames cover the whole dash
  DASH_COOLDOWN: 1.0,         // s, also the Caffeine refill time (was 0.6: came back too fast)
  SHOOT_COOLDOWN: 0.2,        // s, 5 shots/second held
  STAND_SIZE: Object.freeze({ w: 18, h: 48 }), // her whole height, head included (44 left her head out)
  CROUCH_HEIGHT: 30,          // px, shrinks from the top; feet stay put. Covers her crouched head (24 didn't)
  CROUCH_SPEED_FACTOR: 0.45,
  HIT_POSE_TIME: 0.35,        // s
  HIT_IFRAMES: 1.0,           // s of invulnerability after a hit ("short", §4)
  BLINK_HZ: 12,

  FRAME: PLAYER_ART.frame,    // Jessica's sprite frame (§10); depends on the art in use
  FEET_Y: PLAYER_ART.feetY,   // feet line inside the frame; body bottom sits here
  // Shot lines, px above the feet (§7): at her pointing hand in the cozy art,
  // and low enough to hit every standing-height minion (shortest: 28 px).
  SHOT_HEIGHT: 31,            // standing
  CROUCH_SHOT_HEIGHT: 21,     // crouched (Syntax error and Off-by-one reach it)
  MUZZLE_X: PLAYER_ART.muzzleX, // px in front of the sprite centre
  SHOOT_POSE_TIME: 0.25,      // s the shooting pose holds after the last shot
  IDLE_DANCE_AFTER: 5,        // s standing still, no keys, before she starts dancing (funk)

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
  ENEMY_SHOT_SIZE: Object.freeze({ w: 10, h: 10 }), // the paper ball's core (drawn 14 x 14)
  ENEMY_FLASH_MS: 50,

  // The Thesis Panel (§8)
  BOSS: Object.freeze({
    HP: 22,
    INTERVAL_START: 2.0,      // s between attacks at the start of the fight
    INTERVAL_END: 1.3,
    RAMP_TIME: 26,            // s to go from start to end interval
    PRESSURE_AT: 0.5,         // HP fraction: combined attacks below this
    SIGNATURE_AT: 0.25,       // HP fraction: General Failure, once
    LANE_HIGH: 40,            // px above the floor: hits her head standing (48), passes over her crouched (30)
    LANE_LOW: 8,              // px above the floor (y=280): jump
    LECTERN_H: 36,            // px; the examiners stand on the floor behind it
    WALK_SPEED: 70,           // px/s, walk-in and walk-out
    TELEGRAPH: 0.4,           // s warning before an attack (scaled by difficulty)
    SLAM_TELEGRAPH: 0.8,      // s the floor mark shows before the big "!" lands
    // The stage's track speeds up as the fight goes on (no boss tracks):
    // on the boss's entrance, then at a third and two thirds of the bar.
    MUSIC_RATES: Object.freeze([1.08, 1.14, 1.22]),
    SIGNATURE_GAP: 0.75,      // s between General Failure's volleys
    SHOT_LIFETIME: 4,         // s; long enough to cross the whole 480 px hall
    // Speeds at Regular; difficulty scales them.
    EXCLAIM_SPEED: 200,       // supervisor's "!" volley along a lane
    VOLLEY_COUNT: 3,
    VOLLEY_GAP: 0.16,         // s between the "!"s of one volley
    SLAM_SPEED: 520,          // supervisor's big "!" falling on the marked spot
    FAN_SPEED: 140,           // internal examiner's small "?"s
    FAN_ANGLES: Object.freeze([140, 150, 160, 170]), // degrees, 180 = straight left
    BIG_Q_SPEED: 75,          // external examiner's big "?", which follows you
    BIG_Q_TURN: 2.2,          // rad/s it can turn toward you
    BIG_Q_LIFE: 3.5,          // s before it gives up
    BIG_Q_HP: 2,              // lines of speech to answer it
    CITE_DAMAGE: 3,           // a cited source (1 KN) hits the panel this hard
    CITE_SPEED: 300,
    CITE_COOLDOWN: 0.8,       // s between citations
  }),

  // Stage 2 (docs/stage2-design.md)
  JAM_TIME: 1.5,              // s Jessica can't fire after a Loading spinner or auto-reply
  STAGE2: Object.freeze({
    HP: Object.freeze({ spinner: 3, ghost: 5, autoReply: 5, scam: 4 }), // raised after playtest: died too fast
    GHOST_SHOWN: 2.5,         // s visible, then
    GHOST_HIDDEN: 1.5,        // s faded: bullets pass through
    SPINNER_SPEED: 42,        // px/s drift toward you (was 30: NPCs moved too little)
    MAIL_SPEED: 150,          // auto-reply bot's envelopes
    ENVELOPE_SPEED: 150,      // the swarm's envelopes
    THANKS_SPEED: 110,        // the swarm's "thank you for applying" (jams, no damage)
    CV_SPEED: 320,            // Jessica's CV (K, 1 KN): pierces the formation
    WALL_SPEED: 170,          // "We regret to inform you"
    APPLICATIONS_SCALE: 2,    // applications to send = difficulty HP x this
    REPLY_EVERY: 5,           // the inbox answers every 5 applications...
    REPLY_IDLE: 4,            // ...or after 4 s without a reply
    REPLY_REST: 1.2,          // x the difficulty interval: a breather after each reply
    CV_APPLICATIONS: 3,       // K: a CV counts as 3 applications
    ATS_FIRST: 6,             // s into the fight before the ATS filter wall first drops
    ATS_EVERY: 10,            // s between drops (from one lift to the next drop)
    ATS_WARN: 0.9,            // s of warning (red line on the floor) before it slams down
    ATS_DOWN: 3,              // s it stays down, eating APPLY shots (a CV gets through)
    ATS_SHOTS: 3,             // rejected CVs it spits at you while it's down (low, high, low)
    ATS_SHOT_SPEED: 140,      // px/s
  }),

  // Stage 3 — The interview (docs/stage3-design.md): Motivation and Caffeine, like Stages 1 and 2.
  STAGE3: Object.freeze({
    HP: Object.freeze({ pandas: 4, cloudTimeout: 4, overfitBot: 5, numpy: 4 }),
    TELLME_SPEED: 70,
    TICKER_FUSE: 3,           // s it counts down once you're near
    TICKER_RADIUS: 72,        // px: the ring reaches this far
    TICKER_REST: 2.5,         // s before it starts counting again
    OFFBYONE_HOP: 0.9,        // s between hops (one tile each)
    SYNTAX_SPEED: 45,
    BIG_O_SPEED: 175,         // (was 150: the last level read too easy)
    BRACKET_SPEED: 195,
    TELLME_BIG_SPEED: 55,
    TELLME_BIG_HP: 3,         // lines of code to answer it
    FIVE_FLIGHT: 1.1,         // s: the "5 years" lob
    // The Interview Flight (the boss): Jessica flies her CV.
    FLY_SPEED: 150,           // px/s, any direction
    FLY_SCALE: 0.7,           // she and the plane are drawn smaller in the flight (more room to dodge)
    FLY_HITBOX: 22,           // px square (before the scale, ~15 drawn): her core takes hits (14 was too forgiving)
    SHOT_HITBOX: 0.85,        // the flight's hazards hit with this fraction of their drawn size (0.7 was too forgiving)
    FLIGHT_HP_SCALE: 1.5,     // impression to win = difficulty HP x this (she fires non-stop in a flight)
    FIVE_SPEED: 180,          // the manager's "5 yrs?", aimed
    SMALL_TALK_SPEED: 115,    // the recruiter's small "Tell me..."
    FLIGHT_REST: 0.75,        // x the difficulty's rest between attacks (shorter: more pressure)
    ROUND_REST: 1.2,          // s between one interviewer leaving and the next arriving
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
