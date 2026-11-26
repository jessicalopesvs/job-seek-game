// Procedural stand-ins for the tileset and backgrounds (replaced in M6).
// Sizes match the real art: tiles 32x32, street panel 400x180 extended to
// 400x240, hall 480x180 (brief §10).

const BRICK = 0x9c4a3a;
const BRICK_DARK = 0x7d3a2e;
const DOORS = [0x1f6f5c, 0xc23b3b, 0x2a4f9e, 0xe0b130];
const PAVEMENT = 0x8d8a83;

export const STREET_PANEL = { w: 400, h: 180, extend: 60 };
export const HALL_PANEL = { w: 480, h: 180 };

/** 5-tile strip: cobble, hall floor, water surface, deep water, bridge deck. */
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
  // 4 bridge deck: planks over a white girder
  g.fillStyle(0x96785a).fillRect(128, 0, 32, 3);
  g.fillStyle(0xf0ede4).fillRect(128, 3, 32, 8);
  g.generateTexture(key, 160, 32);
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

/** Stage 2 tileset strip (placeholder): window chrome, desktop tray, two "water" tiles, ground fill. */
export function drawStage2Tileset(g, key) {
  g.clear();
  g.fillStyle(0x3b4a6b).fillRect(0, 0, 32, 32);          // 0 window frame
  g.fillStyle(0x8fa7d6).fillRect(0, 0, 32, 3);           //   lit top edge = running line
  g.fillStyle(0x2c3852).fillRect(2, 6, 28, 1).fillRect(2, 14, 28, 1).fillRect(2, 22, 28, 1);
  g.fillStyle(0x2b2b33).fillRect(32, 0, 32, 32);         // 1 inbox floor
  g.fillStyle(0x5a5a66).fillRect(32, 0, 32, 3);
  g.fillStyle(0x0d1424).fillRect(64, 0, 64, 32);         // 2,3 the void between windows
  g.fillStyle(0x1e2c4d).fillRect(64, 0, 32, 2);
  g.fillStyle(0x2c3852).fillRect(128, 0, 32, 32);        // 4 ground fill (below the top row)
  g.generateTexture(key, 160, 32);
}

/** Stage 2 background panel (placeholder): a desktop wallpaper with windows. 400x240. */
export function drawLaptopPanel(g, key) {
  const { w, h, extend } = STREET_PANEL;
  g.clear();
  g.fillStyle(0x24406e).fillRect(0, 0, w, h + extend);    // wallpaper
  g.fillStyle(0x2d4f86).fillCircle(300, 60, 90);          // soft shape in the wallpaper
  for (const [x, y, ww, hh] of [[20, 30, 150, 100], [200, 50, 160, 90]]) {
    g.fillStyle(0x0f1726).fillRect(x + 3, y + 3, ww, hh); // window shadow
    g.fillStyle(0xe9edf5).fillRect(x, y, ww, hh);
    g.fillStyle(0x3b4a6b).fillRect(x, y, ww, 10);         // title bar
    g.fillStyle(0xe8604c).fillRect(x + ww - 9, y + 2, 6, 6);
    g.fillStyle(0xc5cde0);
    for (let r = 0; r < 5; r++) g.fillRect(x + 8, y + 18 + r * 14, ww - 30 - (r % 2) * 30, 6);
  }
  g.fillStyle(0x161b26).fillRect(0, 168, w, h - 168 + extend); // taskbar = running line
  g.fillStyle(0x3b4a6b).fillRect(0, 168, w, 2);
  g.generateTexture(key, w, h + extend);
}

/**
 * Stage 2 props (placeholder): the jam spinner over Jessica's head, envelopes,
 * the swarm's "thank you" letters, the CV (K), the APPLY-button shot, the inbox window.
 */
