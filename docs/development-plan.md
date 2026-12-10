# Development Plan — Help Jessica Get a Job

How the game gets built from the design brief,
[`game-design-js.md`](../game-design-js.md): Stage 1 (College) first, then menus,
audio and the remaining stages. Section references (§) point to that brief.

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

**Estimate:** about 3 weeks for a complete Stage 1 with stand-in art (M0–M7),
then about 5–6 more weeks for menus, audio and stages 2–4 (M8–M13), not
counting art and music production.

**Order after Stage 1:** menus and audio come before new stages, because every
stage reuses them, and the title screen is what lets the browser play sound
(see M9).

## Status

| Milestone | Scope | Estimate | Status |
|---|---|---|---|
| M0 | Project setup | ½ day | ✅ Done |
| M1 | Movement and shooting | 2–3 days | ✅ Done |
| M2 | Level loading, camera, background | 2 days | ✅ Done |
| M3 | Core systems and HUD | 2 days | ✅ Done |
| M4 | Enemies | 3 days | ✅ Done |
| M5 | The Thesis Panel boss | 3–4 days | ✅ Done |
| M6 | Real art | depends on the art | In progress (cozy Jessica and Stage 1 done, minions animated) |
| M7 | Polish and deploy | 1–2 days | In progress (ready to publish) |
| M8 | Menus: title, pause, settings | 2–3 days | ✅ Done |
| M9 | Music and sound effects | 2–3 days + audio assets | — |
| M10 | Stage framework | 1–2 days | ✅ Done |
| M11 | Stage 2 — Sending applications | 1 day design + 4–5 days build | ✅ Built (stand-in art) |
| M12 | Stage 3 — The interview | 1 day design + 4–5 days build | ✅ Built (stand-in art) |
| M13 | The ending: a celebration (the visa stage was dropped) | 1 day | ✅ Built |

## Not done yet (M0–M7)

What Stage 1 still needs before M8. Details are in each milestone's section.

**M6 — Real art.** Look, sizes and animations for every piece are in
[`art-guide.md`](art-guide.md). Only Jessica has real art. Everything else is a stand-in
block drawn in code (`src/art/placeholderArt.js`, `src/config/placeholders.js`):

- [ ] Minions: children, surprise exam, the Deadline, supervisor, flying book,
      dropped book
- [ ] Boss: the three examiners, lecterns, hall door
- [ ] Pickups and props: KN, coffee, graduation flag
- [ ] Projectiles: Jessica's bullet, exam shot, Question, sweep, paper, strike
- [ ] Tileset: cobblestone, hall floor, water, awning, pontoon, moving platform
- [ ] Backgrounds: street panels and the hall, plus the background preparation
      step (§6, §10) that extends the ground colour and mirrors panels
- [ ] Generalise `tools/build_sprite_strips.py`: it is set up for Jessica's
      export only (paths, one feet line)
- [ ] Jessica leftovers: check the shot leaves her hand (`muzzleX`); decide on
      the unused `shoot_run2` and the rotation stills

**M7 — Polish and deploy.**

- [ ] Choose where to host (public GitHub repo + Pages, or itch.io) and publish
- [ ] 60 fps check in Chrome, Firefox and Safari on an older laptop
- [ ] Check the keyboard notice on a real phone
- [ ] Dropped books are created and destroyed, not pooled. Few enough to be
      fine; pool them if the fps check says otherwise

**Never confirmed in a browser.** Built and unit-tested, but these "done when"
checks still need a playtest:

- [ ] M1: the overlay reads ~46 px jump height and ~73 px distance
- [ ] M3: every retry input works (button, click anywhere, R, Enter, Space)
- [ ] M4: the run section takes about 33 s at a steady pace
- [ ] M5: the whole stage takes about 90 s; General Failure is fair; retrying
      mid-fight leaves the console clean
