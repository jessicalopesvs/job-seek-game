// Real art per stage (PixelLab, docs/art-guide.md). Each key replaces the
// stand-in texture of the same name, so no gameplay code changes; a key whose
// file is missing keeps its stand-in. Set a flag to false to see the stand-ins.
export const STAGE_ART = Object.freeze({
  stage1: Object.freeze({
    enabled: true,
    dir: 'sprites/stage1',
    keys: Object.freeze([
      'bg_street_panel', 'bg_sky', 'bg_hall', 'stage1_tiles', 'platform', 'pontoon', 'mover',
      'child', 'exam', 'supervisor', 'book', 'deadline',
      'examiner_supervisor', 'examiner_external', 'examiner_internal',
      'lectern', 'hall_door', 'kn', 'cheer', // the flag is Ireland's, drawn in code
      'bus', 'tram', 'gull', // scenery: src/level/ambient.js
    ]),
  }),
  // tools/art-stage2.json -> tools/process-art-stage2.py. ghost_sheet has no
  // stand-in: the recruiter only turns into it when the art is loaded. The
  // people are 60 px frames over 32 px stand-ins (fitBody scales the bodies).
  stage2: Object.freeze({
    enabled: true,
    dir: 'sprites/stage2',
    keys: Object.freeze([
      'spamFilter', 'spinner', 'ghost', 'ghost_sheet', 'autoReply', 'scam', 'apply_btn',
      'ats_wall', // the boss fight's ATS filter
      'bg_laptop_panel', 'stage2_tiles', 'platform2', 'mover2', // the desktop, its ground and platforms
      ...Array.from({ length: 11 }, (_, i) => `logo_${i}`), // company logos on the boss's postings
    ]),
  }),
  // tools/art-stage3.json -> tools/process-art-stage3.py.
  stage3: Object.freeze({
    enabled: true,
    dir: 'sprites/stage3',
    keys: Object.freeze([
      'pandas', 'cloudTimeout', 'overfitBot', 'numpy',
      'interviewer_recruiter', 'interviewer_techLead', 'interviewer_manager', 'desk',
      'bg_editor_panel', 'bg_office', 'stage3_tiles', 'platform3', 'mover3', 'test_fail',
      'data_lake', 'lake_csv', 'lake_json', 'lake_sql', // the data lake in the holes
      'cv_plane', 'balloon_recruiter', 'drone_techLead', 'jet_manager', 'bg_flight', // the boss flight
    ]),
  }),
});

// Minions with an animation strip (tools/gen-minion-anims.mjs): key -> frames
// per second. Their texture is a spritesheet with frames the sprite's size;
// the game plays '<key>_move' on a loop.
export const ANIMATED = Object.freeze({
  child: { frameRate: 10, frame: 32 },
  supervisor: { frameRate: 7, frame: 48 },
  deadline: { frameRate: 8, frame: 48 },
  book: { frameRate: 8, frame: 32 },
  ghost: { frameRate: 8, frame: 60 }, // the Ghosting recruiter's walk (Stage 2)
  scam: { frameRate: 8, frame: 60 },  // the Job scammer's swagger (Stage 2)
  autoReply: { frameRate: 6, frame: 48 }, // the Auto-reply bot stomping about (Stage 2)
  overfitBot: { frameRate: 8, frame: 48 },  // the overfit ML robot walking (Stage 3)
  pandas: { frameRate: 7, w: 48, h: 32 },   // the pandas cub waddling (Stage 3)
  numpy: { frameRate: 9, frame: 32 },       // the numpy cube pulsing (Stage 3)
  drone_techLead: { frameRate: 14, w: 96, h: 48 }, // the boss flight: rotors spinning
  jet_manager: { frameRate: 10, w: 112, h: 56 },   // the boss flight: exhaust flickering    // the Off-by-one scuttling (Stage 3)
  gull: { frameRate: 8, frame: 22, yoyo: true },
});

// Textures built from another one in BootScene; rebuilt after a swap.
// mode 'repeat': the panel tiles as it is (the PixelLab street's edges match;
// mirroring made V shapes in the roof and pavement). 'mirror': panel + its
// mirror image (the stand-ins, and the sky).
export const DERIVED = Object.freeze({
  bg_street_panel: Object.freeze({ key: 'bg_street', mode: 'repeat' }),
  bg_sky: Object.freeze({ key: 'bg_sky_wide', mode: 'mirror' }),
  // Stage 2's desktop: the processed panel is already wallpaper + its mirror.
  bg_laptop_panel: Object.freeze({ key: 'bg_laptop', mode: 'repeat' }),
  // Stage 3's editor: drawn to repeat as it is (code mirrored would read backwards).
  bg_editor_panel: Object.freeze({ key: 'bg_editor', mode: 'repeat' }),
  // Stage 3's flight: the sky over the city scrolls while she flies; with its
  // mirror it tiles without a seam.
  bg_flight: Object.freeze({ key: 'bg_flight_wide', mode: 'mirror' }),
});

// Stage 1's overcast sky: camera colour above the sky layer.
export const STAGE1_SKY_COLOR = STAGE_ART.stage1.enabled ? '#6b7f9f' : '#9fb4c4';

// Where the running line sits inside the street panel: the stand-in's pavement
// is at 168; the PixelLab street (two storeys, shrunk to 72% as a far
// parallax layer, see tools/process-art.py) has its running line at 130.
export const STREET_BASE_Y = STAGE_ART.stage1.enabled ? 130 : 168;

// Stage 2: where the running line sits inside the desktop panel (the
// stand-in's taskbar is at 168; the PixelLab desktop, tools/process-art-stage2.py
// LAPTOP_BASE_Y, at 200).
export const LAPTOP_BASE_Y = STAGE_ART.stage2.enabled ? 200 : 168;

// Stage 3: the running line inside the editor panel (stand-in 168; the drawn
// editor, tools/process-art-stage3.py EDITOR_BASE_Y, 200).
export const EDITOR_BASE_Y = STAGE_ART.stage3.enabled ? 200 : 168;

// Stage 3: the IDE windows in the editor panel (px in the 800 x 240 panel),
// whose empty content areas the game fills live (src/level/ideScreens.js).
// Keep in step with WINDOWS in tools/process-art-stage3.py.
export const EDITOR_WINDOWS = Object.freeze([
  Object.freeze({ kind: 'python', x: 12, y: 56, w: 184, h: 126 }),
  Object.freeze({ kind: 'dashboard', x: 212, y: 66, w: 176, h: 118 }),
  Object.freeze({ kind: 'sql', x: 404, y: 52, w: 184, h: 126 }),
  Object.freeze({ kind: 'java', x: 604, y: 60, w: 184, h: 126 }),
]);
