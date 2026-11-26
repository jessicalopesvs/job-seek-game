// One character per tile in public/levels/*.txt (brief §11).
// Tile indices refer to the 'stage1_tiles' strip.
export const GROUND_TILES = Object.freeze({
  '#': 0, // cobblestone (the single ground material, §6)
  h: 1,   // examination hall floor
  b: 4,   // bridge deck (Stage 1's Liffey footbridge; LevelBuilder draws the arch and railing)
});

export const DECOR_TILES = Object.freeze({
  '~': 2, // water surface (no collision)
  w: 3,   // deep water (no collision)
});

export const OBJECT_CHARS = Object.freeze({
  PLATFORM: '=',   // one-way platform, static
  PONTOON: 'P',    // one-way floating deck, static; spans water gaps
  MOVER: 'M',      // moving platform, starting cell
  TRACK: '-',      // cells a moving platform travels over (same row as its M)
});

export const EMPTY = '.';
