# Help Jessica Get a Job — Game Design Document (JavaScript build)

A 2D run-and-gun about the job hunt, built for the browser with **Phaser 3** and
plain JavaScript (ES modules), bundled by Vite.

This document specifies the game as a web build. The design is engine-agnostic;
sections 1–9 describe what the game *is*, sections 10–12 describe how it is
built in JavaScript and where that changes decisions.

**Last updated:** 2026-11-26

---

## 1. High concept

Jessica moved to Dublin, finished her degree, and needs a job. Each stage is one
leg of that hunt, structured like a Cuphead run-and-gun: a side-scrolling run
section that ends with a boss, then a finish flag.

The satire lives in the mechanics, not in dialogue. The health bar is
**Motivation**. The dash meter is **Caffeine**. Dying is **BURNED OUT**. The
retry button says **Resubmit Application**. Clearing a stage stamps
**APPROVED**.

The game has no written story beats. Everything the player learns about Jessica,
they learn from what blocks her and what it costs.

### Why the browser

The game is portfolio material. A web build is a **link, not a download**: it
plays inline from a post, a CV, or a message, on a laptop with no install step
and no platform warnings. For a piece whose whole job is to be seen, that
removes the single biggest barrier between the work and the person looking at
it.

Target: 60 fps at 480 × 270 internal resolution, scaled up, on a five-year-old
laptop in Chrome, Firefox or Safari.

---

## 2. Design pillars

**1. Every obstacle is a real thing.** No generic monsters. A minion is a
childminding shift, a deadline, a surprise exam, a supervisor who wants another
revision. What an enemy *takes from you* is the statement about what it was.

**2. Not everything kills.** Three of the five minion types deal zero damage.
They take knowledge, speed, or ground. A stage you survive but finish empty is a
different kind of loss, and the game says so.

**3. Readable over varied.** Fixed attack patterns over random pools. One
background over four. Pickups on the running line. If the player cannot predict
it, they cannot improve at it.

**4. Portfolio-sized.** The whole stage fits in a short video. Run section is
~33 seconds; stage with boss is about 90 seconds.

---

## 3. Player character

### Controls

| Action | Key |
|---|---|
| Walk | A / D, or Left / Right arrows |
| Jump | Space |
| Aim diagonally up | W or Up (held with fire) |
| Crouch (grounded) | S or Down |
| Crouch-walk | S + A/D (45% speed) |
| Aim diagonally down (airborne) | S or Down |
| Fire | J (hold to auto-fire) |
| Dash | Shift |
| Retry on death | R, Enter, Space, or any click |

There is no parry. The dash is the only active evasion tool, so it has to feel
responsive.

Keys are read from a remappable map in `src/input/bindings.js`, not hardcoded
against `KeyCodes`, so a settings screen later costs nothing.

### Tuning values

All in `src/config/tuning.js`, exported as a single frozen object so the whole
game reads one source.

| Constant | Value | Note |
|---|---|---|
| `SPEED` | 120 | px/s |
| `JUMP_VELOCITY` | -300 | with world gravity 980 px/s² |
| `DASH_SPEED_MULTIPLIER` | 2.5 | |
| `DASH_DURATION` | 0.2 s | i-frames cover the whole dash |
| `DASH_COOLDOWN` | 0.6 s | |
| `SHOOT_COOLDOWN` | 0.2 s | 5 shots/second held |
| `STAND_SIZE` | 18 × 44 px | physics body |
| `CROUCH_HEIGHT` | 24 px | shrinks from the top; feet stay put |
| `CROUCH_SPEED_FACTOR` | 0.45 | |
| `HIT_POSE_TIME` | 0.35 s | |
| `BLINK_HZ` | 12 | i-frame blink rate |

Phaser's Arcade gravity is in px/s², the same unit the values were tuned in, so
the numbers transfer unchanged and so does the movement envelope below.

### Movement envelope — this governs level design

At `JUMP_VELOCITY = -300` and gravity 980, Jessica rises **~46 px** (1.4 tiles
of 32) and crosses **~73 px** (2.3 tiles) in the air.