- [ ] M5: the APPROVED stamp, its KN line, and Apply Again
- [ ] Thesis defence: speech leaves her face, hits the examiners, and the
      Comprehension bar fills to full
- [ ] Citing: K spends a KN and hits hard; with 0 KN the counter flashes red
- [ ] Results: lines count up, the grade and XP make sense for the run, and
      XP and best grade show on the title after a reload
- [ ] Stage 2: each minion reads (FILTERED, the jam spinner, the fade), the
      swarm's formations are fair, the APPLY shots read, the CV pierces, Inbox zero plays
- [ ] Each examiner's attack reads clearly; the big "?" can be outrun and
      answered; all three difficulties feel distinct and fair
- [ ] Menu music starts on the first click or key, loops, follows the volume
      setting, fades when a run starts, and stops in a background tab
- [ ] M8: title → start → pause → resume → quit → start again with a clean
      console; a remap works mid-run; settings and best KN survive a reload;
      switching tabs pauses the run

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


- `systems/ContactHurtbox.js` handles the contact effects: damage, slow, steal
  (and jam, Stage 2). No knockback: a push sent her into the gaps between steps.
- `systems/DeathPop.js` squashes and fades an enemy over 0.14 s.
- The five enemies from §7. Shared behaviour is composed in, not inherited.

| Enemy | HP | Takes |
|---|---|---|
| Children | — (can't be shot) | Speed: 35% for 1.4 s |
| Surprise exam | 2 | 1 Motivation |
| The Deadline | 3 | 1 KN + 1 Motivation |
| Supervisor | 3 | Blocks the way until convinced; touching him: 1 Motivation |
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

**Still to do:** the rest of the art. The checklist is under "Not done yet"
near the top of this document.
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

**Still to do:** hosting, the 60 fps check and a phone check. The checklist is
under "Not done yet" near the top of this document.

Original scope:


- 60 fps in Chrome, Firefox and Safari on an older laptop.
- All bullets pooled. The background uses 3–4 `tileSprite`s.
- GitHub Pages workflow, or upload to itch.io. Vite already builds with
  relative paths.

**Done when:** a public link runs the whole stage with no installation.

## M8 — Menus: title, pause, settings ✅

Built as planned, with these decisions:

- **Screens:** `TitleScene` (Start Application, Settings, Controls, Credits),
  `PauseScene`, `SettingsScene`, `ControlsScene`, `CreditsScene`. One `Menu`
  component (`src/ui/Menu.js`) gives them all the same keys (↑↓/WS, Enter/Space,
  ←→/AD to adjust, Esc back) and mouse support.
- **Flow** lives in `src/scenes/flow.js`: start a stage, quit to title, open and
  close an overlay (the opener is paused, then resumed).
- **Pause:** Esc or P; also on tab blur/hide. Not over an end screen or during
  the death animation. Esc on BURNED OUT or APPROVED goes to the title.
- **Settings** (`src/state/Settings.js`) and **progress**
  (`src/state/Progress.js`) are saved in `localStorage` and survive corrupt
  values, private browsing and Node tests. `src/state/storage.js` never throws.
- **Labels** are now a setting. `USE_THEMED_LABELS` is gone; call `labels()`
  each time. The HUD relabels itself when the setting changes mid-run.
  Themed "Quit" is "Withdraw Application"; themed "Paused" is "ON HOLD".
- **Remapping** (`src/input/keymap.js`, no Phaser, tested) replaces an action's
  main key and keeps its arrow alternative. It refuses keys another action uses
  and the reserved Esc, P, Enter and M. Gameplay controls follow a remap made
  from the pause menu without restarting the stage.
- Volume settings exist and save, but do nothing until M9.
- No "Continue" yet: with one stage there is nothing to continue to. It comes
  with M10. The title shows the best KN instead.
- Credits text is in `src/ui/credits.js`, ready for names and audio sources.

Original scope:


Today the game drops straight into Stage 1. A portfolio link should open on a
title screen, and the title screen is also the click that unlocks audio (M9).

- **`TitleScene`** (Preload → Title → stage):
  - Game title over the street background, with Jessica idling.
  - "Start Application" (themed label; neutral "Start"), "Continue" once a
    later stage is unlocked, Settings, Controls, Credits.
  - Any key or click on the first screen counts as the gesture browsers need
    before they play sound.
- **Pause** (`PauseScene`, Esc or P):
  - Resume, Resubmit Application (restart the stage), Settings, Quit to Title.
  - Pauses automatically when the tab loses focus, so coming back doesn't drop
    Jessica into an enemy.
  - The stage scene is paused, not stopped, so the boss's cancellable sequences
    (M5) simply wait.
- **Settings**, saved in `localStorage` through a new `src/state/Settings.js`:
  - Music and SFX volume (wired up in M9).
  - Themed labels on/off: today `USE_THEMED_LABELS` is a constant in
    `src/ui/labels.js`; it becomes a setting.
  - Key remapping: `src/input/bindings.js` is already the only place that knows
    keys (§3), so this screen only edits that map. It must refuse a key that's
    already bound to another action.
  - Screen shake on/off, if M9 adds any shake.
- **Progress save:** unlocked stages and best KN per stage, also in
  `localStorage`.
- **Scene flow fixes:** `UIScene.confirm()` restarts the hard-coded `'Stage1'`;
  it should restart whichever stage is running. Quit to Title must shut the
  stage and HUD down cleanly (no bus listeners left behind).
- Menus are keyboard-first (arrows + Enter/Space, Esc to go back), with mouse as
  well, matching the end screens (§9).

**Done when:** opening the link shows the title; start → pause → resume →
quit to title → start again works with no console errors; settings and
progress survive a reload.

**Tests:** `Settings` load/save/defaults and a corrupt `localStorage` value;
key remap refusing duplicates.

## Changes requested after M8

**The thesis defence (Stage 1 boss).**

- In the boss fight Jessica **speaks** instead of shooting. J sends speech
  balloons from her face (`PLAYER_ART.mouth`: 38 px above the feet standing,
  30 crouched) instead of bullets from her hand. Aim works the same. No
  pointing pose while talking.
- It switches on when the camera freezes in the hall and off when the panel
  leaves. Only speech reaches the examiners; bullets no longer do.
- The boss bar is now **Panel's Comprehension** (themed label; neutral stays
  "BOSS"). It starts empty and fills with each line that lands: full means
  they understood the thesis. This replaces §8/§9's "Panel's Patience", which
  drained. Internally the panel still has 22 HP and the same 50% / 25% turns.