export function drawStage2Props(g) {
  g.clear(); // jam_icon 12x12: a ring of dots, fading round
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.fillStyle(0xffffff, 0.25 + (i / 8) * 0.75).fillRect(5 + Math.round(Math.cos(a) * 4), 5 + Math.round(Math.sin(a) * 4), 2, 2);
  }
  g.generateTexture('jam_icon', 12, 12);

  const envelope = (key, paper, seal) => {
    g.clear();
    g.fillStyle(0x1a1a1a).fillRect(0, 0, 14, 10);
    g.fillStyle(paper).fillRect(1, 1, 12, 8);
    g.lineStyle(1, 0x1a1a1a).lineBetween(1, 1, 7, 6).lineBetween(13, 1, 7, 6);
    g.fillStyle(seal).fillRect(6, 5, 3, 3);
    g.generateTexture(key, 14, 10);
  };
  envelope('envelope', 0xf4f1e8, 0xd01c1c); // a rejection: red seal
  envelope('thanks', 0xbfd4ff, 0x2a4f9e);   // "thank you for applying": jams, no damage

  g.clear(); // cv 18x22: Jessica's CV, a page with a photo and a gold header (K, 1 KN)
  g.fillStyle(0x1a1a1a).fillRect(0, 0, 18, 22);
  g.fillStyle(0xffffff).fillRect(1, 1, 16, 20);
  g.fillStyle(0xe0b130).fillRect(1, 1, 16, 3);
  g.fillStyle(0x5a3b22).fillRect(3, 6, 5, 6);              // photo: curly dark hair
  g.fillStyle(0xe8c4a0).fillRect(4, 8, 3, 3);
  g.fillStyle(0x9a958a).fillRect(10, 6, 5, 1).fillRect(10, 9, 4, 1)
    .fillRect(3, 14, 12, 1).fillRect(3, 16, 10, 1).fillRect(3, 18, 11, 1);
  g.generateTexture('cv', 18, 22);

  // apply_btn 35x13: Jessica's shot in Stage 2 — an "APPLY" button, with
  // 5x7 letters so it reads at speed (the 3x5 version didn't).
  g.clear();
  g.fillStyle(0x0d1f40).fillRect(0, 0, 35, 13);
  g.fillStyle(0x1f5fc8).fillRect(1, 1, 33, 11);
  g.fillStyle(0x4f8ef0).fillRect(1, 1, 33, 1);             // highlight
  g.fillStyle(0x16469a).fillRect(1, 11, 33, 1);            // shade
  const FONT5x7 = {
    A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
    L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
    Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  };
  g.fillStyle(0xffffff);
  [...'APPLY'].forEach((ch, i) => FONT5x7[ch].forEach((row, y) => [...row].forEach((px, x) => {
    if (px === '#') g.fillRect(3 + i * 6 + x, 3 + y, 1, 1);
  })));
  g.generateTexture('apply_btn', 35, 13);

  g.clear(); // envelope_read 14x12: an envelope with a green tick (an application sent)
  g.fillStyle(0x1a1a1a).fillRect(0, 2, 14, 10);
  g.fillStyle(0xf4f1e8).fillRect(1, 3, 12, 8);
  g.fillStyle(0x2e9e5b).fillRect(3, 6, 2, 2).fillRect(5, 8, 2, 2).fillRect(7, 6, 2, 2).fillRect(9, 4, 2, 2);
  g.generateTexture('envelope_read', 14, 12);


  g.clear(); // inbox_window 150x160: the mail client, on the right of the arena
  g.fillStyle(0x0f1726).fillRect(4, 4, 146, 156);
  g.fillStyle(0xe9edf5).fillRect(0, 0, 146, 156);
  g.fillStyle(0x3b4a6b).fillRect(0, 0, 146, 14);
  g.fillStyle(0xe8604c).fillRect(134, 4, 7, 7);
  g.fillStyle(0xd7dded).fillRect(0, 14, 34, 142);         // folder list
  for (let r = 0; r < 9; r++) {
    g.fillStyle(r % 3 === 0 ? 0xd01c1c : 0x3b4a6b).fillRect(40, 22 + r * 14, 6, 6); // unread dots
    g.fillStyle(0xc5cde0).fillRect(50, 22 + r * 14, 80 - (r % 3) * 14, 6);
  }
  g.generateTexture('inbox_window', 150, 160);

  // job_window 150x160: the boss's target, a job board open on one posting.
  // The logo, title, company and meta lines are drawn over it by
  // RejectionSwarm (they change with every application); here the frame, the
  // Apply button (like the reference's) and the "About the job" lines.
  g.clear();
  g.fillStyle(0x0f1726).fillRect(4, 4, 146, 156);                  // shadow
  g.fillStyle(0x9aa3b5).fillRect(0, 0, 146, 156);                  // frame
  g.fillStyle(0xf7f8fb).fillRect(1, 15, 144, 140);                 // page
  g.fillStyle(0xd7dce6).fillRect(1, 1, 144, 13);                   // tab strip
  g.fillStyle(0xe8604c).fillRect(5, 5, 4, 4);                      // window dots
  g.fillStyle(0xe0b130).fillRect(11, 5, 4, 4);
  g.fillStyle(0x2e9e5b).fillRect(17, 5, 4, 4);
  g.fillStyle(0xf7f8fb).fillRect(26, 3, 46, 11);                   // the open tab
  g.fillStyle(0xe9ecf2).fillRect(6, 18, 134, 8);                   // the address bar
  g.fillStyle(0xc5cde0).fillRect(9, 21, 50, 2);
  g.fillStyle(0x0a66c2).fillRect(10, 84, 46, 15).fillRect(9, 85, 48, 13);  // Apply button
  g.fillStyle(0x4092e2).fillRect(11, 85, 44, 1);
  g.fillStyle(0x084c96).fillRect(11, 97, 44, 1);
  drawWord(g, 'APPLY', 14, 88, 0xffffff);
  g.fillStyle(0xffffff).fillRect(46, 88, 4, 1).fillRect(49, 88, 1, 4).fillRect(45, 92, 1, 1)
    .fillRect(46, 91, 1, 1).fillRect(47, 90, 1, 1).fillRect(48, 89, 1, 1); // ↗
  g.fillStyle(0x0a66c2).fillRect(62, 84, 34, 15);                  // Save (outlined)
  g.fillStyle(0xf7f8fb).fillRect(63, 85, 32, 13);
  g.fillStyle(0x9aa3b5).fillRect(10, 108, 70, 3);                  // "About the job"
  for (let r = 0; r < 4; r++) g.fillStyle(0xd7dce6).fillRect(10, 117 + r * 8, 126 - (r % 2) * 34, 3);
  g.generateTexture('job_window', 150, 160);

  // inbox_invite 150x160: the mail client open on the interview invitation.
  // The sender, subject, message and time slot are text drawn over it by
  // RejectionSwarm (from the last company she applied to); here the frame,
  // the header, the time-slot card and the ACCEPT button's place.
  g.clear();
  g.fillStyle(0x0f1726).fillRect(4, 4, 146, 156);                  // shadow
  g.fillStyle(0x1f7a44).fillRect(0, 0, 146, 156);                  // frame
  g.fillStyle(0x2e9e5b).fillRect(1, 1, 144, 13);                   // green title bar
  g.fillStyle(0xffffff).fillRect(5, 4, 9, 7);                      // a small envelope
  g.fillStyle(0x2e9e5b).fillRect(6, 5, 1, 1).fillRect(7, 6, 1, 1).fillRect(8, 7, 2, 1)
    .fillRect(10, 6, 1, 1).fillRect(11, 5, 1, 1);
  g.fillStyle(0xf7f8fb).fillRect(1, 15, 144, 140);                 // the message
  g.fillStyle(0xeef6f1).fillRect(1, 15, 144, 32);                  // header band
  g.fillStyle(0xd7dce6).fillRect(6, 47, 134, 1);                   // divider
  g.fillStyle(0xe0b130).fillRect(124, 19, 14, 14);                 // a gold seal
  g.fillStyle(0xf4d27a).fillRect(127, 22, 8, 8);
  g.fillStyle(0xeef2fb).fillRect(6, 100, 134, 16);                 // time-slot card
  g.fillStyle(0x2a4f9e).fillRect(6, 100, 3, 16);
  g.fillStyle(0x2e9e5b).fillRect(41, 126, 64, 22);                 // where ACCEPT sits
  g.generateTexture('inbox_invite', 150, 160);

  // Jessica's shot in Stage 2's run: her skills, as chips (one word a shot).
  // The APPLY button is kept for the boss. 13 px tall, 5x7 letters.
  for (const word of SKILLS) {
    const w = word.length * 6 + 7;
    g.clear();
    g.fillStyle(0x0a1020).fillRect(1, 0, w - 2, 13).fillRect(0, 1, w, 11);   // rounded outline
    g.fillStyle(0x1f3563).fillRect(1, 1, w - 2, 11);
    g.fillStyle(0x3f63a8).fillRect(2, 1, w - 4, 1);                          // highlight
    g.fillStyle(0x4fd1e8).fillRect(2, 5, 2, 3);                              // the tag's dot
    drawWord(g, word, 5, 3, 0xffffff);
    g.generateTexture(`skill_${word}`, w, 13);
  }

  // ats_shot 12 x 14: what the ATS filter spits out: a rejected CV, a page
  // with a red cross. 1 damage; jump the low ones, crouch under the high ones.
  g.clear();
  g.fillStyle(0x1a1a1a).fillRect(0, 0, 12, 14);
  g.fillStyle(0xffffff).fillRect(1, 1, 10, 12);
  g.fillStyle(0xc5cde0).fillRect(2, 3, 6, 1).fillRect(2, 5, 8, 1).fillRect(2, 7, 7, 1);
  for (let i = 0; i < 7; i++) g.fillStyle(0xd01c1c).fillRect(2 + i, 4 + i * 1.2, 2, 2).fillRect(8 - i, 4 + i * 1.2, 2, 2);
  g.generateTexture('ats_shot', 12, 14);

  // runway_tile 32 x 32: the landing scene's ground, all runway: asphalt, a
  // white edge line under a green rim, the centre dash, a light every tile.
  g.clear();
  g.fillStyle(0x3a3e48).fillRect(0, 0, 32, 32);
  g.fillStyle(0x15803d).fillRect(0, 0, 32, 2);
  g.fillStyle(0xf4f1e8).fillRect(0, 3, 32, 2);
  g.fillStyle(0xffd84a).fillRect(14, 0, 4, 2);                               // edge light
  g.fillStyle(0xffffff).fillRect(4, 15, 16, 2);                              // centre dash
  g.fillStyle(0x2f333c).fillRect(6, 24, 3, 1).fillRect(22, 9, 2, 1).fillRect(26, 28, 3, 1);
  g.generateTexture('runway_tile', 32, 32);

  // accept_runway 160 x 12: Stage 3's finish (in place of the flag), on the
  // arena floor: a runway with lights at both ends, ACCEPT OFFER painted on it.
  // Landing the paper plane on it ends the game: Jessica Landed a Job.
  g.clear();
  g.fillStyle(0x2b2f3a).fillRect(0, 2, 160, 10);
  g.fillStyle(0x15803d).fillRect(0, 0, 160, 2);                               // a green edge
  for (let x = 4; x < 156; x += 12) g.fillStyle(0xffffff).fillRect(x, 10, 6, 1); // centre dashes
  for (const x of [1, 156]) g.fillStyle(0xffd84a).fillRect(x, 3, 3, 3);       // lights
  drawWord(g, 'ACCEPT OFFER', 44, 3, 0xffffff);
  g.generateTexture('accept_runway', 160, 12);

  // accept_btn 64 x 22: the finish of Stage 2 (in place of the flag): the
  // invitation window's own ACCEPT button; walking into it accepts the interview.
  g.clear();
  g.fillStyle(0x0b2a17).fillRect(2, 0, 60, 22).fillRect(0, 2, 64, 18);
  g.fillStyle(0x2e9e5b).fillRect(2, 2, 60, 18);
  g.fillStyle(0x6fd49a).fillRect(3, 2, 58, 2);                               // highlight
  g.fillStyle(0x1f7a44).fillRect(3, 17, 58, 3);                              // shade
  drawWord(g, 'ACCEPT', 14, 7, 0xffffff);
  g.generateTexture('accept_btn', 64, 22);
}