Consequences, enforced by the level generator:

- No step is taller than 1 tile.
- **Every mandatory gap is 1 tile wide.** Two tiles (64 px) fits inside 73 px on
  paper, but leaves 9 px of margin and only works jumping from the exact edge —
  too tight for required traversal. Two-tile gaps exist only where a pontoon or
  moving platform spans them.
- Flying enemies sit 28–36 px above the surface, because the standing shot line
  is ~26 px up. (See §7, "Why shooting felt bad".)

Raising the jump (`-420` gives ~90 px) means regenerating the map with new
measurements.

### Crouch and fire

On the ground, Down crouches. In the air, the same input aims the diagonal-down
shot. Crouched, Jessica walks at 45% speed and fires only straight ahead: she
trades angle and mobility for a 24 px hitbox that passes under chest-height
fire. The boss's "Supervisor's Question" is exactly that shot.

In Arcade Physics the crouch is `body.setSize(18, 24)` plus a matching
`setOffset`, so the body shrinks from the top and the feet stay planted. Getting
the offset wrong here is the classic way to make a character sink into the floor
when crouching.

### Damage feedback

Taking a hit shows three signals at once: the `hit` pose, a 12 Hz blink through
the invulnerability window, and the Motivation bar dropping.

This was a bug for a while in the original build: the damage handler played the
`hit` animation, then the per-frame animation selector overwrote it with
`idle`/`run` in the same frame. Damage became invisible except for a small bar
in the corner, and enemies read as harmless. The fix is a timer the animation
selector respects, never a direct `play()` from the damage handler.

---

## 4. Core systems

### Motivation (health)

5 points. Short invulnerability after each hit prevents chip damage from
sustained contact. At zero: the **BURNED OUT** screen.

Health is a small reusable class (`src/systems/Health.js`) composed into any
entity, not a base class — the player, every minion and the boss share it. It
emits `changed`, `damaged` and `died` on its own emitter; the owner decides what
dying means.

### Caffeine (dash meter)

Visual justification for the dash cooldown. Refills over 0.6 s.

### KN (knowledge)

Five per stage. What you learned on the way. **The Deadline eats it** — this is
the only resource an enemy steals rather than damages.

Placement rule: everything sits **on the running line or one tile above it**,
visible from a distance. Exactly one KN sits on a platform, early, to teach that
platforms hold things. An earlier build had one floating mid-pit reachable only
by riding a moving ladder; nobody reads that as a reward, they read it as a
trick.

### Text from home (motivation refill)

*(Was a coffee until Dec 2026: coffee belongs to the dash's Caffeine meter;
Motivation comes from people. Now a phone with a heart, "You got this!"; type `cheer`.)*

Three per stage, each worth 1 point, always placed **after** a hard section —
leaving the quay, mid-staircase, and one last breath before the boss. They are a
reward for having passed, and passing is when health is low.

A text from home only disappears if it actually helped: at full Motivation it stays in
the scene waiting.

### Where run state lives

KN, Motivation and the current stage live in `src/state/GameState.js`, a module
singleton exported as one instance. It is the JS equivalent of the original
build's autoload, and it survives scene restarts — which is what makes retry
able to reset KN deliberately rather than by accident.

---

## 5. Stage structure

Every stage follows the Cuphead run-and-gun shape:

1. **Run section** — horizontal scroll, 4 beats, ~30 tiles each.
2. **Boss arena** — the last 15 tiles of the same map (480 px, exactly one
   screen). No scene change, no loading card.
3. **Finish flag** — in a corridor past the arena. Beating the boss literally
   unlocks the path.

Keeping the arena inside the same Phaser Scene matters: a scene change would
rebuild the player at full health right before the boss, erasing the texts from home the
player saved on the way. The camera lock does the framing work that a separate
scene would otherwise do.

### Camera

`camera.startFollow(player)` with `setBounds` to the map. The camera follows in
both directions.

An earlier build pushed a forward-only left bound to prevent backtracking; in
practice the camera never followed someone standing still or walking back, which
reads as a broken camera. In a 30-second stage there is nothing to gain by
blocking backtracking.