**The panel stands behind the lecterns** (playtest). They used to step up
48 px and stand on top of them. Now they stay on the floor behind 36 px
lecterns (`LECTERN_H`), showing head and shoulders, and only that visible
part takes hits (36–62 px above the floor). A standing straight line of
speech (38 px) now reaches them, as well as the up-diagonal and a jump; a
crouched one passes under. This replaces M5's "48 px above the floor".

**Each examiner fires its own thing, in questions and exclamations**
(playtest, Cuphead-style). The red-pen sweeps, papers and strike are gone:

| Examiner | Attack | Projectile | Answer |
|---|---|---|---|
| Supervisor (right lectern) | High / Low volley | three small "!" along a lane | crouch / jump |
| Supervisor | Slam | floor mark, then a big "!" lands there | move |
| Internal (bundle of paper) | Question fan | four small "?" raining down-left | find the gap / dash |
| External (one eye) | Big Question | one big "?" that turns toward you | outrun it, or answer it with 2 lines of speech |

- Patterns: opening is volley-high → fan → volley-low → big "?" → slam;
  below 50% the volleys come with a fan, and the big "?" alternates with them.
  General Failure is four "!" volleys alternating high and low.
- The supervisor moved to the right lectern so his volleys cross the hall.
- Glyphs are drawn in code (`drawGlyphs`) and stay upright when they fly.
- **Bug fixed:** boss projectiles lived 1.2 s (the player bullet lifetime), so
  sweeps never crossed the 480 px hall. They now live 4 s
  (`SHOT_LIFETIME`); pools take a `lifetime` option.

