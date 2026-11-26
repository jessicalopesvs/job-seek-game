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
  kn:       { w: 24, h: 24, color: 0xffd84a, rect: { x: 4, y: 4, w: 16, h: 16 } },  // knowledge
  cheer:    { w: 24, h: 24, color: 0xe8604c, rect: { x: 6, y: 2, w: 12, h: 20 } },  // a text from home (phone, heart)
  // Minions (§7). Rects match each enemy's body; the art replaces them in M6.
  child:      { w: 32, h: 32, color: 0xf2c230, rect: { x: 8, y: 6, w: 16, h: 26 } },  // yellow raincoat
  exam:       { w: 32, h: 32, color: 0xf4f1e8, rect: { x: 4, y: 2, w: 24, h: 28 } },  // exam sheet
  supervisor: { w: 32, h: 32, color: 0x7b6a4f, rect: { x: 7, y: 2, w: 18, h: 30 } },  // tweed
  book:       { w: 32, h: 32, color: 0x3a62b8, rect: { x: 3, y: 5, w: 26, h: 22 } },  // blue hardcover
  deadline:   { w: 48, h: 48, color: 0xe0a526, rect: { x: 6, y: 8, w: 36, h: 40 } },  // alarm clock
  enemy_shot:   { w: 14, h: 14, color: 0xd93030, custom: true },  // drawn in placeholderArt.drawGlyphs: a failing grade
  // Stage 2 minions (docs/stage2-design.md). Keys match CONTACT in ContactHurtbox.js.
  spamFilter: { w: 32, h: 32, color: 0x9aa3b5, rect: { x: 4, y: 2, w: 24, h: 28 } },  // "FILTERED" shield
  spinner:    { w: 24, h: 24, color: 0x7fb3ff, rect: { x: 2, y: 2, w: 20, h: 20 } },  // loading spinner
  ghost:      { w: 32, h: 32, color: 0x3a3a46, rect: { x: 7, y: 2, w: 18, h: 30 } },  // ghosting recruiter
  autoReply:  { w: 32, h: 32, color: 0x2aa198, rect: { x: 6, y: 4, w: 20, h: 28 } },  // auto-reply bot
  scam:       { w: 32, h: 32, color: 0xb8956a, rect: { x: 8, y: 2, w: 16, h: 30 } },  // job scammer (trench coat)
  ats_wall:   { w: 64, h: 128, color: 0x4a5060 },  // the boss fight's ATS filter wall
  // Stage 3's boss flight stand-ins (real art replaces them by key).
  cv_plane:          { w: 64, h: 32, color: 0xf4f1e8, rect: { x: 2, y: 10, w: 60, h: 12 } },
  balloon_recruiter: { w: 64, h: 96, color: 0xe0904a, rect: { x: 10, y: 4, w: 44, h: 88 } },
  drone_techLead:    { w: 96, h: 48, color: 0x2b3a67, rect: { x: 8, y: 10, w: 80, h: 30 } },
  jet_manager:       { w: 112, h: 56, color: 0xe9edf5, rect: { x: 4, y: 18, w: 104, h: 20 } },
  bg_flight:         { w: 480, h: 268, color: 0x9fd0f0 },
  // Stage 3 minions (docs/stage3-design.md). Drawn in placeholderArt.js
  // (custom: true): these entries only give their bodies.
  pandas: { w: 32, h: 20, color: 0xef4444, rect: { x: 2, y: 2, w: 28, h: 18 }, custom: true },
  cloudTimeout:      { w: 24, h: 24, color: 0xfafafa, rect: { x: 2, y: 3, w: 20, h: 20 }, custom: true },
  overfitBot:      { w: 32, h: 32, color: 0x6d28d9, rect: { x: 7, y: 4, w: 20, h: 28 }, custom: true },
  numpy:    { w: 24, h: 24, color: 0xeab308, rect: { x: 2, y: 4, w: 20, h: 20 }, custom: true },
  dropped_book: { w: 14, h: 8, color: 0x3a62b8 },
  examiner: { w: 48, h: 64, color: 0x2a2a2a },
});
