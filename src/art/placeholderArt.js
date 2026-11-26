// Procedural stand-ins for the tileset and backgrounds (replaced in M6).
// Sizes match the real art: tiles 32x32, street panel 400x180 extended to
// 400x240, hall 480x180 (brief §10).

const BRICK = 0x9c4a3a;
const BRICK_DARK = 0x7d3a2e;
const DOORS = [0x1f6f5c, 0xc23b3b, 0x2a4f9e, 0xe0b130];
const PAVEMENT = 0x8d8a83;

export const STREET_PANEL = { w: 400, h: 180, extend: 60 };
export const HALL_PANEL = { w: 480, h: 180 };

/** 4-tile strip: cobble, hall floor, water surface, deep water. */
export function drawTileset(g, key) {
  g.clear();
  // 0 cobblestone
  g.fillStyle(0x6f6a62).fillRect(0, 0, 32, 32);
  g.fillStyle(0x8a847a);
  for (const [x, y, w, h] of [[1, 1, 14, 7], [17, 1, 14, 7], [1, 10, 9, 7], [12, 10, 19, 7],
    [1, 19, 18, 6], [21, 19, 10, 6], [1, 27, 12, 4], [15, 27, 16, 4]]) g.fillRect(x, y, w, h);
  g.fillStyle(0x9b958a).fillRect(0, 0, 32, 2); // worn top edge reads as the running line
  // 1 hall floor: parquet
  g.fillStyle(0x7a5232).fillRect(32, 0, 32, 32);
  g.fillStyle(0x8f6440);
  for (let i = 0; i < 4; i++) g.fillRect(32 + i * 8, (i % 2) * 8, 7, 32);
  g.fillStyle(0xa87a4f).fillRect(32, 0, 32, 2);
  // 2 water surface, 3 deep water
  g.fillStyle(0x2f5a6e).fillRect(64, 0, 32, 32);
  g.fillStyle(0x5d8ea3).fillRect(64, 0, 32, 3).fillRect(68, 8, 10, 1).fillRect(82, 14, 8, 1);
  g.fillStyle(0x24485a).fillRect(96, 0, 32, 32);
  g.generateTexture(key, 128, 32);
}

/** Victorian terrace, flat orthographic elevation, ground colour extended down. */
export function drawStreetPanel(g, key) {
  const { w, h, extend } = STREET_PANEL;
  g.clear();
  g.fillStyle(BRICK).fillRect(0, 20, w, h - 20);
  g.fillStyle(0x4a4a52).fillRect(0, 14, w, 8); // roofline
  for (let i = 0; i < 4; i++) {
    const x = i * 100;
    g.fillStyle(BRICK_DARK).fillRect(x, 20, 2, h - 20); // party wall
    // upper sash windows
    g.fillStyle(0xe8e2d0).fillRect(x + 18, 40, 24, 34).fillRect(x + 58, 40, 24, 34);
    g.fillStyle(0x3c4a5c).fillRect(x + 20, 42, 20, 14).fillRect(x + 20, 58, 20, 14)
      .fillRect(x + 60, 42, 20, 14).fillRect(x + 60, 58, 20, 14);
    // ground floor: shopfront on alternate houses, painted door on all
    if (i % 2 === 0) {
      g.fillStyle(0x23384f).fillRect(x + 8, 100, 58, 12); // fascia
      g.fillStyle(0x9fb7c4).fillRect(x + 10, 114, 54, 50);
    } else {
      g.fillStyle(0xe8e2d0).fillRect(x + 18, 112, 30, 40);
      g.fillStyle(0x3c4a5c).fillRect(x + 20, 114, 26, 36);
    }
    g.fillStyle(0xe8e2d0).fillRect(x + 70, 104, 22, 4); // fanlight
    g.fillStyle(DOORS[i]).fillRect(x + 72, 108, 18, 56);
    g.fillStyle(0x5a5650).fillRect(x + 68, 164, 26, 4); // step
  }
  // The pavement colour continues 60 px below the panel so no seam shows (§6).
  // It is sampled from the pavement, not the panel's last row (the outline).
  g.fillStyle(PAVEMENT).fillRect(0, 168, w, h - 168 + extend);
  g.fillStyle(0x6d6a64).fillRect(0, 168, w, 2);
  g.generateTexture(key, w, h + extend);
}

