# Development Plan — Help Jessica Get a Job

How Stage 1 (College) gets built from the design brief,
[`game-design-js.md`](../game-design-js.md). Section references (§) point to that
brief.

**Last updated:** 2026-11-26

---

## Approach

- **Stand-in art first.** No art or asset tools are in the repo yet. Every
  sprite starts as a coloured block at the exact frame size of the real art
  (§10), so the real spritesheets can replace them without code changes.
- **Risk first.** Movement and shooting come before content, because the level
  layout depends on the jump measurements (§3).
- **One milestone, one checkable result.** Each milestone ends with a "done
  when" check.

**Estimate:** about 3 weeks for a complete Stage 1 with stand-in art. Stages 2–4
(§12) are out of scope until Stage 1 is finished.

## Status

| Milestone | Scope | Estimate | Status |
|---|---|---|---|
| M0 | Project setup | ½ day | ✅ Done |
| M1 | Movement and shooting | 2–3 days | ✅ Done |
| M2 | Level loading, camera, background | 2 days | ✅ Done |
| M3 | Core systems and HUD | 2 days | ✅ Done |
| M4 | Enemies | 3 days | ✅ Done |
| M5 | The Thesis Panel boss | 3–4 days | ✅ Done |
| M6 | Real art | depends on the art | In progress (Jessica done) |
| M7 | Polish and deploy | 1–2 days | In progress (ready to publish) |

---

## M0 — Project setup ✅

- Phaser 3 + Vite + Vitest. Scripts: `dev`, `build`, `preview`, `test`.
- `src/main.js` holds the game settings from §11 (480×270, `pixelArt: true`,
  Arcade gravity 980).
- `src/config/tuning.js` holds every number from §3 in one frozen object, plus
  `jumpEnvelope()`, which works out jump height and distance.
- `src/config/placeholders.js` lists the stand-in graphics, which `BootScene`
  draws.
- Scenes: `Boot` → `Preload` → `Stage1` (test room), with `UI` running in
  parallel.
- `test/tuning.test.js` fails if the jump drifts from ~46 px high and ~73 px
  long.

**Done when:** `npm run dev` shows sharp, unblurred blocks on a scaled canvas.

## M1 — Movement and shooting ✅

Built as planned, with these decisions:

- Rules with no Phaser dependency (body size, aim, animation choice) live in
  `src/entities/playerLogic.js` and are unit-tested. `Player.js` wraps them.
- Feet line at frame y=54 (§10): the body bottom sits there standing and
  crouched. This replaces the ambiguous "drawn 4 px above body" note.
- After a hit Jessica is invulnerable for 1.0 s (`HIT_IFRAMES`); the brief only
  says "short".
- Dash works on the ground and in the air. Caffeine refills after the dash ends.
- No variable jump height, so the measured jump stays what the brief tuned.
- Open the game with `?debug` to see physics bodies and the movement overlay.
  In the test room, `H` triggers a hit.

Original scope:


- `input/bindings.js`: remappable key map (§3). Nothing reads `KeyCodes`
  directly.
- `entities/Player.js`:
  - Walk and jump.
  - Crouch with `setSize(18, 24)` plus a matching offset, so the feet stay put.
  - Crouch-walk at 45% speed. Crouched, Jessica fires straight ahead only.
  - Dash with invulnerability for the whole dash, then a 0.6 s cooldown.
  - Aim straight, diagonal-up, and diagonal-down in the air.
  - Auto-fire at 5 shots per second.
- Animation picker uses `play(key, true)`. A hit plays `hit` without the flag,
  protected by a pose timer the picker respects (§3, §10).
- `entities/Projectile.js`: pool of reusable bullets (12×10 body, speed 360).
- Flat test room with a debug overlay showing jump height and distance.

**Done when:** the overlay measures ~46 px of jump height and ~73 px of jump
distance.

## M2 — Level loading, camera and background ✅

Built as planned, with these decisions:

- `tools/gen-level-stage1.js` writes `public/levels/stage1.txt`
  (`npm run gen-level`). Edit the text map or the script, not both.
- Legend in `src/level/legend.js`: `#` cobble, `h` hall floor, `~`/`w` water,
  `=` one-way platform, `P` pontoon, `M` moving platform with `-` track cells.
- The parser and checker (`src/level/parseLevel.js`, `validateLevel.js`) have no
  Phaser dependency. The game, the tests and `npm run validate-level` share
  them, and `npm run build` runs the checker first.