At the arena entrance the camera **freezes**: `stopFollow()` and `setBounds` to
the 480 px arena band. It stays frozen for the fight and releases on the boss's
`defeated` event.

---

## 6. Stage 1 — College

147 tiles × 12 (4704 px). One continuous route: Jessica leaves her street,
crosses the city, and arrives at the examination hall.

| Beat | Setting | Minions | Cumulative time |
|---|---|---|---|
| 1 | Victorian terrace street with shopfronts | Children, surprise exam | 10.1 s |
| 2 | Liffey quayside, two water gaps | The Deadline, surprise exam | 18.4 s |
| 3 | Staircase climbing to the college | Supervisor, surprise exam | 26.5 s |
| 4 | Final stretch to the hall door | Flying book, supervisor | 30.1 s |

Run section total: **~33 seconds** at a steady run.

### One background, one ground

The whole run uses **a single background** (the Victorian street) and **a single
ground material** (cobblestone). The only change is the examination hall at the
end.

An earlier build had four backgrounds and three ground materials. Every eight
seconds the world became somewhere else; nothing had time to establish itself,
and the red brick band of beat 3 was the loudest change on screen. With a
continuous block, arriving at the hall means something.

### Backgrounds are flat elevations

Orthographic side elevation, no perspective, no vanishing point. A background
with perspective fights a 2D platformer: the camera travels sideways, and any
fixed vanishing point announces that the scenery is a painted card.

When generating a new background, always ask for "flat orthographic side
elevation, no perspective, no vanishing point".

Two further rules make a background behave like real scenery:

- **It extends past the ground line.** The prepare step stretches the ground
  colour 60 px downward. Without it the art stops exactly where the tiles begin
  and the seam shows. The sampled row must *not* be the panel's last row — that
  is usually the dark outline, and stretching it produces a black skirt visible
  through every pit in the map.
- **Panels mirror.** Each 400 px panel repeats with alternating horizontal flip
  (`setFlipX` on alternating tiles, or a `tileSprite` per panel pair). The
  panel's right edge meets itself, so the seam does not exist.

Parallax is a `scrollFactor` of 0.6 on the background layer — one property,
where the original build needed a dedicated parallax node.

---

## 7. Enemy roster

| Enemy | HP | Behaviour | What it takes |
|---|---|---|---|
| Children | — | Run back and forth on the pavement | Speed: 35% for 1.4 s |
| Surprise exam | 2 | Hovers and sways, telegraphs, fires straight | 1 Motivation |
| The Deadline | 3 | Ground patrol, accelerates while you are near | 1 KN + 1 Motivation |
| Supervisor | 3 | Walks up and stops in your way; won't let you by until convinced | 1 Motivation on touch (never pushes) |
| Flying book | 3 | Hovers and drifts, drops books | 1 Motivation |

### Design intent per enemy

**Children.** Yellow raincoat, backpack. They deal no damage and **cannot be
shot** — bullets pass straight through, by design. Shooting a child is not in
this game, and a child sprite flashing on damage would be awful. What they do is
cling to Jessica's leg and hold her at 35% speed. That is the childminding job:
it does not hurt you, it holds you.

In Phaser this is expressed by simply never registering an overlap between the
bullet group and the children group. There is no "immune" flag to forget — the
collision never exists.

**The Deadline.** An alarm clock with a panicking face and a calendar page stuck
to it, walking the ground back and forth. It does not take life, it takes the KN
you collected, and it speeds up the longer you take. The punishment for letting
the deadline catch you is not dying — it is reaching the panel without having
studied.

**Surprise exam.** An exam sheet with a scowl and a red F, swaying in the air.
Papers do not hang frozen in space; the drift is slow enough to stay a
predictable target. It is the only enemy in the stage that simply wants to hit
you.

**Supervisor.** Grey hair, tweed, red marker held out. Pushes you backwards
without damage. He is "revise it all again".