/** Examination hall: panelling, three sash windows with rain, door on the right. */
export function drawHallPanel(g, key) {
  const { w, h } = HALL_PANEL;
  g.clear();
  g.fillStyle(0xd9cfb5).fillRect(0, 0, w, h);
  g.fillStyle(0x6b4a2e).fillRect(0, 110, w, 70); // wood panelling
  g.fillStyle(0x7d5837);
  for (let x = 8; x < w - 70; x += 48) g.fillRect(x, 118, 40, 54);
  for (const x of [50, 170, 290]) {
    g.fillStyle(0xf2ede0).fillRect(x, 20, 60, 80);
    g.fillStyle(0x7a8ea0).fillRect(x + 4, 24, 52, 34).fillRect(x + 4, 62, 52, 34);
    g.fillStyle(0xb8c8d6);
    for (let r = 0; r < 6; r++) g.fillRect(x + 8 + r * 8, 26 + (r % 3) * 9, 1, 8); // rain
  }
  // doorway, right of frame (§8); the door leaves are a separate sprite so they can shake
  g.fillStyle(0x1a120b).fillRect(w - 64, 70, 52, 110);
  g.generateTexture(key, w, h);
}

/** Hall double door, 52x110, sits in the doorway of bg_hall. */
export function drawHallDoor(g, key) {
  g.clear();
  g.fillStyle(0x4a2f1c).fillRect(0, 0, 52, 110);
  g.fillStyle(0x5e3c24).fillRect(4, 4, 21, 106).fillRect(27, 4, 21, 106);
  g.fillStyle(0xc9a54a).fillRect(23, 54, 2, 6).fillRect(29, 54, 2, 6);
  g.generateTexture(key, 52, 110);
}

/**
 * Examiners, 48x64 (§8, §10): empty academic gowns with an object where the head
 * should be. variant: 'supervisor' (red eyes, marking pen), 'external' (one eye
 * in round glasses), 'internal' (a bundle of loose paper).
 */
export function drawExaminer(g, key, variant) {
  g.clear();
  const GOWN = 0x1d1d26;
  g.fillStyle(GOWN).fillRect(12, 20, 24, 44).fillRect(8, 30, 32, 34).fillRect(4, 44, 40, 20);
  g.fillStyle(0x2c2c3a).fillRect(10, 20, 4, 30).fillRect(34, 20, 4, 30); // sleeves
  g.fillStyle(0x7a1f2b).fillRect(20, 20, 8, 30); // hood lining
  if (variant === 'supervisor') {
    g.fillStyle(0x111111).fillRect(14, 4, 20, 16);
    g.fillStyle(0xff3030).fillRect(17, 10, 5, 3).fillRect(26, 10, 5, 3);
    g.fillStyle(0xd01c1c).fillRect(38, 14, 5, 24); // giant marking pen
  } else if (variant === 'external') {
    g.fillStyle(0xf2f2f2).fillCircle(24, 11, 9);
    g.fillStyle(0x1a1a1a).fillCircle(24, 11, 4);
    g.lineStyle(2, 0xb08a2e).strokeCircle(24, 11, 10);
  } else {
    g.fillStyle(0xe9e4d6).fillRect(13, 6, 20, 14);
    g.fillStyle(0xfaf7ee).fillRect(16, 2, 20, 14);
    g.fillStyle(0x9a958a).fillRect(18, 6, 14, 1).fillRect(18, 9, 12, 1).fillRect(18, 12, 14, 1);
  }
  g.generateTexture(key, 48, 64);
}

/** Lectern 32x48 and graduation flag 24x48. */
export function drawHallProps(g) {
  g.clear();
  g.fillStyle(0x5a3b22).fillRect(4, 8, 24, 40);
  g.fillStyle(0x8a5e38).fillRect(0, 0, 32, 10);
  g.fillStyle(0x6b4a2e).fillRect(8, 14, 16, 28);
  g.generateTexture('lectern', 32, 48);

  g.clear();
  g.fillStyle(0xbfbfbf).fillRect(2, 0, 3, 48);
  g.fillStyle(0x1f2e5c).fillRect(5, 2, 18, 13);
  g.fillStyle(0xe0b130).fillRect(5, 7, 18, 3);
  g.generateTexture('flag', 24, 48);
}