/** Skills Jessica fires in Stage 2's run (textures skill_<WORD>). */
export const SKILLS = Object.freeze(['SQL', 'PYTHON', 'EXCEL', 'TEAMWORK']);

// 5x7 capitals for in-world labels that must read at speed.
const FONT5x7 = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
};

function drawWord(g, word, x, y, color) {
  g.fillStyle(color);
  [...word].forEach((ch, i) => FONT5x7[ch].forEach((row, dy) => [...row].forEach((px, dx) => {
    if (px === '#') g.fillRect(x + i * 6 + dx, y + dy, 1, 1);
  })));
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

/** Jessica's words in the thesis defence: a speech balloon with "…", 14x10. */
export function drawSpeech(g, key) {
  g.clear();
  g.fillStyle(0x1a1a1a).fillRoundedRect(0, 0, 14, 8, 3);
  g.fillStyle(0xffffff).fillRoundedRect(1, 1, 12, 6, 2);
  g.fillTriangle(3, 6, 6, 6, 2, 10); // tail, pointing back at her
  g.fillStyle(0x1a1a1a).fillRect(4, 4, 1, 1).fillRect(7, 4, 1, 1).fillRect(10, 4, 1, 1);
  g.generateTexture(key, 14, 10);
}

/**
 * The panel's projectiles (§8, playtest): questions and exclamations instead of
 * red pen and paper. Pixel glyphs with a dark outline so they read on any wall.
 *   ex_small 8x14 "!" (volley)   ex_big 18x32 "!" (slam)
 *   q_small 10x14 "?" (fan)      q_big 22x32 "?" (follows you; answer it)
 */
export function drawGlyphs(g) {
  const glyph = (key, w, h, color, cells, px) => {
    g.clear();
    for (const pass of [0, 1]) { // outline, then fill
      g.fillStyle(pass ? color : 0x1a1a1a);
      for (const [cx, cy] of cells) {
        const o = pass ? 0 : 1;
        g.fillRect(cx * px + 1 - o, cy * px + 1 - o, px + 2 * o, px + 2 * o);
      }
    }
    g.generateTexture(key, w, h);
  };
  // 3x6 "!" and 4x6 "?" on a cell grid
  const EXCL = [[1, 0], [1, 1], [1, 2], [1, 3], [1, 5]];
  const QUES = [[0, 0], [1, 0], [2, 0], [3, 1], [2, 2], [1, 3], [1, 5]];
  // Whole-pixel cells only: fractional rects would blur under pixelArt.
  glyph('ex_small', 8, 14, 0xe8604c, EXCL, 2);
  glyph('q_small', 10, 14, 0xffd84a, QUES, 2);
  glyph('ex_big', 18, 32, 0xd01c1c, EXCL, 5);
  glyph('q_big', 22, 32, 0xffd84a, QUES, 5);

  // idea_bolt 20x12: Jessica's shot in Stage 1, a bolt of an idea: a zig-zag
  // of lightning (yellow, white-hot core, dark outline) with two sparks
  // trailing. Drawn pointing right; the game turns it to the aim.
  g.clear();
  const path = [[1, 8], [7, 4], [10, 7], [18, 2]];
  const stamp = (size, color) => {
    g.fillStyle(color);
    for (let i = 0; i < path.length - 1; i++) {
      const [x0, y0] = path[i];
      const [x1, y1] = path[i + 1];
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let k = 0; k <= n; k++) {
        const x = Math.round(x0 + ((x1 - x0) * k) / n);
        const y = Math.round(y0 + ((y1 - y0) * k) / n);
        g.fillRect(x - Math.floor(size / 2), y - Math.floor(size / 2), size, size);
      }
    }
  };
  stamp(4, 0x5a3a00);   // outline
  stamp(2, 0xffd84a);   // the bolt
  stamp(1, 0xffffff);   // its white-hot core
  g.fillStyle(0xffd84a).fillRect(0, 2, 2, 2).fillRect(3, 10, 1, 1); // sparks behind
  g.generateTexture('idea_bolt', 20, 12);

  // enemy_shot 14x14: what an exam paper spits at her: a crumpled ball of
  // paper with a red "F" (a failing grade). Was a plain red rectangle.
  g.clear();
  g.fillStyle(0x1a1a1a).fillRect(3, 1, 8, 12).fillRect(1, 3, 12, 8).fillRect(2, 2, 10, 10);
  g.fillStyle(0xf4f1e8).fillRect(4, 2, 6, 10).fillRect(2, 4, 10, 6).fillRect(3, 3, 8, 8);
  g.fillStyle(0xc9c3b4).fillRect(3, 9, 2, 1).fillRect(9, 3, 2, 1).fillRect(10, 8, 1, 2); // creases
  g.fillStyle(0xd01c1c).fillRect(5, 4, 1, 6).fillRect(5, 4, 4, 1).fillRect(5, 6, 3, 1);  // F
  g.generateTexture('enemy_shot', 14, 14);
}