**Three difficulty levels** (`src/config/difficulty.js`, tested). Like Cuphead,
they change the boss only, not the run section:

| | Simple / Undergraduate | Regular / Bachelor | Expert / Master's |
|---|---|---|---|
| Panel HP | 16 | 22 (the brief) | 28 |
| Time between attacks | 2.4 → 1.8 s | 2.0 → 1.3 s | 1.6 → 1.0 s |
| Projectile speed | ×0.85 | ×1 | ×1.2 |
| Warnings | ×1.3 longer | ×1 | ×0.8 |
| Combined attacks below | 50% | 50% | 60% |
| General Failure | none | at 25% | at 35% |

The themed names follow Jessica's own path: Undergraduate, Bachelor, Master's.
Chosen on the title screen ("Degree" with themed labels) or in Settings, saved
with the other settings, read when a run starts. APPROVED shows the level.

**KN has a use: cite a source** (playtest). In the thesis defence, K (remappable)
spends 1 KN on a cited argument: a big gold-edged balloon that hits the panel
for 3 and clears every ? and ! it passes through (0.8 s cooldown). With no KN
the counter flashes red and nothing happens. This makes §7's point literal:
arrive at the panel without having studied and your defence is weaker. A hint
("K: cite a source") shows when the defence starts.

**Results and XP** (playtest, Cuphead-style; `src/systems/grading.js`, tested).
After the APPROVED stamp, four lines count up, 25 points each:

| Line | Full marks |
|---|---|
| Time (paused time doesn't count) | 110 s or less; nothing at 240 s |
| Motivation left | 5/5 |
| KN still held | 5/5. KN spent on citations doesn't score: that's the trade-off |
| Accuracy: shots or words that hit something, out of all fired (replaced close calls after playtest: too hard to get) | 60%; each shot counts once, and shots stopped by the Spam filter are misses |

- XP = score × difficulty: Undergraduate ×1, Bachelor ×1.25, Master's ×1.5.
- Grade = an Irish/UK degree classification: First Class Honours (90+),
  Upper Second 2:1 (75+), Lower Second 2:2 (60+), Third (45+), Pass.
  Undergraduate caps at a 2:1, as Cuphead caps Simple at B+.
- XP adds up across runs and is saved with the best grade per stage; the title
  shows both. Finishing with 0 KN still says "you learned nothing on the way".

**Menu music.** `src/audio/Harp and Bodhrán.mp3` plays on the title and its
overlays, looping back to the start when it ends, and fades out when a run
starts. It is streamed with an `<audio>` element (`src/audio/music.js`), not
Phaser's sound manager: the file is ~10 minutes long, and Phaser's Web Audio
would decode it all into roughly 220 MB of memory. The music volume setting now
works. It is 4.6 MB, over the 3 MB audio budget in M9, but streaming means the
game doesn't wait for it to load.

## M9 — Music and sound effects

The brief has one audio hook (the bell before the panel enters, §8). This
milestone gives every event a sound and the stages a soundtrack.

- **Browser rule:** sound can't start until the player clicks or presses a key.
  The title screen (M8) provides that; nothing plays before it.
- **Architecture:** `src/audio/AudioDirector.js` listens to `GameState.bus`,
  like the HUD does. Gameplay code emits events (some new: jump, shot, enemy
  hit…) and never plays sounds itself, so audio can change without touching
  gameplay. Everything stops on scene shutdown.
- **Music** (looping, crossfaded):

  | Track | When |
  |---|---|
  | Title theme | Title and menus |
  | Stage 1 run | The run section |
  | (silence) | Camera freezes in the empty hall: the tension of §8's entrance |
  | Boss theme | Starts with the name card, not the trigger, matching §8's order |
  | BURNED OUT sting | Death screen; music ducks |
  | APPROVED sting | The stamp |
  | Stages 2–4 | One run track and one boss track each (M11–M13) |

- **Sound effects**, by group:
  - *Jessica:* jump, land, shot (slight random pitch so 5 shots/s don't drone),
    dash, dash refused while Caffeine is empty, hit, death, fall/splash.
  - *Pickups:* KN, coffee sip. No sound when a coffee is refused at full
    Motivation.
  - *Enemies:* bullet hit, death pop, child clinging, the Deadline ticking
    faster as it speeds up, KN stolen, supervisor push, exam rustle
    (telegraph) and shot, book drop.
  - *Boss:* door bell and shake, footsteps on the walk-in, one distinct sound
    per attack telegraph (so attacks can be read by ear as well as eye),
    General Failure alarm, defeat, flag drop.
  - *UI:* menu move, confirm, back, APPROVED stamp thud.
- **Telegraphs by ear:** pillar 3 ("readable over varied") applies to sound
  too. Every telegraph gets a sound that plays inside its warning window.
- **Formats and size:** MP3 plays everywhere, including Safari. Keep all audio
  under about 3 MB so the link still loads fast; the Preload bar covers it.
- **Volume:** separate music and SFX levels from Settings (M8), plus M to mute.

**Done when:** every event above has a sound; the boss entrance plays silence
→ bell → music with the card; volumes persist; nothing keeps playing after a
restart or quit to title.

**Assets needed:** see open question 5.

## M10 — Stage framework ✅

Built as planned, with these decisions:

- `src/stages/registry.js` lists the stages as plain data (id, scene key,
  name, level file). GameState, the level tools and the tests read it.
- `src/stages/stage1.js` / `stage2.js` add the Phaser side: spawns, sky,
  tileset, background and `createBoss`. `StageScene` (was `Stage1Scene`) is
  built once per definition in `src/main.js`.
- **Boss interface** (documented on `ThesisPanel`): `mode` ('speak' or
  'shoot'), `allowCite`, `hurtboxes` + `hit()`, `hazards`, `groundHazards`,
  `answerables` + `answer()`, `start()`, and a `'defeated'` event. StageScene
  wires collisions only through it.
- A stage with no boss shows its flag from the start.
- **Progression:** APPROVED offers "Next Application" (Enter/Space/click) when
  there is a next stage, R plays the same stage again, Esc goes to the title.
  The title shows **Continue** at the furthest unlocked stage (stages unlock in
  order; open question 7 answered this way for now).
- `npm run gen-level` builds both levels; `npm run validate-level` and the
  build check every stage in the registry.
- **Stage 2 is a placeholder:** its own generated layout, a stand-in desktop
  background and tileset, pickups, no enemies, no boss. Marked "(WIP)" on the
  title. The design is in [`stage2-design.md`](stage2-design.md).

Original scope:


Stage 1 is one scene with its level, spawns, background and boss wired in by
hand. Before building more stages, split the stage-specific parts into data.

- `Stage1Scene` becomes a general `StageScene` that takes a stage definition:
  level file, spawn table, tileset and background, enemy types, boss, music
  keys and KN/coffee counts.
- Stage 1 becomes the first definition and must play exactly as before.
- `tools/gen-level-*.js` per stage; the validator (M2) already works on any map.
- Progression: APPROVED offers "Next Application" when there is a next stage
  and saves the unlock (M8); the last stage goes to the ending (M13).
- `GameState.stage` drives which definition loads.

**Done when:** Stage 1 runs from its definition with no behaviour change, and a
dummy Stage 2 definition (Stage 1's map with a different background) loads
from the title screen and progresses to the ending placeholder.

## M11 — Stage 2: Sending applications ✅ (stand-in art)

Designed and built: see [`stage2-design.md`](stage2-design.md), including
"As built". Shared upgrades it needed:

- Hazards carry their own effect (`applyHazard`): 1 damage by default, or a
  fire jam (`player.jam()`, `JAM_TIME`).
- A `shields` enemy group for things bullets stop on.
- Bosses set their HUD bar's label and direction (the panel's Comprehension
  fills; the Inbox drains), their own signature move, and their own K shot
  (texture, speed, piercing, hint text).
- Any enemy can react to touching Jessica (`onTouched`), e.g. the spinner is
  used up.

Still to do for Stage 2: the collapsing tab, real art and music, and a
playtest of the ~33 s run and ~90 s stage.

Original scope:


From §12: inside a laptop — folders, tabs, the cloud. Boss: the Rejection email
swarm. What it takes: **your shot**. It's the cheapest next build (reuses every
system) and the setting that most rewards a browser game.

- **Design pass first (1 day).** The brief gives one line, so write the stage's
  section in the brief's style before building: beats, minions, boss patterns.
  Proposals to start from:
  - Beats: desktop → file explorer folders (platforms) → browser tabs →
    the cloud (upload) → the inbox (arena).
  - Minions that take your shot: a spam filter that eats bullets (it must show
    it, e.g. a "blocked" flash, or it reads as a bug — §7), a loading spinner
    that jams your fire for a moment, pop-up ads that cover the screen edge.
  - Boss: a swarm of rejection emails in fixed formations. Readable patterns,
    not random (§8). Its HP could be the unread count.
- **Build:** a new generated level at Stage 1's size (4 beats × ~30 tiles,
  ~33 s run, ~90 s stage, §12), new minions and boss on the existing systems
  (Health, contact effects, projectile pools, cancellable sequences, arena
  freeze, flag).