**Flying book.** Blue hardcover with an angry face and paper wings, hovering and
dropping books. This replaced a static bookshelf that had two problems: it
competed visually with a background already made of bookshelves, and it was
deliberately indestructible — but in a run-and-gun, shooting something and
having nothing happen reads as a bug, not as "that's a wall".

### Why shooting felt bad (two causes, both measured)

Worth keeping in this document because both reappear in any engine.

1. **The shot line grazed the targets.** Jessica's standing horizontal shot
   leaves at ~26 px above the ground. Flying minions placed at 40 px had 5 px of
   overlap with the bullet — one surprise exam did not die after **5 seconds of
   continuous fire**. All flying minions now sit at 28–36 px.
2. **Bullets died on platforms.** One-way platforms blocked projectiles from
   every direction. The beat 1 awning sits exactly at shot height, so bullets
   evaporated in open air.

The JavaScript fix for (2) is structural and simpler than the original: bullets
and platforms are **separate groups with no collider between them**. Where the
original build needed a dedicated physics layer, Phaser needs one collider that
is never registered. One-way behaviour for the player is
`platform.body.checkCollision.down = false`.

Supporting weight adjustments: bullet body 12 × 10 (was 10 × 6), speed 360 (was
300), one less HP per minion, and a death pop — the sprite squashes and fades
over 0.14 s instead of vanishing on the next frame. Time to kill is 0.7–1.4 s,
against "never" in one case.

---

## 8. Boss — The Thesis Panel

### The examiners are not people

Three **empty academic gowns**, faceless, each with an object where the head
should be: glowing red eyes with a giant marking pen, a single eye in round
glasses, a bundle of loose paper.

Dehumanising does two things at once. It puts the satire on the institution
rather than on real people, and a faceless shape animates far better than a
realistic portrait at 48 × 64 — the gowns sway over 6 frames and the eyes pulse,
which a small human face cannot do without turning to mush.

### Entrance, in beats

The arena is the examination hall: Georgian sash windows with rain, wood
panelling, three lecterns, and a double door on the **right** of the frame — the
side everything new enters from, since Jessica has come from the left all stage.

1. Jessica walks into the **empty** hall: three unoccupied lecterns.
2. The camera stops following her. Input is not locked; she simply has nowhere
   left to run.
3. The back door **shakes** — the telegraph that something is coming. (Audio
   hook for a bell goes here.)
4. The three examiners come out of the door and **walk to their own lectern**,
   one at a time, right to left.
5. Each plays a personality beat on arrival: the supervisor raises the pen, the
   external adjusts the glasses, the internal leafs through papers. All from
   tweens on existing sprites — no extra cutscene art.
6. **Only then** does the name card appear, with the HP bar.
7. Attacks begin.

The order is the point. The card comes **after** they are in position, not
before: the entrance carries the tension on its own, and the name arrives as
confirmation of what you just watched, not as an announcement of what is about
to happen. The HP bar follows the same rule — showing it at the trigger gives
the boss away too early.

The panel ignores damage during the walk-in.

The sequence is written as one `async` function awaiting promise-wrapped tweens
and timers. See §11 for why every await in it must be cancellable.

### Attack patterns — fixed, not random

| Pattern | When | Sequence |
|---|---|---|
| Opening | above 50% HP | question → high sweep → fan → low sweep → revision |
| Pressure | below 50% HP | question+fan → high sweep → low sweep → revision |

Random selection looks varied and is illegible: the player never learns the
boss, they only react. A fixed sequence can be memorised, anticipated, and
improved against — which is what makes a boss fight work. Variation comes from
the pattern switching when HP drops, not from chance, and the new pattern
restarts from its beginning so the turn is readable.

Patterns are plain arrays of string keys dispatched through a lookup table of
attack functions, so adding an attack is one entry in each.

**Signature move** — "General Failure", fires once when crossing 25% HP, outside
the sequence: four back-to-back sweeps alternating high and low, demanding
crouch and jump in succession rather than a memorised safe spot.

### Everything comes from the right

Sweeps enter **horizontally from the right**, which is where the panel is. An
earlier build fired them from whichever side the player was *not* on, "to give
reading time" — which spawned shots behind her, from the empty side of the room,
with nobody there to have fired them.