/** A cited argument (1 KN): a big gold-edged balloon with quote marks, 24x16. */
export function drawCitation(g, key) {
  g.clear();
  g.fillStyle(0x1a1a1a).fillRoundedRect(0, 0, 24, 13, 4);
  g.fillStyle(0xe0b130).fillRoundedRect(1, 1, 22, 11, 3);
  g.fillStyle(0xffffff).fillRoundedRect(3, 3, 18, 7, 2);
  g.fillStyle(0xe0b130).fillTriangle(4, 11, 9, 11, 2, 16);
  g.fillStyle(0x1a1a1a).fillRect(6, 4, 2, 3).fillRect(9, 4, 2, 3).fillRect(14, 4, 2, 3).fillRect(17, 4, 2, 3); // “ ”
  g.generateTexture(key, 24, 16);
}

/** Lectern 32x36 (TUNING.BOSS.LECTERN_H). The finish flag is drawIrishFlag(). */
/**
 * The examination hall's ceiling, 480 x 120, drawn above bg_hall (it had none:
 * the sky showed over the walls). Cream plaster in coffers between dark wood
 * beams, a moulded cornice along the bottom where it meets the walls.
 */
export function drawHallCeiling(g, key) {
  const W = 480;
  const H = 120;
  g.clear();
  g.fillStyle(0x4a3220).fillRect(0, 0, W, H);                       // the roof's timber, high up
  g.fillStyle(0xd9cfb5).fillRect(0, 40, W, H - 40);                 // plaster
  for (let x = 0; x < W; x += 60) {                                  // coffers
    for (const y of [48, 80]) {
      g.fillStyle(0xc4b99c).fillRect(x + 8, y, 44, 24);
      g.fillStyle(0xe6ddc6).fillRect(x + 10, y + 2, 40, 2);
    }
  }
  for (let x = 0; x < W; x += 120) {                                 // beams
    g.fillStyle(0x6b4a2e).fillRect(x, 32, 14, H - 32);
    g.fillStyle(0x86603d).fillRect(x + 2, 32, 3, H - 32);
  }
  g.fillStyle(0x6b4a2e).fillRect(0, 32, W, 10);                     // the top beam
  g.fillStyle(0x6b4a2e).fillRect(0, H - 14, W, 14);                 // cornice
  g.fillStyle(0x86603d).fillRect(0, H - 14, W, 3);
  for (let x = 2; x < W; x += 8) g.fillStyle(0x4a3220).fillRect(x, H - 8, 4, 4); // dentils
  g.generateTexture(key, W, H);
}