- `src/level/spawns.js` places things by column only. `standingY()` works out
  the height from the real surface.
- Layout: street at row 9 (y=288). The staircase climbs to row 6, where the
  final stretch, the arena (cols 120–134) and the flag corridor sit. Quay gap 1
  is 3 tiles with a pontoon in the middle; gap 2 is 4 tiles with a moving
  platform.
- One-way platforms are a static group, not tiles. Bullets have no collider with
  them, so they pass through.
- Falling into a pit or the Liffey respawns Jessica at the last firm ground. The
  brief doesn't say what a fall costs (see open questions).
- Stand-in tileset and backgrounds are drawn in code (`src/art/placeholderArt.js`).
  The street panel is mirrored into a pair to avoid a seam.
- `?debug` also shows pickup markers, the arena box and the flag position.

Original scope:


- `public/levels/stage1.txt` (147 × 12 tiles) and the character legend.
- `level/LevelBuilder.js` turns the text into a tilemap with collision (§11).
- One-way platforms use `checkCollision.down = false`. Moving platforms and
  pontoons span the two water gaps on the quay.
- **Level checker**, `tools/validate-level.js` (Node). It fails if:
  - a step is taller than 1 tile
  - a required gap is wider than 1 tile without a pontoon over it
  - a pickup sits off the running line or more than one tile above it
- Camera follows the player in both directions within the map bounds (§5).
- Background (§6):
  - `tileSprite` panels, every other one flipped, scrolling at 0.6× for
    parallax.
  - Ground colour stretched 60 px down, sampled from a row that isn't the
    outline.

**Done when:** the whole route can be walked end to end and the checker passes.

## M3 — Core systems and HUD ✅

Built as planned, with these decisions:

- `src/systems/Emitter.js` is a small event emitter with no Phaser dependency,
  so `Health` and `GameState` are unit-tested in Node.
- **Motivation:** the player's `Health` is the source of truth and `GameState`
  mirrors it (open question 2, resolved this way). Retry resets KN and
  Motivation on purpose.
- The shared bus is `GameState.bus`, with event names in `src/state/events.js`.
  The stage emits; `UIScene` only listens.
- **Falling** costs 1 Motivation and respawns at the last firm ground, even
  during i-frames. A fall at 1 Motivation burns you out.
- The BURNED OUT screen ignores input for 0.5 s, so holding Space as you die
  doesn't retry instantly. Its dim layer is not interactive.
- Dev key `H` costs 1 Motivation, without `?debug`, until enemies exist (M4).
- Draw order for every object lives in `src/config/depth.js`. Bullets once had
  no depth and drew under the hall background.

Original scope:


- `systems/Health.js`: a small class that emits `changed`, `damaged` and
  `died`, composed into any entity.
- `state/GameState.js`: run state that survives scene restarts.
- Pickups (§4):
  - KN: 5 per stage, one of them on a platform early on.
  - Coffee: 3, each after a hard section. It stays in place if Motivation is
    already full.
- `scenes/UIScene.js` listens to a shared event emitter and never references
  game objects. It shows Motivation, Caffeine, KN, and a controls hint that fades
  after 7 s.
- `ui/labels.js` with the `USE_THEMED_LABELS` switch. "BURNED OUT" is not
  behind the switch.
- BURNED OUT screen with Resubmit Application. It accepts the button, a click
  anywhere, R, Enter or Space. No overlay may block the click (§9).

**Done when:** dying and retrying works from every input, and KN resets on
purpose.

## M4 — Enemies ✅

Built as planned, with these decisions:

- **Platform KN fix (playtest):** the first awning was 1 tile up. Jessica is
  44 px tall, so she collected its KN by walking underneath. It is now 2 tiles
  up, climbed from a 1-tile shopfront step (cols 9–10). Two new checker rules:
  every platform must be reachable, and a KN on a platform must be at least
  2 tiles above the ground below it.
- Enemies live in `src/entities/enemies/`. Shared parts (body from the stand-in
  rect, HP + flash + death pop, wake-up when near the camera, patrol bounds) are
  helpers in `Enemy.js`, not a base class.
- Contact effects are in `src/systems/ContactHurtbox.js` (unit-tested). The
  dash dodges all of them. Each enemy has a 0.8 s contact cooldown.
- **Children** cling to Jessica's leg for 1.4 s (35% speed), then run the other
  way. They have no bullet overlap at all.
