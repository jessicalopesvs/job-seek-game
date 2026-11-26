// Stand-in textures at the exact frame sizes of the real art (brief §10).
// Real spritesheets replace these keys later without code changes.
// `rect` (optional) draws the block inside part of the frame and leaves the rest
// transparent, so Jessica's block matches her physics body.
export const PLACEHOLDERS = Object.freeze({
  jessica:        { w: 48, h: 56, color: 0x2b3a67, rect: { x: 12, y: 10, w: 24, h: 44 } },
  jessica_crouch: { w: 48, h: 56, color: 0x2b3a67, rect: { x: 12, y: 30, w: 24, h: 24 } },
  jessica_dash:   { w: 48, h: 56, color: 0x5a76c9, rect: { x: 8, y: 14, w: 32, h: 36 } },
  jessica_hit:    { w: 48, h: 56, color: 0xe8a0a0, rect: { x: 12, y: 10, w: 24, h: 44 } },
  bullet:   { w: 10, h: 6, color: 0xfff3a0 },
  target:   { w: 24, h: 24, color: 0xd94f4f },
  platform: { w: 32, h: 32, color: 0x3f6b4a, rect: { x: 0, y: 0, w: 32, h: 8 } },  // green awning
  pontoon:  { w: 32, h: 32, color: 0x8a6a45, rect: { x: 0, y: 0, w: 32, h: 10 } }, // wooden deck
  mover:    { w: 32, h: 8, color: 0xb0b6bd },
  kn:       { w: 16, h: 16, color: 0xffd84a, rect: { x: 2, y: 2, w: 12, h: 12 } },  // knowledge
  coffee:   { w: 16, h: 16, color: 0x8b5a2b, rect: { x: 3, y: 2, w: 10, h: 13 } },  // takeaway cup
  // Minions (§7). Rects match each enemy's body; the art replaces them in M6.
  child:      { w: 32, h: 32, color: 0xf2c230, rect: { x: 8, y: 6, w: 16, h: 26 } },  // yellow raincoat
  exam:       { w: 32, h: 32, color: 0xf4f1e8, rect: { x: 4, y: 2, w: 24, h: 28 } },  // exam sheet
  supervisor: { w: 32, h: 32, color: 0x7b6a4f, rect: { x: 7, y: 2, w: 18, h: 30 } },  // tweed
  book:       { w: 32, h: 32, color: 0x3a62b8, rect: { x: 3, y: 5, w: 26, h: 22 } },  // blue hardcover
  deadline:   { w: 48, h: 48, color: 0xe0a526, rect: { x: 6, y: 8, w: 36, h: 40 } },  // alarm clock
  enemy_shot:   { w: 10, h: 6, color: 0xd93030 },  // red F
  dropped_book: { w: 14, h: 8, color: 0x3a62b8 },
  // Thesis Panel attacks (§8)
  question: { w: 10, h: 6, color: 0xe8604c },  // the supervisor's question
  sweep:    { w: 48, h: 8, color: 0xd01c1c },  // a red-pen stroke across a lane
  paper:    { w: 10, h: 8, color: 0xfaf7ee },  // loose paper from the fan
  strike:   { w: 12, h: 40, color: 0xd01c1c }, // the revision mark
  examiner: { w: 48, h: 64, color: 0x2a2a2a },
});