export function drawHallProps(g) {
  g.clear();
  g.fillStyle(0x5a3b22).fillRect(4, 8, 24, 28);
  g.fillStyle(0x8a5e38).fillRect(0, 0, 32, 10);
  g.fillStyle(0x6b4a2e).fillRect(8, 14, 16, 18);
  g.generateTexture('lectern', 32, 36);

}

// --- Stage 3: the interview (docs/stage3-design.md) ------------------------

/** Stage 3 tileset strip (placeholder): editor gutter block, meeting-room floor, two void tiles. */
export function drawStage3Tileset(g, key) {
  g.clear();
  g.fillStyle(0x252526).fillRect(0, 0, 32, 32);          // 0 a block of code
  g.fillStyle(0x569cd6).fillRect(0, 0, 32, 3);           //   lit top edge = running line
  g.fillStyle(0x3c3c3c).fillRect(0, 3, 6, 29);           //   gutter
  g.fillStyle(0x6a9955).fillRect(9, 8, 14, 2);
  g.fillStyle(0xce9178).fillRect(9, 15, 18, 2);
  g.fillStyle(0xdcdcaa).fillRect(12, 22, 10, 2);
  g.fillStyle(0x5c4a3a).fillRect(32, 0, 32, 32);         // 1 meeting-room carpet
  g.fillStyle(0x7a6450).fillRect(32, 0, 32, 3);
  g.fillStyle(0x4f4033).fillRect(36, 10, 4, 4).fillRect(50, 20, 4, 4);
  g.fillStyle(0x111111).fillRect(64, 0, 64, 32);         // 2,3 the void
  g.fillStyle(0x252526).fillRect(128, 0, 32, 32);        // 4 ground fill (below the top row)
  g.fillStyle(0x3c3c3c).fillRect(128, 0, 6, 32);
  g.generateTexture(key, 160, 32);
}