Reading comes from height instead:

| Lane | Y | Answer |
|---|---|---|
| High | 250 | Crouch under it |
| Low | 280 | Jump over it |

The arena floor is **deliberately flat**. Any platform would sit above both
lanes and become a safe zone that empties the fight. The panel stays hittable
from the ground with the up-diagonal shot.

### Difficulty curve

| Constant | Value |
|---|---|
| HP | 22 |
| `INTERVAL_START` → `INTERVAL_END` | 2.0 s → 1.3 s |
| `RAMP_TIME` | 26 s |
| Combined attacks below | 50% HP |
| Signature move at | 25% HP |

The ramp is short on purpose: in a portfolio-length fight the escalation has to
happen *inside* the fight, not after it.

### Defeat

The panel does not end the stage. The gowns withdraw through the same door, the
camera releases, and the **graduation flag** drops into a corridor just past the
hall. The stage ends when Jessica walks over and touches it.

---

## 9. UI and naming

| On screen | What it is |
|---|---|
| Motivation | Health bar |
| Caffeine | Dash cooldown meter |
| KN | Knowledge collected |
| **BURNED OUT** | Game over screen |
| Resubmit Application | Retry button |
| **APPROVED** | Stage clear stamp |
| Panel's Patience | Boss HP bar |

Themed labels live in `src/ui/labels.js` behind a `USE_THEMED_LABELS` flag.
Setting it to `false` reverts the UI to neutral terms without touching a single
scene. "BURNED OUT" is fixed and not behind the flag.

A controls hint sits at the bottom of the screen for the first 7 seconds, then
fades.

### UI is its own Scene

`UIScene` runs in parallel with the gameplay scene and never scrolls with the
camera. It listens to a shared event emitter rather than reaching into the
player object, so the HUD has no reference to gameplay entities and the stage
can restart without the HUD noticing.

### End screens accept anything

BURNED OUT and APPROVED respond to the button, a click anywhere on screen, and
R / Enter / Space. On a death screen the worst outcome is a player believing the
game froze because they missed the click target. This cost a real bug once: a
full-screen overlay rectangle was swallowing clicks meant for the retry button,
and the button looked broken.

---

## 10. Art direction

### Character reference

Jessica: curly shoulder-length dark brown hair, round glasses, open navy coat
over a light shirt, dark trousers, white trainers.

### Setting references

Always real Dublin: Victorian red brick terraces with brightly painted doors and
ground-floor shopfronts, the Liffey quays, the college with IFSC towers through
the window.

### Frame specifications

| Asset | Frame size | Notes |
|---|---|---|
| Jessica | 48 × 56 | feet on line y=54; sprite drawn 4 px above body |
| Tiles | 32 × 32 | consistent across all stages |
| Background panels | 400 × 180 | extended to 400 × 240 by the prepare step |
| Small minions | 32 × 32 | |
| The Deadline | 48 × 48 | 8 walk frames |
| Examiners | 48 × 64 | 6 idle frames each |

The 48 × 56 frame and the 4 px draw offset keep the calibrated bodies (18 × 44
standing, 18 × 24 crouched) aligned with the art.

### The art is already in Phaser's native format

Every animation ships as a **horizontal strip of uniform frames**, which is
exactly what `load.spritesheet(key, url, { frameWidth, frameHeight })` expects.
No atlas packing step, no JSON, no conversion:

```js
this.load.spritesheet('jessica_run', 'sprites/jessica/jessica_run.png',
  { frameWidth: 48, frameHeight: 56 });

this.anims.create({
  key: 'run',
  frames: this.anims.generateFrameNumbers('jessica_run'),
  frameRate: 12,
  repeat: -1,
});
```

This removes an entire build step the original engine needed (generating
`SpriteFrames` and `TileSet` resources from the PNGs).

### Asset pipeline

The art-generation tools stay in Python — they do image manipulation, not game
logic, and rewriting them in Node buys nothing:

```bash
python3 tools/import_pixellab.py run "https://.../0.png" "https://.../1.png"
python3 tools/import_tilesets.py cobble=cobble.png
python3 tools/prepare_backgrounds.py
python3 tools/gen_level_stage1.py      # writes the text map
```

If the team prefers one language, `sharp` covers everything those scripts do.

### Animation gotcha

`sprite.play(key)` **restarts** an animation that is already playing. Since the
animation selector runs every frame, calling `play('crouch')` directly makes
Jessica crouch and stand in an endless loop.

The fix is Phaser's second argument: **`play(key, true)`** ignores the call if
that animation is already playing, so a non-looping animation finishes and holds
on its last frame — which is exactly the crouch idle while the button is held.

Damage is the deliberate exception: it uses `play('hit')` without the flag,
because two hits need to read as two jolts.

---

## 11. Technical

### Stack

| Layer | Choice | Why |
|---|---|---|
| Engine | Phaser 3 | Arcade physics, tilemaps, animation and scene management out of the box; the standard for this genre on the web |
| Language | JavaScript (ES modules) | No build-time type step; the codebase is small enough that types buy little |
| Bundler | Vite | Instant dev server with HMR, one-command static build |
| Hosting | Any static host | GitHub Pages, Netlify, or itch.io |

**Alternative considered:** raw Canvas 2D with a hand-written loop. More
impressive as a code sample, but it means writing a tilemap renderer, a physics
body with one-way platforms, an animation system and a camera before any of this
design exists. Phaser spends that budget on the game instead. If the goal were
"show me engine programming" rather than "show me a finished game", the answer
would flip.

### Game configuration

```js
export default {
  type: Phaser.AUTO,
  width: 480,
  height: 270,
  pixelArt: true,          // nearest-neighbour; no blur on pixel art
  roundPixels: true,       // no sub-pixel sprite jitter
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 980 }, debug: false },
  },
  scene: [BootScene, PreloadScene, Stage1Scene, UIScene],
};
```

`pixelArt: true` is the single most important line in the file. Without it the
browser smooths every sprite and the whole art direction dies.

### Physics groups replace collision layers

The original build used a bitmask of collision layers. Phaser expresses the same
relationships as groups plus the colliders you choose to register — the
relationships become explicit rather than encoded in numbers:

| Group | Collides with | Overlaps with |
|---|---|---|
| `player` | `ground`, `platforms`, `movingPlatforms` | `pickups`, `enemyHurtboxes`, `enemyBullets` |
| `enemiesWalking` | `ground`, `platforms` | — |
| `enemiesFlying` | — | — |
| `playerBullets` | `ground` | `enemiesWalking`, `enemiesFlying`, `boss` |
| `enemyBullets` | `ground` | `player` |
| `children` | `ground`, `platforms` | `player` only |

Two relationships carry design weight, and both are expressed by a collider that
is **deliberately not registered**:

- `playerBullets` has no collider against `platforms` — bullets pass through
  one-way platforms instead of dying on them.
- `playerBullets` has no overlap with `children` — shooting a child is
  impossible by construction, not by a flag someone could forget.

### Scene and module layout

```
src/
  main.js                  Phaser config and boot
  config/tuning.js         Every tunable number, frozen
  input/bindings.js        Remappable key map
  state/GameState.js       Run state singleton (KN, stage)
  scenes/
    BootScene.js
    PreloadScene.js        All asset loading, progress bar
    Stage1Scene.js         Run section + boss arena
    UIScene.js             HUD, end screens, boss card
  entities/
    Player.js
    Enemy.js               Shared behaviour, composed not inherited
    Child.js  Deadline.js  Exam.js  Supervisor.js  FlyingBook.js
    Boss.js                The Thesis Panel
    Projectile.js
  systems/
    Health.js              Emitter-based, composed into any entity
    ContactHurtbox.js      damage / slow / steal / jam
    DeathPop.js
  level/
    LevelBuilder.js        Text map -> tilemap
    spawns.js              Generated entity placements
  ui/labels.js
public/
  levels/stage1.txt
  sprites/ ...
```

