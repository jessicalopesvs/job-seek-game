// Which art Jessica uses. Set USE_JESSICA_ART to false to go back to the
// coloured stand-in blocks. No Phaser here: tuning.js and the tests read it.
export const USE_JESSICA_ART = true;

// Which drawn Jessica: 'cozy' (PixelLab, cozy style: curly hair, glasses,
// puffer jacket, jeans, trainers) or 'classic' (the first PixelLab export).
export const JESSICA_LOOK = 'cozy';

// Strips built by tools/build_sprite_strips.py. FEET_Y there must match feetY here.
const LOOKS = Object.freeze({
  // python3 tools/build_sprite_strips.py src/art/Jessica2/export public/sprites/jessica-cozy
  //   --cell 72 --feet 62 --pick src/art/Jessica2/picks.json
  // Generated on a 92 px canvas and shrunk to 72, so she's ~48 px tall: the
  // game's scale (her 44 px hitbox, 32 px tiles, ~29 px per metre).
  cozy: Object.freeze({
    dir: 'sprites/jessica-cozy',
    frame: Object.freeze({ w: 72, h: 72 }),
    feetY: 62,
    muzzleX: 20,         // the pointing hand reaches ~20 px ahead of centre (crouched: ~28)
    crouchMuzzleX: 28,
    // Diagonal shots leave from the raised / lowered hand: px ahead, px above the feet.
    aimUp: Object.freeze({ x: 15, y: 46 }),
    aimDown: Object.freeze({ x: 26, y: 28 }),
    mouth: Object.freeze({ x: 6, standing: 38, crouched: 29 }),
    texture: 'jessart_idle', // 'jessart_' keys can't clash with the 'jessica*' stand-ins
    // Title screen: she sips her coffee (tools/build_coffee_idle.py).
    titleIdle: Object.freeze({ strip: 'title_coffee', frameRate: 7, repeatDelay: 1400 }),
  }),
  // python3 tools/build_sprite_strips.py (defaults: src/art/Jessica -> public/sprites/jessica)
  classic: Object.freeze({
    dir: 'sprites/jessica',
    frame: Object.freeze({ w: 68, h: 68 }),
    feetY: 60,
    muzzleX: 22,
    mouth: Object.freeze({ x: 8, standing: 38, crouched: 30 }),
    texture: 'jessart_idle',
  }),
});
const REAL = LOOKS[JESSICA_LOOK];

const STAND_IN = Object.freeze({
  frame: Object.freeze({ w: 48, h: 56 }),
  feetY: 54,
  muzzleX: 14,
  mouth: Object.freeze({ x: 6, standing: 38, crouched: 20 }),
  texture: 'jessica',
});

export const PLAYER_ART = USE_JESSICA_ART ? REAL : STAND_IN;

// Animation key -> strip, speed and looping. Strip name = file in PLAYER_ART.dir.
// `standIn` is the placeholder texture used when USE_JESSICA_ART is false.
export const PLAYER_ANIMS = Object.freeze([
  // Idle: one still frame. The 4 generated breathing frames differed in
  // 200-360 pixels each (hair, face) and flickered; the 1 px breath made from
  // them (tools/build_idle_breath.py) still read as shaking at game scale.
  // Left standing a while she dances instead (dance_funk).
  { key: 'idle', strip: 'idle', frames: [0], frameRate: 3, repeat: -1, standIn: 'jessica' },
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
  // Left standing a while, she dances Brazilian funk (and at the party).
  { key: 'dance_funk', strip: 'dance_funk', frameRate: 9, repeat: -1, standIn: 'jessica' },
]);

/** How long the death animation plays before the BURNED OUT screen. */
export const DEATH_ANIM_MS = USE_JESSICA_ART ? 800 : 0;