/** Stage 3 background (placeholder): a dark code editor, LeetCode style. 400x240. */
export function drawEditorPanel(g, key) {
  const { w, h, extend } = STREET_PANEL;
  g.clear();
  g.fillStyle(0x1e1e1e).fillRect(0, 0, w, h + extend);
  g.fillStyle(0x2d2d30).fillRect(0, 0, w, 14);            // tabs
  g.fillStyle(0x1e1e1e).fillRect(8, 2, 70, 12);
  g.fillStyle(0x007acc).fillRect(8, 2, 70, 2);
  g.fillStyle(0x252526).fillRect(0, 14, 28, h - 14);      // line-number gutter
  const COLORS = [0x569cd6, 0x9cdcfe, 0xce9178, 0xdcdcaa, 0x6a9955, 0xc586c0];
  for (let r = 0; r < 11; r++) {
    const y = 22 + r * 13;
    g.fillStyle(0x5a5a5a).fillRect(8, y, 10, 3);          // line number
    const indent = [0, 1, 2, 2, 3, 2, 1, 2, 3, 1, 0][r] * 14;
    let x = 40 + indent;
    for (let t = 0; t < 4 - (r % 3); t++) {
      const tw = 14 + ((r * 7 + t * 11) % 30);
      g.fillStyle(COLORS[(r + t) % COLORS.length]).fillRect(x, y, tw, 4);
      x += tw + 6;
    }
  }
  g.fillStyle(0x252526).fillRect(270, 30, 120, 110);      // the problem panel, right
  g.fillStyle(0x3c3c3c).fillRect(270, 30, 120, 12);
  g.fillStyle(0x2ea043).fillRect(278, 120, 40, 12);       // "Run" / "Submit"
  g.fillStyle(0x9a9a9a).fillRect(278, 50, 90, 3).fillRect(278, 58, 100, 3).fillRect(278, 66, 70, 3);
  g.fillStyle(0x007acc).fillRect(0, 168, w, h - 168 + extend); // status bar = running line
  g.fillStyle(0x1f8ad2).fillRect(0, 168, w, 2);
  g.generateTexture(key, w, h + extend);
}

/** The interview room, 480x180: a meeting room with a whiteboard and a window. */
export function drawOfficePanel(g, key) {
  const { w, h } = HALL_PANEL;
  g.clear();
  g.fillStyle(0xd8d4cc).fillRect(0, 0, w, h);
  g.fillStyle(0xbdb7ab).fillRect(0, 150, w, 30);          // skirting
  g.fillStyle(0xf7f7f4).fillRect(40, 24, 150, 90);        // whiteboard
  g.lineStyle(2, 0x8d8d8d).strokeRect(40, 24, 150, 90);
  g.fillStyle(0x2a6fdb).fillRect(52, 38, 60, 2).fillRect(52, 46, 90, 2);
  g.fillStyle(0xd01c1c).fillRect(52, 60, 30, 2).fillRect(90, 70, 40, 2);
  g.lineStyle(1, 0x2a6fdb).strokeRect(120, 60, 50, 30);  // a tree on the whiteboard
  g.fillStyle(0x9fc3dc).fillRect(250, 20, 170, 100);      // window: Dublin, grey
  g.fillStyle(0x7f9fb6).fillRect(250, 80, 170, 40);
  g.lineStyle(3, 0xf2f2f2).strokeRect(250, 20, 170, 100).lineBetween(335, 20, 335, 120);
  g.fillStyle(0x3b6e3b).fillRect(440, 110, 18, 40);       // a plant
  g.fillStyle(0x8a5e38).fillRect(442, 140, 14, 10);
  g.generateTexture(key, w, h);
}

/**
 * Interviewers, 48x64, behind a desk. 'recruiter' (smile, clipboard),
 * 'techLead' (hoodie, laptop glow), 'manager' (shirt and tie, mug).
 */
export function drawInterviewer(g, key, variant) {
  g.clear();
  const body = { recruiter: 0xc2410c, techLead: 0x3f3f46, manager: 0xe5e7eb }[variant];
  g.fillStyle(body).fillRect(8, 28, 32, 36);
  g.fillStyle(0xe8c4a0).fillRect(16, 8, 16, 18);                 // face
  if (variant === 'recruiter') {
    g.fillStyle(0x6b3a1f).fillRect(14, 4, 20, 8).fillRect(12, 8, 4, 18).fillRect(32, 8, 4, 18); // long hair
    g.fillStyle(0x1a1a1a).fillRect(19, 15, 2, 2).fillRect(27, 15, 2, 2);
    g.fillStyle(0xb91c1c).fillRect(20, 20, 8, 2);                // big smile
    g.fillStyle(0xf4f1e8).fillRect(30, 34, 10, 14);              // clipboard
  } else if (variant === 'techLead') {
    g.fillStyle(0x27272a).fillRect(12, 4, 24, 8).fillRect(10, 8, 6, 22).fillRect(32, 8, 6, 22); // hood
    g.fillStyle(0x1a1a1a).fillRect(17, 14, 14, 4);               // glasses
    g.fillStyle(0x7dd3fc).fillRect(18, 15, 4, 2).fillRect(26, 15, 4, 2);
    g.fillStyle(0x4b5563).fillRect(20, 22, 8, 1);                // flat mouth
  } else {
    g.fillStyle(0x9ca3af).fillRect(16, 4, 16, 6);                // grey hair
    g.fillStyle(0x1a1a1a).fillRect(19, 15, 2, 2).fillRect(27, 15, 2, 2);
    g.fillStyle(0x6b4a2e).fillRect(20, 21, 8, 1);
    g.fillStyle(0x1e3a8a).fillRect(22, 28, 4, 20);               // tie
    g.fillStyle(0xf4f1e8).fillRect(34, 36, 8, 9);                // mug
  }
  g.generateTexture(key, 48, 64);
}