### The level is still a text file

The map stays one character per tile in `public/levels/stage1.txt`, easier to
version and hand-edit than binary tilemap data. In the browser this gets
*easier* than it was: the file is fetched directly, no import step.

```js
// PreloadScene
this.load.text('stage1', 'levels/stage1.txt');

// LevelBuilder
const rows = this.cache.text.get('stage1').split('\n');
const data = rows.map(row => [...row].map(ch => LEGEND[ch] ?? -1));
const map = this.make.tilemap({ data, tileWidth: 32, tileHeight: 32 });
const tiles = map.addTilesetImage('stage1_tiles');
const ground = map.createLayer(0, tiles, 0, 0);
ground.setCollisionByExclusion([-1]);
```

Enemy vertical positions are computed from the real surface of each column, so
staircase enemies land correctly on every step without anyone working it out by
hand.

### Async sequences must be cancellable

The boss entrance and attack loop are `async` functions awaiting promise-wrapped
tweens and timers. This reads far better than the original engine's coroutines —
but it has the same hazard, and it bites harder in JavaScript because a pending
promise keeps a dead scene's closure alive.

Retrying mid-fight destroys the scene while the attack loop is parked on an
`await`. When it resumes, every object it touches is gone.

Two rules:

```js
// 1. every wait is a scene-owned promise that rejects on shutdown
wait(ms) {
  return new Promise((resolve, reject) => {
    const timer = this.scene.time.delayedCall(ms, resolve);
    this.cancels.push(() => { timer.remove(); reject(SCENE_GONE); });
  });
}

// 2. the loop treats cancellation as a normal exit, not an error
try { await this.fightLoop(); }
catch (e) { if (e !== SCENE_GONE) throw e; }
```

`this.scene.events.once('shutdown', () => this.cancels.forEach(fn => fn()))`
fires them all. Without this the console fills with "cannot read property of
null" and, worse, a destroyed scene's loop keeps spawning bullets into nothing.

### Performance budget

At 480 × 270 with a handful of sprites this is not a demanding game, but two
things are worth watching:

- **Bullets are pooled**, not created and destroyed. Phaser groups with
  `runChildUpdate` and `killAndHide` make this the default path.
- **The background is three to four `tileSprite`s**, not one image per screen.

### Build and deploy

```bash
npm run dev      # Vite dev server, HMR
npm run build    # static bundle in dist/
```

`dist/` is a folder of static files — drop it on any host. No server, no
runtime, no install for the player.

---

## 12. Roadmap

Stage 1 is the reference implementation. Stages 2–4 are designed and not built.

| Stage | Theme | Setting | Boss |
|---|---|---|---|
| 2 | Sending applications | Inside a laptop: folders, tabs, the cloud | Rejection email swarm |
| 3 | The interview | Dark code editor, LeetCode style | Interview panel |
| Final | Visa bureaucracy | A waiting queue | Patience miniboss, no combat |

The arc: the degree demands a diploma, the market demands attention, the
interview demands performance, and the state demands waiting. Each stage takes
something different — stage 1 takes knowledge and motivation; stage 2 should
take your shot; stage 3 is the interview (Motivation and Caffeine, as before).

The visa miniboss is the only one not beaten by shooting: a processing bar fills
while Jessica survives falling forms, and when it fills the way opens. A
contract-signing cutscene closes the game.

### Size target

Stage 1 sets the measure: **~30 tiles per beat, 120 total, a 33-second run, a
stage around 90 seconds**. The remaining stages should match it — the game is
portfolio material and has to fit in a short video.

### Reusable systems

Already generic, so stages 2–4 inherit them: the projectile pool, `Health`, the
contact hurtbox (damage / slow / steal / jam), telegraph-and-fire enemies,
the pickup pattern, the camera freeze, boss activation and entrance, the finish
flag, and both end screens.

Stage 2 is the cheapest next build: it reuses every system and needs only new
art and a new spawn table. Its "inside a laptop" setting is also the one that
most rewards a browser build — the game is literally running in the thing it is
depicting.
