# Art Guide — Help Jessica Get a Job

What every character and setting looks like, and what the game needs from each
piece of art. Use it to brief an artist or to write generator prompts.
Section references (§) point to [`game-design-js.md`](../game-design-js.md).

**Status:** only Jessica has real art. Everything else in the game is a coloured
stand-in drawn in code (`src/art/placeholderArt.js`, `src/config/placeholders.js`),
at the sizes listed here, so real art can replace it key by key.

---

## Rules for all art

- **Pixel art**, drawn at 1×. The game renders at 480 × 270 and scales up with
  nearest-neighbour (`pixelArt: true`), so no anti-aliasing or soft edges.
- **Side view, facing right (east).** The game mirrors sprites to face left.
- **Transparent background**, 1 px dark outline on characters so they read
  against the brick.
- **Every obstacle is a real thing** (§2). No generic monsters: each enemy is a
  piece of the job hunt, and what it does to Jessica is the joke.
- **The institution, not people, is the target.** The examiners are empty gowns
  (§8). Nobody real is caricatured.
- **Animations ship as horizontal strips of uniform frames** (§10). Separate
  frames are fine too: `npm run build-sprites` turns a PixelLab export into
  strips and levels the feet.
- **Feet on one line.** Within a character, the feet must sit on the same row in
  every grounded frame, or the sprite bobs when the animation changes.
- **Telegraphs are red.** Anything about to attack flashes red (the code tints
  it). Keep characters' base colours away from pure red so the warning reads.

### Shared palette

| Use | Hex |
|---|---|
| Sky (overcast Dublin) | `#9FB4C4` |
| Red brick / dark brick | `#9C4A3A` / `#7D3A2E` |
| Painted doors | `#1F6F5C` teal, `#C23B3B` red, `#2A4F9E` blue, `#E0B130` yellow |
| Pavement / cobble | `#8D8A83` / `#6F6A62` |
| Jessica's coat | navy `#2B3A67` |
| Hall walls / wood panelling | `#D9CFB5` / `#6B4A2E` |
| Academic gown / hood lining | `#1D1D26` / `#7A1F2B` |
| Danger, "!" | `#E8604C`, `#D01C1C` |
| Questions "?", KN, Comprehension bar | `#FFD84A`, `#E0B130` |

---

## Characters

### Jessica — the player ✅ (cozy look, `src/art/Jessica2`)

- **Look:** a young woman with long curly dark-brown hair, round glasses, a
  brown puffer jacket, blue jeans and white trainers, in the cozy style.
- **Made with:** PixelLab v2. `node tools/gen-jessica.mjs create`, then
  `animate`, `wait` and `download`. The character id and job ids are kept in
  `src/art/Jessica2/state.json`.
- **Scale:** generated on a 92 px canvas (about 62 px tall) and shrunk to a
  72 px cell (about 48 px tall) by `build_sprite_strips.py --cell 72`. The
  shrink uses a box filter, snaps colours back to her own palette and keeps
  the alpha crisp. That puts her on the game's scale (see "Scale" below).
  A character generated directly at 52 px lost her look (pink jacket, no
  glasses), so shrinking the approved one won.
- **Frame:** 72 × 72, feet at y = 62. Physics body 18 × 44 standing,
  18 × 24 crouched.
- **Build:** `python3 tools/build_sprite_strips.py src/art/Jessica2/export
  public/sprites/jessica-cozy --cell 72 --feet 62 --pick
  src/art/Jessica2/picks.json`. `picks.json` chooses the frames of each game
  animation:
  - **idle:** the `breathing-idle` template, a gentle breath.
  - **run:** `running-6-frames`.
  - **crouch_walk:** the low crouch frames.
  - **shoot_up / shoot_down:** the second tries.
  - **Loops** skip PixelLab's standing first frame.
- **Shots leave her hand:**
  - standing: 20 px ahead, 31 px up (`TUNING.SHOT_HEIGHT`)
  - crouched: 28 px ahead, 21 px up
  - diagonal: from the raised or lowered hand (`aimUp` / `aimDown` in
    `playerArt.js`)