/** Stage 3 props and minions (placeholder art; bodies in PLACEHOLDERS). */
export function drawStage3Props(g) {
  // code_shot 22x11: Jessica's shot in Stage 3, "</>" in 5x7 pixel letters.
  g.clear();
  g.fillStyle(0x0b2b14).fillRect(0, 0, 22, 11);
  g.fillStyle(0x14532d).fillRect(1, 1, 20, 9);
  const CODE = {
    '<': ['...#.', '..#..', '.#...', '#....', '.#...', '..#..', '...#.'],
    '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
    '>': ['.#...', '..#..', '...#.', '....#', '...#.', '..#..', '.#...'],
  };
  g.fillStyle(0x4ade80);
  [...'</>'].forEach((ch, i) => CODE[ch].forEach((row, y) => [...row].forEach((px, x) => {
    if (px === '#') g.fillRect(2 + i * 6 + x, 2 + y, 1, 1);
  })));
  g.generateTexture('code_shot', 22, 11);

  // star_answer 20x20: K, a STAR answer: a gold star in a balloon.
  g.clear();
  g.fillStyle(0x1a1a1a).fillCircle(10, 10, 10);
  g.fillStyle(0xfff7d6).fillCircle(10, 10, 9);
  g.fillStyle(0xe0b130);
  const star = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 3.2 : 7.5;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    star.push({ x: 10 + Math.cos(a) * r, y: 10 + Math.sin(a) * r });
  }
  g.fillPoints(star, true);
  g.generateTexture('star_answer', 20, 20);

  // bracket 10x16: "{" from the whiteboard, red.
  g.clear();
  g.fillStyle(0x1a1a1a).fillRect(3, 0, 7, 16);
  g.fillStyle(0xf87171).fillRect(5, 1, 4, 2).fillRect(4, 2, 2, 5).fillRect(2, 7, 3, 2)
    .fillRect(4, 9, 2, 5).fillRect(5, 13, 4, 2);
  g.generateTexture('bracket', 10, 16);

  // Minions.
  g.clear(); // pandas 32x20: a red squiggle with an "x" — crawls
  g.fillStyle(0xef4444);
  for (let x = 2; x < 30; x++) g.fillRect(x, 12 + Math.round(Math.sin(x * 0.8) * 3), 1, 3);
  g.fillStyle(0xffffff).fillRect(13, 2, 2, 2).fillRect(17, 2, 2, 2).fillRect(15, 4, 2, 2)
    .fillRect(13, 6, 2, 2).fillRect(17, 6, 2, 2);
  g.generateTexture('pandas', 32, 20);

  g.clear(); // cloudTimeout 24x24: a stopwatch
  g.fillStyle(0x1a1a1a).fillCircle(12, 13, 11);
  g.fillStyle(0xfafafa).fillCircle(12, 13, 9);
  g.fillStyle(0x1a1a1a).fillRect(10, 0, 4, 3).fillRect(11, 6, 2, 7).fillRect(12, 12, 5, 2);
  g.generateTexture('cloudTimeout', 24, 24);

  g.clear(); // overfitBot 32x32: a head with an open mouth and a "?" bubble
  g.fillStyle(0x6d28d9).fillRect(8, 14, 18, 18);
  g.fillStyle(0xe8c4a0).fillRect(9, 4, 16, 12);
  g.fillStyle(0x1a1a1a).fillRect(12, 8, 2, 2).fillRect(20, 8, 2, 2).fillRect(15, 12, 4, 3);
  g.fillStyle(0xffffff).fillRect(24, 0, 8, 8);
  g.fillStyle(0x1a1a1a).fillRect(26, 1, 4, 1).fillRect(29, 2, 1, 2).fillRect(27, 4, 2, 1).fillRect(27, 6, 1, 1);
  g.generateTexture('overfitBot', 32, 32);

  g.clear(); // numpy 24x24: a beetle with "+1" on its back
  g.fillStyle(0x1a1a1a).fillEllipse(12, 15, 22, 16);
  g.fillStyle(0xeab308).fillEllipse(12, 15, 18, 12);
  g.fillStyle(0x1a1a1a).fillRect(6, 14, 5, 1).fillRect(8, 12, 1, 5).fillRect(14, 11, 1, 7).fillRect(13, 12, 1, 1);
  g.fillRect(4, 6, 2, 4).fillRect(18, 6, 2, 4); // antennae
  g.generateTexture('numpy', 24, 24);

  g.clear(); // desk 260x34: the interview table, front edge
  g.fillStyle(0x3f2a1a).fillRect(0, 0, 260, 34);
  g.fillStyle(0x6b4a2e).fillRect(0, 0, 260, 6);
  g.fillStyle(0x553a24).fillRect(8, 10, 244, 20);
  g.generateTexture('desk', 260, 34);
}

/**
 * Text projectiles (canvas text, crisp at 1x): the interviewers' questions and
 * the minion's bubble. Needs the scene, not a Graphics.
 */
