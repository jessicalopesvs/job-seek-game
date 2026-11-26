// Which art Jessica uses. Set USE_JESSICA_ART to false to go back to the
// coloured stand-in blocks. No Phaser here: tuning.js and the tests read it.
export const USE_JESSICA_ART = true;

// Strips built by tools/build_sprite_strips.py into public/sprites/jessica/.
// Frames are 68x68 with the feet levelled to y=60 (FEET_Y in that tool).
const REAL = Object.freeze({
  frame: Object.freeze({ w: 68, h: 68 }),
  feetY: 60,
  muzzleX: 22,           // the pointing hand is ~28 px ahead of centre
  texture: 'jessart_idle', // 'jessart_' keys can't clash with the 'jessica*' stand-ins
});

const STAND_IN = Object.freeze({
  frame: Object.freeze({ w: 48, h: 56 }),
  feetY: 54,
  muzzleX: 14,
  texture: 'jessica',
});

export const PLAYER_ART = USE_JESSICA_ART ? REAL : STAND_IN;

// Animation key -> strip, speed and looping. Strip name = file in public/sprites/jessica.
// `standIn` is the placeholder texture used when USE_JESSICA_ART is false.
export const PLAYER_ANIMS = Object.freeze([
  { key: 'idle', strip: 'idle', frameRate: 6, repeat: -1, standIn: 'jessica' },
  { key: 'run', strip: 'run', frameRate: 12, repeat: -1, standIn: 'jessica' },
  { key: 'jump', strip: 'jump', frameRate: 15, repeat: 0, standIn: 'jessica' },     // 9 frames ≈ one jump
  { key: 'crouch', strip: 'crouch', frameRate: 20, repeat: 0, standIn: 'jessica_crouch' }, // holds last frame
  { key: 'crouch_walk', strip: 'crouch_walk', frameRate: 10, repeat: -1, standIn: 'jessica_crouch' },
  { key: 'crouch_shoot', strip: 'crouch_shoot', frameRate: 15, repeat: -1, standIn: 'jessica_crouch' },
  { key: 'dash', strip: 'dash', frameRate: 30, repeat: 0, standIn: 'jessica_dash' },  // 6 frames in 0.2 s
  { key: 'hit', strip: 'hit', frameRate: 17, repeat: 0, standIn: 'jessica_hit' },    // 6 frames in 0.35 s
  { key: 'death', strip: 'death', frameRate: 10, repeat: 0, standIn: 'jessica_hit' },
  { key: 'shoot_horizontal', strip: 'shoot_horizontal', frameRate: 15, repeat: -1, standIn: 'jessica' },
  { key: 'shoot_run', strip: 'shoot_run', frameRate: 12, repeat: -1, standIn: 'jessica' },
  { key: 'shoot_up', strip: 'shoot_up', frameRate: 15, repeat: -1, standIn: 'jessica' },
  { key: 'shoot_down', strip: 'shoot_down', frameRate: 15, repeat: -1, standIn: 'jessica' },
]);

/** How long the death animation plays before the BURNED OUT screen. */
export const DEATH_ANIM_MS = USE_JESSICA_ART ? 800 : 0;