- **Dancing Brazilian funk** (`dance_funk`, 8 frames at 9 fps), **facing the
  camera**: legs apart, squatting down to the beat, arms out and swaying. A
  PixelLab character animation (`DIRECTION=south node tools/gen-jessica.mjs
  animate dance_funk_front`, then `download`; the side-on version is kept in
  `src/art/JessicaDance/side/`). The loop is the dance twice, then **a full
  turn on the spot** made from her 8 PixelLab views (`src/art/JessicaDance/spin/`,
  front, left, back, right); built by `python3 tools/build_dance.py
  src/art/JessicaDance src/art/JessicaDance/spin` (24 frames). The dance
  skips the standing frame 0), frames in `src/art/JessicaDance/`, built by
  `python3 tools/build_dance.py src/art/JessicaDance` (centred on her feet so
  she doesn't slide). She dances when left standing 5 s with no keys
  (`IDLE_DANCE_AFTER`), and in the middle of the celebration.
- **Title screen:** she sips a coffee. It's a 9-frame PixelLab animation the
  author made (`src/art/JessicaCoffee`), built by
  `python3 tools/build_coffee_idle.py`.
- **Switch looks:** `JESSICA_LOOK` in `src/config/playerArt.js` is `'cozy'` or
  `'classic'` (the first export).

### Scale — everything against Jessica

About **29 px per metre**, fixed by the gameplay: 32 px tiles, a 46 px jump,
Jessica's 44 px hitbox, and Jessica herself about 48 px tall.

| Thing | Size |
|---|---|
| Jessica | ~48 px |
| an adult (supervisor) | 48 px frame, ~44 px tall |
| a child | 32 px |
| street doors | ~40 px: the street is a far parallax layer, so it's drawn at 72% (see below) |
| Bosses | **bigger on purpose:** the examiners are 64 × 96 (~86 px) |

Enemy hitboxes scale with their art (`fitBody` scales the stand-in's rect), so
a bigger sprite gets a proportionally bigger body.

### Minion animations (Stage 1)

`node tools/gen-minion-anims.mjs` animates each generated minion sprite (PixelLab
`animate-with-text-v3`); `tools/process-art.py` turns the frames into strips.
`ANIMATED` in `src/config/stageArt.js` loads them as spritesheets, and every
minion plays `<key>_move` on a loop from a random frame:
- the child runs
- the supervisor walks
- the Deadline waddles
- the book flaps

The exam stays a single image: the generator garbled the F between frames.
It already bobs in the air.

### Children — the childminding shift

- **Look:** small child in a bright yellow raincoat with the hood up and a
  backpack. Cheerful, not menacing. They never flash or pop: they can't be shot.
- **Frame:** 32 × 32, body 16 × 26 at the bottom of the frame.
- **Animations:** run 6, cling to a leg 4 (looping, while Jessica is slowed).
- **Behaviour to sell:** runs back and forth on the pavement; grabs Jessica's leg
  and holds her at 35% speed.
- **Prompt:** *"small child in a bright yellow raincoat with hood and a school
  backpack, running, side view, pixel art"*

### Surprise exam

- **Look:** a sheet of exam paper with a scowling face and a big red **F** in
  the corner, gently curling at the edges.
- **Frame:** 32 × 32, body 24 × 28. Floats 28–36 px above the ground.
- **Animations:** float/sway 4, telegraph shake 2 (it trembles before firing).
- **Fires:** a small red projectile straight ahead (a red mark or a tiny "F").
- **Prompt:** *"angry floating exam paper with a scowling face and a big red F
  grade, curled corners, side view, pixel art"*

### The Deadline

- **Look:** a twin-bell alarm clock with a panicking face and a calendar page
  stuck to it, walking on little legs.
- **Frame:** 48 × 48, body 36 × 40. **8 walk frames** (§10).
- **Animations:** walk 8; a faster gait or sweat drops as it speeds up is a
  bonus.
- **Behaviour to sell:** patrols and speeds up the longer you are near. It
  steals KN rather than hurting.
- **Prompt:** *"panicking twin-bell alarm clock with a calendar page stuck to
  it, walking on small legs, side view, pixel art"*

### Supervisor (minion)

- **Look:** older academic, grey hair, tweed jacket, holding a red marker out in
  front like a pointer.
- **Frame:** 32 × 32, body 18 × 30.
- **Animations:** idle 4, walk 6, push 3.
- **Behaviour to sell:** walks toward you and pushes you back, no damage:
  "revise it all again".
- **Prompt:** *"older professor with grey hair and a tweed jacket holding a red
  marker out in front, walking, side view, pixel art"*

### Flying book

- **Look:** a blue hardcover book with an angry face on the cover and paper
  pages flapping like wings.
- **Frame:** 32 × 32, body 26 × 22. Hovers high (96 px up): it is shot with the
  up-diagonal.
- **Animations:** flap 4, drop 2 (opens to let a book fall).
- **Also needs:** dropped book 14 × 8 (a small closed book lying on the ground).
- **Prompt:** *"angry blue hardcover book flying with paper pages as wings, side
  view, pixel art"*

### The Thesis Panel — three examiners (boss)

Three **empty academic gowns**, faceless, each with an object where the head
should be (§8). They stand on the floor **behind lecterns**: only the top
~28 px (head and shoulders) shows above a lectern, so that part carries the
character.

| | Supervisor | External examiner | Internal examiner |
|---|---|---|---|
| Head | glowing red eyes in darkness | one big eye in round glasses | a bundle of loose paper |
| Prop | a giant red marking pen | — | — |
| Fires | "!" volleys and the big "!" slam | the big "?" that follows you | a fan of small "?" |
| Personality beat | raises the pen | adjusts the glasses | leafs through papers |
| Lectern | right | middle | left |

- **Frame:** 48 × 64 each. **6 idle frames** each: the gown sways, the eyes pulse.
- **Animations:** idle 6, walk 6 (entering and leaving through the door), one
  personality beat 3–4, telegraph 2 (glow red).
- **Gown:** black `#1D1D26` with a burgundy hood lining `#7A1F2B`.
- **Prompt (supervisor):** *"empty black academic gown with no body or face,
  two glowing red eyes in the dark hood, holding a giant red marker pen, side
  view, pixel art"*. Swap the head for the other two.

### Projectiles and pickups

| Key | Size | Look |
|---|---|---|
| `bullet` | 10 × 6 | Jessica's shot: a pale yellow bolt |
| `speech` | 14 × 10 | Jessica's words in the boss fight: white speech balloon with "…" |
| `citation` | 24 × 16 | a cited source (costs 1 KN): bigger balloon, gold edge, quote marks “ ” |
| `ex_small` | 8 × 14 | "!" in red-orange (supervisor's volley) |
| `ex_big` | 18 × 32 | big red "!" (supervisor's slam) |
| `q_small` | 10 × 14 | "?" in yellow (internal's fan) |
| `q_big` | 22 × 32 | big yellow "?" (external's question; Jessica can answer it) |
| `kn` | 24 × 24 | knowledge: a small glowing book or lightbulb, yellow |
| `cheer` | 24 × 24 | a text from home: a pink phone with a heart on the screen (gives Motivation back; replaced the coffee, which belongs to Caffeine) ✅ |
| `flag` | 32 × 48, 6 frames | **the finish flag of every stage:** Ireland's tricolour (green `#169B62`, white, orange `#FF883E`, 2:1) waving on a silver pole with a gold finial. Drawn in code (`drawIrishFlag` in `placeholderArt.js`) so the colours are exact; plays `flag_wave` |

Glyphs stay upright while they fly, with a dark outline so they read on brick
and on wood.

---

## Stage 1 art — generated with PixelLab (cozy style)

Stage 1's art is generated through the PixelLab API in a cozy-game look: warm
soft palette, gentle shading, clean dark outlines on sprites.

- **Prompts and sizes:** `tools/art-stage1.json` (every prompt ends with the
  shared style line).
- **Generate:** put `PIXELLAB_API_KEY=...` in `.env.local` (git-ignored), then
  `node tools/gen-art.mjs stage1` (only missing images) or
  `node tools/gen-art.mjs stage1 book tile_cobble` (redo those). Raw images
  land in `src/art/stage1/raw/`. Each costs one PixelLab generation.
- **Process:** `python3 tools/process-art.py` writes the game files to
  `public/sprites/stage1/`:
  - extends the street panel to 400 × 240 (pavement colour)
  - widens the hall to 480 × 180 (right wall mirrored) and cuts the doorway
  - assembles the 128 × 32 tileset
  - shrinks the KN and the text from home (`cheer`) to 24 × 24 (16 was too small)
- **Drawn in code, not generated:** the awning, the pontoon and the moving
  platform. The generator kept adding perspective to flat strips, so
  `process-art.py` draws them in matching colours.
- **In the game:** `src/config/stageArt.js` lists the keys. Preload swaps each
  stand-in texture for its PNG under the same key, so gameplay code doesn't
  change. Set `enabled: false` there to see the stand-ins again.

---

### The Stage 1 street, sky and rain

`tools/process-art.py` builds the street from the PixelLab image:
- **Sky:** transparent. A separate overcast sky (`bg_sky`, with rain streaks
  and the city far off) sits behind it, with slower parallax.
- **Roof:** rebuilt as one continuous band, with the two chimneys put back.
- **Pavement:** the generated one was drawn in perspective, so it's replaced
  by a flat, wet one (slabs, a kerb, puddles).
- **Storeys:** the top storey is cut, leaving two, so the sky shows.
- **Light:** the facade is cooled a little for the rain.
- **Scale:** the panel is shrunk to 72% (288 × 188, running line at y = 130).

It **repeats** instead of mirroring: mirroring turned the roof and the
pavement's lines into V shapes where two copies met. Both street and sky have
vertical parallax at 0.5, so on the staircase they rise with the camera
instead of being buried by the steps.

**Rain:** `createRain()` in `src/level/weather.js` adds light, slanting rain
over the view. It's on in Stage 1 (`weather: 'rain'`) and on the title, and
stops while Jessica is inside the hall.

**Scenery (not playable, no collisions):** `src/level/ambient.js`.
- **Bus:** a double-decker in today's colours, yellow with green details (a
  green lower skirt). PixelLab, no text or logo; `bus`, 150 × 67. It drives along the far street every 14–24 s, with a slight bounce. It's
  cropped so it never shows past the hall.
- **Luas tram:** a Dublin light-rail tram in the Luas spirit (three linked
  carriages, silver with a yellow stripe and front, dark windows,
  pantographs; no text or logo). PixelLab; `tram`, 250 × 39. It glides the
  other way (left to right) every 18–30 s on the far lane, a few px up and
  behind the bus, so the two cross; no bounce. Cropped at the hall like the bus.
- **Seagulls:** `gull`, 22 px, 5 flapping frames played back and forth. They
  cross the sky alone, in pairs or in threes every 6–13 s.

Both run on the street and on the title.

**Past the hall:** the stretch to the flag is outdoors again:
- the ground is cobbles; the hall's parquet stops at the arena
- the street is trimmed at the hall's right edge, so behind the flag there's
  only the sky

## Settings

### Stage 1 street — the whole run (§6)

**One background for the whole run.** Jessica crosses the city in one continuous
block, so nothing changes until the examination hall. An earlier build had four
backgrounds and it never felt like a place.

- **Look:** Dublin Victorian red-brick terraces with brightly painted front
  doors, fanlights over the doors, white sash windows, and ground-floor
  shopfronts on alternate houses. Grey slate roofline.
- **Flat orthographic side elevation, no perspective, no vanishing point** (§6).
  Always say this in a generator prompt.
- **Panel:** 400 × 180. The game extends it to 400 × 240 by stretching the
  pavement colour 60 px down, sampled from the pavement, not the last row (that
  row is usually the outline and would show as a black skirt through every pit).
- **Panels mirror:** each panel is followed by its mirror image, so the right
  edge always meets itself. Design the edges to work flipped.
- **Pavement line** sits at y = 168 in the panel; it lines up with the street.
- **Parallax:** scrolls at 0.6× the camera.
- **Prompt:** *"Dublin Victorian red brick terraced houses with brightly painted
  front doors, fanlights, white sash windows and ground-floor shopfronts, flat
  orthographic side elevation, no perspective, no vanishing point, overcast
  daylight, pixel art"*

### The four beats, carried by tiles and props

The background stays the same; the ground and props tell the beats apart.

| Beat | Setting | What shows it |
|---|---|---|
| 1 | Terrace street with shopfronts | cobbles, green shop awnings (platforms), a shopfront step |
| 2 | Liffey quays | **a white iron footbridge** over the river (Ha'penny style), then a wooden pontoon and a small moving platform ferrying across |
| 3 | Staircase to the college | the cobbles step up, one tile at a time |
| 4 | Final stretch to the hall door | flat cobbles, one small gap |

### Tileset — 32 × 32, one ground material (§6)

| Tile | Look |
|---|---|
| Cobblestone | the only ground in the run: grey setts, worn lighter top edge (the running line) |
| Hall floor | warm wooden parquet |
| Water surface / deep water | the Liffey, drawn in code (`process-art.py`): dark green-teal getting darker down, ripple troughs with lit edges, a pale wavy waterline (sky shows above it) |
| Bridge deck (`b`) | planks on top of a white cast-iron girder with a lattice. `LevelBuilder.drawBridges` adds the arch under it (springing from the water at both banks, lattice spandrels) and a railing with three lamp arches and lanterns on top |
| Awning | green shop awning, 8 px thick at the top of the cell; one-way platform |
| Pontoon | wooden deck 10 px thick at the top of the cell, floats drawn below |
| Moving platform | 32 × 8, grey metal or a small boat deck |

### The examination hall — boss arena (§8)

- **Size:** 480 × 180, exactly one screen; the floor is at the bottom edge.
- **Look:** tall Georgian sash windows with rain running down them, the IFSC
  towers visible through the glass (Dublin's financial district), cream walls,
  dark wood panelling along the bottom, a polished parquet floor.
- **Double door on the right of the frame.** Everything new enters from the
  right, because Jessica has come from the left all stage. The door is a
  separate 52 × 110 sprite so it can shake; the background shows a dark doorway
  behind it.
- **Three lecterns**, 32 × 36, wood, slanted tops. The examiners stand behind
  them.
- **The floor is flat.** Nothing in the art should look like a platform.
- **Prompt:** *"interior of an old university examination hall, tall Georgian
  sash windows with rain and modern glass office towers outside, wood
  panelling, parquet floor, wooden double door on the right, flat orthographic
  side elevation, no perspective, pixel art"*

### Title screen

Reuses the street background drifting slowly, the cobble ground and Jessica's
idle animation. No extra art needed; a logo for "HELP JESSICA / GET A JOB" is
optional.

---

## Stage 2 — Sending Applications (real art except the envelopes)

Sizes are set against Jessica (~48 px tall): people a little taller (~51–56 px,
60 px frames), the bot, shield and spinner about two-thirds to nine-tenths of her.


Inside a laptop. Same rules as Stage 1: one background for the run (a desktop
wallpaper with windows, the taskbar as the running line), flat elevation, 32 × 32
tiles. Design: [`stage2-design.md`](stage2-design.md). Real art: prompts in
`tools/art-stage2.json` (`node tools/gen-art.mjs stage2`), then
`python3 tools/process-art-stage2.py` writes `public/sprites/stage2/`.

| Key | Size | Look |
|---|---|---|
| `spamFilter` | 48 × 48 (~42 px) | a floating grey window-shaped shield with a yellow hazard stripe (the "blocked" flash says FILTERED) ✅ |
| `spinner` | 32 × 32 (~28 px) | a loading spinner: a ring of dots, one bright cyan, a sleepy face in the middle ✅ |
| `ghost` | 60 × 60 frames (~56 px) | a friendly recruiter, full body at adult height: slate-blue blazer, lanyard, tablet; a 7-frame walk cycle (`STAGE=stage2 node tools/gen-minion-anims.mjs ghost`); this generation faced left, so processing flips it (check the facing after any regeneration) ✅ |
| `ghost_sheet` | 60 × 60 (~38 px) | what the recruiter turns into while ghosting: a bedsheet ghost, black oval eyes, still wearing the lanyard; shown at 55% opacity ✅ |
| `autoReply` | 48 × 48 frames (~39 px) | a friendly-looking teal robot with a mail slot for a mouth; a 5-frame stomp cycle ✅ |
| `scam` | 60 × 60 frames (~51 px) | the job scammer: beige trench coat, fedora, sunglasses, thin moustache, a fan of cash; 7-frame walk ✅ |
| `ats_wall` | 64 × 128 | the boss fight's ATS filter: a steel gate with a padlock, hazard stripes and "ATS" stamped on the top beam ✅ |
| `envelope` | 14 × 10 | white envelope, red seal (rejection) |
| `thanks` | 14 × 10 | pale blue envelope, blue seal ("thank you for applying") |
| `apply_btn` | 43 × 13 | Jessica's shot at Stage 2's boss (only there): a rounded blue "APPLY ↗" pill like a job board's button, white 5 × 7 letters (must read at speed); drawn in `tools/process-art-stage2.py` ✅ |
| `skill_<WORD>` | (6 × letters + 7) × 13 | Jessica's shot in Stage 2's run: a dark-blue chip with a cyan dot and a skill in white 5 × 7 capitals (SQL, PYTHON, EXCEL, TEAMWORK); drawn in code ✅ |
| `accept_btn` | 64 × 22 | Stage 2's finish (in place of the flag): the invitation window's green ACCEPT button, pops up and pulses; drawn in code ✅ |
| `ats_shot` | 12 × 14 | what the ATS filter spits: a rejected CV, a white page with a red ✕; drawn in code ✅ |
| `envelope_read` | 14 × 12 | an envelope with a green tick: an application sent (rises off the window when hit) |
| `cv` | 18 × 22 | Jessica's CV: a page with her photo and a gold header (K, costs 1 KN) |
| `jam_icon` | 12 × 12 | the spinner over Jessica's head while her fire is jammed |
| `job_window` | 150 × 160 | the boss's target: a job board page (tab strip, address bar, a blue APPLY ↗ button and Save, "About the job" lines); the logo, title, company, place and meta are drawn over it and change with every application; drawn in code ✅ |
| `inbox_window` | 150 × 160 | the mail client: title bar, folder list, rows of unread mail |
| `inbox_invite` | 150 × 160 | the invitation email: green title bar with an envelope, a header band (sender logo, gold seal), a divider, a time-slot card and the ACCEPT button's place; the sender, subject, message and time are text drawn over it ✅ |
| `bg_laptop_panel` | 800 × 240 | the desktop: a generated wallpaper (blue hills) + its mirror, so it repeats seamlessly, with generated app windows laid on it (a generic job board with Apply buttons, a mail client, a file explorer), desktop icons and a sticky note. Running line at y 200 (`LAPTOP_BASE_Y`) ✅ |
| `stage2_tiles` | 160 × 32 | drawn in code: 0 the taskbar edge (cyan lit line), 1 the inbox floor, 2–3 void, 4 circuit-board fill used under the top row (`groundFill`) ✅ |
| `platform2` | 32 × 32 | one-way platform: a window's title bar (body = top 8 px) ✅ |
| `mover2` | 32 × 8 | moving platform: an upload progress bar, 80% green ✅ |

## Stage 3 — The Interview (real art)

Design: [`stage3-design.md`](stage3-design.md). A dark code editor, then a
meeting room. Code-editor colours: background `#1e1e1e`, keywords `#569cd6`,
strings `#ce9178`, functions `#dcdcaa`, comments `#6a9955`. Prompts in
`tools/art-stage3.json` (`node tools/gen-art.mjs stage3`, walk cycles with
`STAGE=stage3 node tools/gen-minion-anims.mjs`), then
`python3 tools/process-art-stage3.py` writes `public/sprites/stage3/`.

| Asset | Size | Look |
|---|---|---|
| `bg_editor_panel` | 800 × 240 | inside the IDE: a deep blue-grey backdrop with a dot grid and dim code glyphs far off; windows on it: the code editor (drawn: line numbers, syntax colours, the current line and cursor), a terminal, a git graph and a Q&A forum page (generated), the LeetCode-style problem "1. TWO SUM" with Run / Submit (drawn), a rubber duck and a mug; the blue status bar on the running line (y 200); repeats as it is ✅ |
| `bg_office` | 480 × 180 | generated: meeting room with a whiteboard of diagrams, a chair, a window on a rainy city, a plant (the last 80 px mirrored) ✅ |
| `stage3_tiles` | 160 × 32 | drawn: 0 the current line of code (lit blue edge, highlighted band, bright tokens), 1 the airfield's tarmac, 2–3 void, 4 dimmer code (`groundFill`) ✅ |
| `test_fail` | 34 × 22 | a red "X FAIL" sign on a stake, at the near edge of every hole (`pitSign`): the holes are failing tests ✅ |
| `platform3`, `mover3` | 32 × 32, 32 × 8 | drawn: a comment line (`// ...`), a moving blue selection ✅ |
| `pandas` | 48 × 32 frames | a grumpy panda cub with a little DataFrame on its back, waddling (was the Syntax error) ✅ |
| `cloudTimeout` | 32 × 32 | a fluffy grumpy cloud; counts 3-2-1 over its head, then "504 TIMEOUT" (was the ticking timer) ✅ |
| `overfitBot` | 48 × 48 frames | a smug boxy ML robot with a trophy, walking; its bubble reads "acc 100%?" (was the "Tell me" interviewer; a machine, shot down) ✅ |
| `numpy` | 32 × 32 frames | a floating cube of glowing blue dots, pulsing; blinks one index toward her (was the off-by-one beetle) ✅ |
| `interviewer_recruiter` | 48 × 64 | orange top, long brown hair, smile, clipboard ✅ |
| `interviewer_techLead` | 48 × 64 | grey hoodie, hood up, glasses glowing blue ✅ |
| `interviewer_manager` | 48 × 64 | grey hair, white shirt, blue tie, a mug (waist up, no furniture) ✅ (the three seated interviewers now appear in the ending) |
| `desk` | 260 × 34 | drawn: dark wood front with panels and three laptops (the old seated panel; unused now) ✅ |
| `cv_plane` | 64 × 32 | the boss flight: a paper plane folded from her CV (gold header, photo, lines); she sits on it ✅ |
| `balloon_recruiter` | 64 × 96 | round 1: a hot-air balloon in the palette, teal and cream stripes, a gold band, an empty wicker basket (the recruiter rides in it, drawn by the game) ✅ |
| `drone_techLead` | 96 × 48 frames | round 2: a chunky navy drone, gold rotor guards and lights, an empty seat on top; 5-frame rotor spin; flipped in game to face her ✅ |
| `jet_manager` | 112 × 56 frames | round 3: a chunky cartoon jet, cream with a navy nose and belly, brick-red tail, gold stripe; 5-frame exhaust flicker; flipped in game to face her (the manager shows in the cockpit) ✅ |
| `bg_flight` | 480 × 268 | the arena: a bright sky with fluffy clouds, the city and river far below (last 80 px mirrored) ✅ |
| `accept_runway` | 160 × 12 | ACCEPT OFFER painted on the landing scene's runway (shown at 1.5×); drawn in code ✅ |
| `idea_bolt` | 20 × 12 | Jessica's shot in Stage 1: a bolt of an idea, yellow zig-zag lightning with a white-hot core and two sparks; drawn in code ✅ |
| `enemy_shot` | 14 × 14 | the exam's shot: a crumpled paper ball with a red "F"; drawn in code ✅ |
| `logo_0`–`logo_10` | 24 × 24 | Stage 2's boss: one logo per made-up company on its job posting and the invitation (compass, berry on a cloud, leaf, lighthouse, kestrel, light bulb, oak, river stone, wave, bluebird, quill), in the order of `COMPANIES` ✅ |
| `runway_tile` | 32 × 32 | the landing scene's ground, all runway: asphalt, green rim, white edge line, centre dash, a light per tile; drawn in code ✅ |
| `code_shot` | 22 × 11 | Jessica's shot: green `</>` on dark green |
| `star_answer` | 20 × 20 | K: a gold star in a cream balloon |
| `big_o`, `five`, `tellme`, `tellme_big` | text | "O(n²)" red, "5 yrs?" yellow, "Tell me..." and "Tell me about yourself" bubbles |
| `bracket` | 10 × 16 | a red "{" falling from the whiteboard |

## What's left to draw

The game is three stages and an ending. Stages 2 and 3 still use stand-ins;
each needs the same kit as Stage 1:
- one background in panels, and a tileset
- minions (human-looking ones are won over, never killed)
- a boss and its projectiles

Stage 2's minions also join the ending's celebration once they have art.
