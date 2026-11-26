// Draw order for everything in a gameplay scene, back to front. Every display
// object sets one of these: Phaser's default depth is 0, which sits under the
// backgrounds above BG_STREET.
export const DEPTH = Object.freeze({
  BG_STREET: 0,
  BG_HALL: 1,
  PROPS: 2,        // hall door
  WATER: 5,
  GROUND: 10,
  PLATFORMS: 10,
  PICKUPS: 15,
  BOSS: 17,        // examiners stand behind their lecterns
  ENEMIES: 18,
  LECTERN: 19,
  PLAYER: 20,
  BULLETS: 22,
  DEBUG: 30,
  OVERLAY: 1000,
});