export function drawTextTextures(scene) {
  const make = (key, text, { color, bg, border, size = 8, padX = 3, padY = 2, bold = false }) => {
    const font = `${bold ? 'bold ' : ''}${size}px monospace`;
    const probe = document.createElement('canvas').getContext('2d');
    probe.font = font;
    const w = Math.ceil(probe.measureText(text).width) + padX * 2 + 2;
    const h = size + padY * 2 + 2;
    const tex = scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext();
    ctx.fillStyle = border;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = bg;
    ctx.fillRect(1, 1, w - 2, h - 2);
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';
    ctx.fillText(text, padX + 1, padY + 1);
    tex.refresh();
  };
  make('tellme', 'Tell me...', { color: '#1a1a1a', bg: '#f5f3ff', border: '#6d28d9' });
  make('overfit', 'acc 100%?', { color: '#1a1a1a', bg: '#e0f2fe', border: '#2a4f9e' }); // the overfit bot's boast
  make('tellme_big', 'Tell me about yourself', { color: '#1a1a1a', bg: '#ffffff', border: '#c2410c', size: 9, padY: 4 });
  make('big_o', 'O(n²)', { color: '#ffffff', bg: '#b91c1c', border: '#1a1a1a', size: 9, bold: true });
  make('five', '5 yrs?', { color: '#1a1a1a', bg: '#fde68a', border: '#1a1a1a', size: 9, bold: true });
}

/**
 * The finish flag of every stage: Ireland's tricolour (green, white, orange,
 * 2:1) waving on a silver pole with a gold finial. FLAG_FRAMES frames of
 * 32 x 48; the cloth is fixed at the pole and waves more toward its free end.
 * Drawn in code so the colours are exact. Needs the scene (canvas texture).
 */
export const FLAG_FRAMES = 6;
const CLOTH_W = 27;
const CLOTH_H = 14;

export function drawIrishFlag(scene, key = 'flag') {
  const STRIPES = ['#169b62', '#ffffff', '#ff883e']; // green, white, orange
  return drawWavingFlag(scene, key, (x) => STRIPES[Math.min(2, Math.floor((x / CLOTH_W) * 3))]);
}

/**
 * Brazil's flag (the celebration: Jessica is Brazilian), the same size and
 * wave as the Irish one: green, a yellow rhombus, the blue globe with its
 * white band. `y` runs over the 12 rows inside the dark edges.
 */
export function drawBrazilFlag(scene, key = 'flag_brazil') {
  const cx = (CLOTH_W - 1) / 2;
  const cy = (CLOTH_H - 3) / 2;
  return drawWavingFlag(scene, key, (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    if (dx * dx + dy * dy <= 3.4 * 3.4) {
      return Math.abs(dy - (dx * dx * 0.05 - 0.6)) < 0.6 ? '#ffffff' : '#002776'; // the band, curved
    }
    if (Math.abs(dx) / (cx - 1.5) + Math.abs(dy) / (cy + 0.2) <= 1) return '#ffdf00';
    return '#009c3b';
  });
}

/** A flag on a pole, waving: `colorAt(x, y)` paints the cloth. */
function drawWavingFlag(scene, key, colorAt) {
  const W = 32;
  const H = 48;
  const tex = scene.textures.createCanvas(key, W * FLAG_FRAMES, H);
  const ctx = tex.getContext();
  const px = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); };
  const shade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16);
    const ch = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
    return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
  };
  for (let f = 0; f < FLAG_FRAMES; f++) {
    const ox = f * W;
    // pole and finial
    ctx.fillStyle = '#5b6170'; ctx.fillRect(ox + 2, 3, 3, H - 3);
    ctx.fillStyle = '#c9ced8'; ctx.fillRect(ox + 3, 3, 1, H - 3);
    ctx.fillStyle = '#7a5a12'; ctx.fillRect(ox + 1, 0, 5, 4);
    ctx.fillStyle = '#e0b130'; ctx.fillRect(ox + 2, 0, 3, 3);
    const phase = (f / FLAG_FRAMES) * Math.PI * 2;
    for (let x = 0; x < CLOTH_W; x++) {
      const reach = x / (CLOTH_W - 1);                       // 0 at the pole, 1 at the free end
      const wave = Math.sin(phase - x * 0.42);
      const dy = Math.round(wave * 2.2 * (0.25 + reach));
      const slope = Math.cos(phase - x * 0.42);              // folds catch the light or not
      const k = 0.86 + 0.16 * slope;
      const cx = ox + 5 + x;
      const top = 4 + dy;
      px(cx, top, '#1f2430');                                // dark edge top and bottom
      for (let y = 1; y < CLOTH_H - 1; y++) px(cx, top + y, shade(colorAt(x, y - 1), k));
      px(cx, top + CLOTH_H - 1, '#1f2430');
    }
    for (let y = 0; y < CLOTH_H; y++) px(ox + 5 + CLOTH_W, 4 + Math.round(Math.sin(phase - CLOTH_W * 0.42) * 2.2 * 1.25) + y, '#1f2430');
    tex.add(f, 0, ox, 0, W, H);
  }
  tex.refresh();
  return tex;
}