- **Art and audio:** tileset, background panels, minion and boss sprites, run
  and boss tracks.

**Done when:** the stage passes the validator, matches the size target, and is
reachable from Stage 1's APPROVED screen.

## M12 — Stage 3: The interview

From §12: a dark code editor, LeetCode style. Boss: the Interview panel. What it
takes: **your composure**.

- **Design pass first (1 day).** Proposals:
  - Composure as a mechanic, distinct from Motivation: a meter that drops under
    pressure and shakes Jessica's aim or blurs the screen edge until she
    steadies it (a setting can turn screen effects off, M8).
  - Minions: syntax errors, a ticking timer, "tell me about yourself"
    projectiles, an off-by-one that moves platforms one tile.
  - Boss: an interview panel that echoes the Thesis Panel's structure but with
    questions as attacks, so the two bosses read as a pair.
- **Build:** as M11, at the same size target.

**Done when:** as M11, reachable from Stage 2.

**Built (stand-in art):** design signed off and recorded in
[`stage3-design.md`](stage3-design.md): a Composure meter (aim sways when low,
mind goes blank at zero), four minions, the Interview Panel (Jessica answers in
code; the bar is "Impression"), and K as a STAR answer that also restores
composure. Reachable from Stage 2's APPROVED screen. Not yet playtested.

**Composure removed (Dec 2026):** it didn't play well. Stage 3 now plays like
Stages 1 and 2: Motivation and Caffeine only. Every hit, bubble and the
cloudTimeout's ring cost 1 Motivation; no aim sway, no blank, no extra HUD
bar; the STAR answer is just the 3× shot. `src/systems/Composure.js` deleted.

## M13 — The ending: she got the job ✅

**Changed after playtest:** the visa stage is dropped. The game ends when
Jessica gets the job: the Interview Panel's *"We'd like to offer you the job!"*
is the last line of the last fight.

- **Flow:** Stage 3's APPROVED screen shows **Celebrate!** (`celebrate()` in
  `flow.js`), which opens `EndingScene`.