- **Surprise exam** shakes for 0.5 s, then fires straight. Its shot passes over
  a crouch.
- **The Deadline** speeds up from 35 to 110 px/s while you are within 150 px.
- **Supervisor** walks toward you inside his patrol range and stops at its edge.
- **Flying book** drops books in front of you. They lie on the ground for 1.2 s.
- Exams hover 32 px above the surface (swaying ±4, so 28–36 px).
- **Playtest changes:** enemy HP raised to exam 4, Deadline / supervisor /
  book 6 (`TUNING.HP`); the brief had 2 / 3. The flying book now hovers 96 px
  up (`BOOK_FLY_HEIGHT`), above the straight shot line, so it takes the
  up-diagonal. It throws its books to land where Jessica is standing.
- `H` (a test hit) is back to working only with `?debug`.
- Arcade gotcha: for a sprite-vs-group overlap the callback is always
  `(sprite, member)`, whatever order you pass them in.

Original scope:


- `systems/ContactHurtbox.js` handles four effects: damage, knockback, slow and
  steal.
- `systems/DeathPop.js` squashes and fades an enemy over 0.14 s.
- The five enemies from §7. Shared behaviour is composed in, not inherited.

| Enemy | HP | Takes |
|---|---|---|
| Children | — (can't be shot) | Speed: 35% for 1.4 s |
| Surprise exam | 2 | 1 Motivation |
| The Deadline | 3 | 1 KN + knockback |
| Supervisor | 3 | Knockback, no damage |
| Flying book | 3 | 1 Motivation |

- `level/spawns.js` takes each enemy's height from the real ground under its
  column. Flying enemies sit 28–36 px above the surface.
- **All collisions are set up in one function** (§11). It includes comments for
  the two links that are deliberately missing: bullets vs. platforms, and
  bullets vs. children.

**Done when:** each enemy dies in 0.7–1.4 s of continuous fire, and the run
takes about 33 s at a steady pace.

## M5 — The Thesis Panel boss ✅

Built as planned, with these decisions:

- `src/systems/Sequencer.js` holds every wait and tween of the entrance and
  fight. They reject with `SCENE_GONE` on shutdown, and `run()` treats any
  `Cancelled` as a normal exit. Unit-tested, including "nothing spawns after the
  scene is gone".
- `src/entities/boss/PanelBrain.js` (no Phaser, unit-tested) picks the next
  attack from the fixed patterns, switches at 50% HP, fires General Failure
  once at 25%, and ramps the interval 2.0 → 1.3 s over 26 s.
- `attacks.js` is the lookup table. A pattern entry like `question+fan` fires
  both together.
- **Where the panel stands:** the examiners stand behind lecterns, 48 px above
  the floor, and their hurtbox is the gown above the lectern. A standing
  straight shot passes under them; the up-diagonal (from about 1–3 tiles away)
  or a jumping shot hits. This is what "hittable from the ground with the
  up-diagonal shot" (§8) needs.
- **Attacks:** Question (high lane, crouch), High/Low Sweep (red-pen strokes
  from the right edge), Fan (four papers raining down-left from the internal
  examiner), Revision (a floor mark at your position, then a strike lands
  there). Each has a 0.4 s telegraph; Revision's is 0.8 s. Lanes are set from
  the arena floor (`LANE_HIGH` 38 px, `LANE_LOW` 8 px).
- **Entrance:** they walk in one at a time, the leftmost lectern first, so
  nobody walks past anyone.
- The arena is closed by invisible walls on both sides while the camera is
  frozen; both open on defeat.
- APPROVED is a red rubber stamp. Its line changes with KN: full marks,
  "passed, not mastered", or "approved, but you learned nothing on the way"
  (§2: finishing empty is a different kind of loss). Its button, "Apply Again",
  restarts the stage with fresh run state.

Original scope:


- At the arena entrance the camera stops following and locks to the 480 px
  arena (§5).
- The entrance is one `async` function. Every wait in it is a promise the scene
  owns and cancels on shutdown (`SCENE_GONE`, §11).
  - **Test this first:** retry in the middle of the fight and check the console
    stays clean.
- Entrance order (§8):
  1. Empty hall.
  2. The door shakes.
  3. The three examiners walk in one at a time, right to left.
  4. Each plays its short personality animation.
  5. The name card and the Panel's Patience bar appear.
  6. Attacks start.
- Attacks follow fixed patterns:
  - Patterns are lists of attack names looked up in a table.
  - The pattern switches below 50% HP and restarts from its first attack.
  - General Failure fires once at 25% HP.
  - Time between attacks ramps from 2.0 s to 1.3 s over 26 s.
- All attacks enter from the right. Attack heights are set relative to the arena
  floor rather than as fixed y=250 and y=280, which only work if the floor
  surface is at y=288.
- On defeat: the examiners walk out, the camera is released, the graduation flag
  drops, touching it shows APPROVED, and the stage ends.

**Done when:** the full stage plays in about 90 s, and retrying mid-fight leaves
no errors.

## M6 — Real art (in progress)

**Jessica's art is in, as a test** (`src/art/Jessica`, a PixelLab export):

- `npm run build-sprites` (`tools/build_sprite_strips.py`) turns the export's
  separate frames into one horizontal strip per animation in
  `public/sprites/jessica/`, the format §10 asks for. It also levels the feet to
  y=60 in every frame, since the export's feet line varied from 52 to 64 px and
  she would have bobbed when switching animation.
- Frames are 68×68, not the 48×56 in §10. `src/config/playerArt.js` holds the
  frame size, feet line and muzzle position, and `USE_JESSICA_ART = false`
  switches back to the stand-in blocks. The physics body is still 18×44 / 18×24.
- New animation states from the art: crouch-walk, crouch-shoot,
  shoot (standing / running / up / air-down) and death. BURNED OUT now waits
  0.8 s for the death animation.
- Strip texture keys start with `jessart_`, so they can't clash with the
  `jessica*` stand-in textures (Phaser won't load a key that is taken).
- Not used yet: `shoot_run2` and the four rotation stills.
- **Correction to §10:** `play(key, true)` only skips the call while the
  animation is still playing. Once a one-shot like `crouch` finishes, it
  restarts every frame. The player starts an animation only when its key
  changes, which is what makes crouch hold its last frame.

Original scope:


- Load each animation strip with `load.spritesheet` (§10) and replace the
  stand-in blocks key by key.
- Background preparation step: either bring in the Python tools from §10 or
  rewrite them with `sharp`.

## M7 — Polish and deploy (in progress)

Done locally:

- `.github/workflows/deploy.yml`: on every push to `main`, runs the tests,
  validates the level, builds and publishes to GitHub Pages.
- `index.html` has a description and Open Graph tags, so a shared link shows a
  proper title and summary.
- A phone or tablet with no keyboard gets a notice instead of a game that
  ignores it.
- `?debug` overlay shows FPS, for the 60 fps check on an older laptop.
- `README.md` with controls, commands, deploy steps and layout.
- First local commit. Nothing is pushed: there is no GitHub repo yet, and free
  GitHub Pages needs a public one (code, brief and art would be public).

Still to do: choose where to host, then run the 60 fps check in Chrome,
Firefox and Safari.

Original scope:


- 60 fps in Chrome, Firefox and Safari on an older laptop.
- All bullets pooled. The background uses 3–4 `tileSprite`s.
- GitHub Pages workflow, or upload to itch.io. Vite already builds with
  relative paths.

**Done when:** a public link runs the whole stage with no installation.

---

## Testing

- **Vitest** for logic that doesn't need a browser: Health, GameState reset on
  retry, the level checker, the boss pattern switching at each HP threshold, and
  the cancellable waits.
- **Manual playtest checklist** for each milestone, built from the "earlier
  build" bugs the brief describes:
  - the camera not following when walking back (§5)
  - damage that can't be seen (§3)
  - bullets dying on the awning (§7)
  - the overlay swallowing the retry click (§9)

## Open questions

1. **Art and tools.** The pixel art and the `tools/*.py` scripts from §10 aren't
   in this repo. Do they exist somewhere?
2. **Where Motivation is stored.** *(Resolved in M3 as proposed.)* §4 says Motivation lives in `GameState`; §11
   says `GameState` holds only KN and the current stage. Proposal: the player's
   `Health` is the source of truth and copies its value into `GameState`. That
   keeps saved coffees through the boss and makes retry reset everything on
   purpose.
3. **Tile counts.** The map is 147 tiles, while §12 says "120 total". They fit
   together: 4 × 30 run tiles + 15 arena tiles + about 12 for the flag corridor.
   Recorded here so nobody "fixes" it.
4. **Falling.** The brief has pits and water but never says what a fall costs.
   Decided in M3: −1 Motivation and respawn (`Stage1Scene.fell()`).