- **The celebration:**
  - the Stage 1 street with the rain stopped, the bus and gulls still passing
  - the Irish flag waving, confetti in its colours and gold
  - everyone she met on the street, hopping: the bosses in a back row (the
    examiners, the interviewers) and the minions in front (children, the
    supervisor, the Deadline, the "Tell me", the bugs)
  - flyers hovering: the exam, the book, the timer
  - Jessica in the middle with her arm up
  - "SHE GOT THE JOB!" (neutral labels: "THE END") and "thanks for playing"
- **Back to the title:** any key or a click.
- **Stage 2's minions** join (`needsArt` in the cast list) once they have real
  art. Today they're stand-in blocks.

---

## Stage 1 after playtest: more obstacles, a bridge, minions placed for flow

- **Map** (`tools/gen-level-stage1.js`): every beat has more to get over.
  - Beat 1: a cellar hatch and a second shop step.
  - Beat 2: a footbridge over 14 tiles of the Liffey, then the pontoon and the
    ferry.
  - Beat 3: an awning over the staircase and a gap near the top.
  - Beat 4: two gaps and a shop step before the hall.
- **Bridge:** a new ground tile `b` (the deck). The arch and railing are drawn
  by `LevelBuilder`. The deck is **flat and level with the quay**, so you walk
  across: a stepped hump made you jump every tile, and Arcade physics has no
  slopes. The river runs a row lower under it, which leaves room for the arch.
- **Minions: 15.** The first pass had 23 and broke the flow. They're placed
  at least 5 tiles apart, none at the edge of a pit or on a landing, with room
  to breathe after each obstacle. There's a supervisor on the bridge, and the
  Deadline guards a KN between the beat 4 gaps.

## Design rule: nobody human gets killed

Nothing that looks human dies in this game. Human-looking minions are **won
over** (`makePersuadable` in `src/entities/enemies/Enemy.js`):
- each shot is an argument she makes, and a green approval bar fills over
  their head
- when it's full they say a line, nod, and walk off the street; no pop, and
  they no longer block her
- it takes the same number of hits as before, so the difficulty doesn't change

| Who | Line |
|---|---|
| Supervisor (Stage 1) | "Fine, submit it!" |
| Ghosting recruiter (Stage 2) | "We'll be in touch!" |
| "Tell me about yourself" (Stage 3) | "Great answer!" |

The children can't be shot at all. The bosses understand, are impressed or log
off; they never die. Only objects and monsters pop: exams, books, clocks,
spinners, envelopes, bugs. Check every new stage against this rule.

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
5. **Music and sound sources.** Commission them, use a licensed library (CC0 or
   CC-BY, credited in M13), or make them yourself? This decides M9's timeline.
6. **Stage 2 and 3 mechanics.** The brief gives one line each. The proposals in
   M11 and M12 need your sign-off before building.
7. **Stage unlocks.** Sequential only, or can players pick any stage once
   they've seen it? Affects the title screen's Continue (M8).

## General pass after playtest (Dec 2026)

- **Holes and the dash.** The dash no longer switches gravity off (it carried
  her over any hole). Unspanned holes are 2 tiles wide (a jump clears them, a
  dash alone doesn't), Phaser's `tileBias` is 8 (at 16 it lifted her onto the
  far side), and a moving platform's gap is 5+ tiles (a jump plus a dash clears
  ~110 px). `validateLevel` enforces both (`MAX_GAP` 2, `MIN_MOVER_GAP` 5).
- **The jump rises ~82 px** (2.5 tiles, `JUMP_VELOCITY` -400; was 46 px, less
  than her own height, so every platform reachable from the ground sat at her
  chest). Platforms now sit **2 tiles up**, higher ones 2 above those (stacked:
  `PLATFORM_REACH` 2 in `validateLevel`), and some carry minions (`onPlatform`
  spawns: children, a bot, a recruiter, an interviewer, syntax errors).
- **Pickups** are 24 px (from 16). The coffee became a **text from home**
  (`cheer`, a phone with a heart): coffee is the dash's Caffeine; Motivation
  comes from people.
- **Children** run faster (85 px/s) and there are five, spread over Stage 1.
- **Shots only hit what's on screen** (her bullets end at the screen's edge and
  ignore minions outside the view): minions were worn down before they appeared.
- **The supervisor** comes up asking about the thesis and blocks the way until
  he's won over (an invisible gate as tall as the screen, solid to her only).
- **Won-over people walk off to the left** (against the way of the game) with
  physics on: they hop steps and jump holes, and are gone as soon as they leave
  the camera. Only the Ghosting recruiter fades away (`vanishOnWin`).
- **Her hitbox is her drawing:** 48 px standing (head included), 30 px crouched
  (her crouched head too). The high lane is 40 px (hits her head standing,
  passes over a crouch); the bot's and the interviewer's bubbles, the exam's
  shot and the "We regret" wall moved up to match.
- **No shaking:** idle holds one frame (the 4 generated breathing frames
  differed in 200-360 pixels each), and shooting crouched keeps the crouch pose
  (the crouch_shoot frames sat 4 px higher: she jumped on every shot).
- **Stage 1's hall** has a ceiling (`hall_ceiling`), and the rain is masked out
  of it (WebGL), so it no longer falls inside when she walks out to the flag.
- The exam's shot is a crumpled paper ball with a red F (was a red rectangle);
  Stage 2's job postings carry each company's logo.

## Starting the game (Dec 2026)

- **Title:** "Start Application" is always first and selected (never
  Continue). The first time (`Progress.started` false) it opens **Choose your
  degree** (`DegreeScene`: Undergraduate / Bachelor / Master's, each with what
  it changes; Bachelor highlighted), then Stage 1. After that the Degree item
  on the title changes it. Once a stage is cleared, **Choose stage ◀ ▶** offers
  any unlocked one.
- **How to play:** on the very first run (`Progress.tutorialSeen` false) a card
  lists every control as key caps (from the player's current bindings) and the
  goal; the stage waits, paused, until a key or a click.
- **Controls strip:** at the start of each stage the controls show as key caps
  on a dark band for 8 s (`src/ui/keyHints.js`); the old 8 px line wasn't legible.

## Playtest fixes (4 Dec 2026)

- **Music** starts over whenever a stage starts over (a retry after burning
  out included): `Music.play(key, { restart: true })`.
- **Stage 2's holes:** the wallpaper's deep blue carries on to the bottom of
  the screen (`createBackground`'s `below`), and a data stream runs at the
  bottom of every hole (tiles 2 and 3, `~` and `w`: Stage 1's river, in a
  laptop).
- **People cost Motivation, they don't push:** the scammer and the ghosting
  recruiter take 1 Motivation on contact; only the supervisor pushes, and
  children still cling.
- **Stage 3's composure counts:** a hit costs 35 composure instead of
  Motivation; Motivation goes only when her mind goes blank (or in a fall).
  *(Superseded Dec 2026: Composure removed, see M12.)*
- **Caffeine** refills in 1 s (was 0.6 s).
- **No shaking:** idle holds one still frame (the 1 px breath read as
  shaking), and standing on a moving platform she stays a whole number of
  pixels from it (the two rounded apart and she jittered 1 px).
- **Fewer texts from home:** 2 a stage (was 3), none in a stage's first
  stretch. Anyone standing on a platform guards something up there to fetch,
  a KN or a text from home, and **every prize has a guard** (a patrol over its
  column, or a flyer beside it). The level checker enforces all three.
- **Burning out:** the track slows to 65% and drops to 35% (`Music.sag`), and
  her groan is twice as loud; a retry starts the track over.
- **The water flows:** each run of water tiles is a strip that scrolls
  sideways (`animateWater` in LevelBuilder; Stage 2's stream runs faster). The Stage 2 and 3 generators match the hand edits to
  their maps again (Stage 3's wider hole at col 100).
