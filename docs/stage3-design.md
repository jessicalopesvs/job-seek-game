# Stage 3 — The Interview (design)

**Status:** built (minions, boss, K shot, layout). Composure was removed in
Dec 2026: Stage 3 now plays like Stages 1 and 2, with Motivation and Caffeine.

From the brief (§12): *a dark code editor, LeetCode style. Boss: the Interview
panel.* Stage 1 took knowledge and motivation, Stage 2 took your shot; Stage 3 is the
interview itself, played with the same two meters: **Motivation and Caffeine**.

Same size as Stages 1 and 2: 4 beats × ~30 tiles, the arena in the last 15
tiles, the map 147 × 12.

---

## Meters — same as Stages 1 and 2 (Dec 2026)

The Composure meter (aim sway, "mind goes blank") was cut: it didn't play
well. Everything that used to drain composure now costs **1 Motivation**, with
the usual i-frames, and the dash (Caffeine) dodges it like everything else.
No Stage-3-only HUD.

## Beats

| Beat | Setting | Terrain | Minions |
|---|---|---|---|
| 1 | The editor | indented lines of code as steps; a comment ledge 2 tiles up holds the platform KN | Syntax error, Ticking timer, Tell me, Off-by-one |
| 2 | Test cases | flat, with three 1-tile holes ("failing tests") | Tell me, Ticking timer, Syntax error, Off-by-one |
| 3 | Off-by-one | a 3-tile gap crossed by a moving line, then a step up | Syntax error, 2 Ticking timers, Tell me, Off-by-one |
| 4 | The whiteboard | a raised run with one hole, then down to the room | Tell me, Syntax error, 2 Ticking timers, Off-by-one |
| Arena | The interview room | carpet, whiteboard, window, the desk on the right | the Interview Panel |

18 minions, about one every 6 tiles, as Stage 2 after its playtest.

## Minions

| Minion | HP | Behaviour | What it takes |
|---|---|---|---|
| Syntax error | 4 | a red squiggle crawling along a line; low, jump it | 1 Motivation |
| Ticking timer | 4 | a stopwatch in the air; when you're near it counts 3, 2, 1 over its head, then rings | 1 Motivation if you're inside the ring: shoot it first, get away or dash |
| "Tell me about yourself" | 5 | stands and sends slow "Tell me..." bubbles at chest height | 1 Motivation each: crouch under them |
| Off-by-one | 4 | a flying beetle (a bug) that hovers and blinks exactly one tile toward you every 0.9 s (half a tile up or down too) | 1 Motivation + knockback on contact |

## Boss — the Interview Flight (redesigned Dec 2026)

A shoot 'em up. Just before the arena **the paper plane waits on the ground**
as an item (her CV, folded, bobbing, tagged "Your CV"; `vehicle` in
`stage3.js`). Walking into it is the take-off: she climbs on, it lifts her up
("Your CV takes off!") and flies itself into the arena, where the fight
starts (if she jumps over it, the CV folds into a plane under her there). She flies: any direction inside
the left ~60% of the frame, shooting `</>` straight ahead (dash and K still
work). In the flight she and the plane are drawn at 70% (more room to dodge),
only **a small core on her chest takes hits** (`FLY_HITBOX`, as in a shoot
'em up), and the hazards hit with 70% of their drawn size (`SHOT_HITBOX`): a
near miss looks like one. The panel comes at her **one at a time**, each in their own aircraft,
each a round; the **Impression** bar fills across all three.

| Round | Aircraft | Moves | Attacks (taking turns) |
|---|---|---|---|
| 1 Recruiter | hot-air balloon | drifts up and down, slow | three small "Tell me..." in a fan; the big "Tell me about yourself", aimed (3 hits answer it) |
| 2 Tech Lead | drone | tracks her height, twitchy | three "O(n²)" at her height; a spread of five "{" |
| 3 Hiring Manager | private jet, canopy open: his head and shoulders show over the cockpit | swoops in a figure of eight | three "5 yrs?" aimed one after another; a wall of "O(n²)" with one gap: fly through it |

**The flow (redone Dec 2026).** The title first, on its own. Then each round:
a card slides down ("ROUND 1 · Recruiter / Tell me about yourself..."); the
aircraft comes in on a curve and settles into its hover, the interviewer
waves; each attack is wound up — the aircraft pulls back, blinks red three
times (telegraphs are red) while the interviewer calls the question out in a
yellow bubble ("O(n²)?", "In 5 years?", "Does it scale?"...) — then it lunges
as it fires, with a flash at the muzzle. Hits flash it white and knock it
back a little. Each aircraft moves its own way and leans with it (the
balloon sways, the drone tilts, the jet banks into its climbs). Impressed: an
"IMPRESSED ✓" stamp, their line ("Lovely to meet you!", "Clean code. Nice.",
"Welcome aboard!") and an exit of their own (the balloon lifts away, the
drone flips and zips off, the jet barrel-rolls and roars off). At the end
**all three come back in formation** to make the offer, then the landing.

The aircraft are drawn **empty, in the game's palette** (balloon: teal
`#1F6F5C` and cream `#D9CFB5` with a gold `#E0B130` band; drone: navy
`#2B3A67` with gold lights, rotors animated; jet: cream with a navy nose and
belly, a brick-red `#9C4A3A` tail, exhaust animated), and **the interviewers
ride them**: the same sprites as at the celebration, head and shoulders, in
the basket, on the drone's seat, in the jet's cockpit (`RIDERS`).
Rounds split the impression 30/35/35 (`roundHp`); total = difficulty HP ×
`FLIGHT_HP_SCALE` (she fires non-stop in a flight). Rules in
`src/entities/boss/flightPatterns.js` (tested), the fight in `InterviewFlight.js`.

- **The offer, then the landing:** "We'd like to offer you the job!", the
  screen fades, and the landing is **a scene of its own** (`LandingScene`; the
  stage sleeps meanwhile, so it isn't timed). The sky goes by and **the ground
  is all runway** (`runway_tile`), ACCEPT OFFER painted on it. She glides in on
  the plane (it drifts forward and settles on its own; ↑/↓ to steer). **When it
  touches the ground** it bounces, rolls to a stop, and **"Jessica Landed a
  Job!"** appears; then APPROVED and the celebration (`EndingScene`). The
  arena stays shut (`keepsArena`).
- The arena is an airfield: the sky over the city (`bg_flight`) and tarmac.

## KN in this stage

K spends 1 KN on a **STAR answer**: a gold star (3× damage). Hint: "K: give a
STAR answer".

## As built

- `src/stages/stage3.js` (definition, `code_shot`),
  `src/entities/boss/InterviewFlight.js` + `flightPatterns.js` (tested; the
  old seated Interview Panel was replaced),
  minions `SyntaxSquiggle`, `Ticker`, `TellMeBot`, `OffByOne` in
  `src/entities/enemies/`, level from `tools/gen-level-stage3.js`, spawns in
  `STAGE3_SPAWNS`.
- **Debug:** open the game with `?debug` and run `__startStage(3)` in the
  browser console to jump straight in.
- **Real art (Dec 2026):** see `docs/art-guide.md`. "Tell me" is now a
  person who paces and stops to ask (won over, never killed); the timer hovers
  in a lazy loop; three minions come in from behind (`fromLeft`): two
  interviewers ("Sorry, one more thing!", "Before you go...") and an off-by-one.
- **Not built yet:** music; the "off-by-one" is a minion, not a
  platform that moves one tile (simpler to read).

## Art and audio needed

Background panel (editor, 400 × 180, mirrors), the interview room (480 × 180),
a tileset (code block, carpet), four minions (32 × 32 or smaller), three
interviewers (48 × 64) and the desk, the projectiles (`code_shot`,
`star_answer`, `big_o`, `bracket`, `five`, `tellme`, `tellme_big`). A run track and a boss track.

## The minions are packages (Dec 2026)

Same four behaviours, new identities from the Python / ML / cloud world
(icons *inspired by* the libraries, not their logos):

| Was | Now | Behaviour |
|---|---|---|
| Syntax error | **pandas** (`Pandas.js`): a panda cub with a DataFrame | walks low; jump it or shoot it; 1 Motivation |
| Ticking timer | **cloudTimeout** (`CloudTimeout.js`): a grumpy cloud | counts 3-2-1, then "504 TIMEOUT": 1 Motivation if you're in the ring |
| Off-by-one | **numpy** (`Numpy.js`): a floating cube of dots | blinks one index toward you (IndexError); 1 Motivation + knockback |
| "Tell me" interviewer | **overfitBot** (`OverfitBot.js`): a smug ML robot | paces, then sends "acc 100%?" bubbles (1 Motivation); a machine, shot down |

## Harder (Dec 2026, playtest: "it's hard to get hit")

- The flight: her core hitbox is ~15 px drawn (`FLY_HITBOX` 22, was 14), the
  hazards hit with 85% of their size (`SHOT_HITBOX`, was 70%), they fly faster,
  there are more of them (a fan of 5 "Tell me", 4 O(n²), 7 "{", 4 "5 yrs?",
  two walls of O(n²) with the gap in different places), the rests are 25%
  shorter (`FLIGHT_REST`), and from round 2 every third attack comes with the
  other one at once.
- (The run's "mind goes blank" rule went with Composure.)

## The IDE comes alive (Dec 2026)

Playtest: the background and tiles didn't look good. Redone:

- **Background** (`bg_editor_panel`, drawn in `tools/process-art-stage3.py`):
  a calm navy backdrop with a faint dot grid and four IDE windows in one style,
  side by side: `analysis.py`, a dashboard, `query.sql`, `Solution.java` (the
  rubber duck perched on the Java window, a mug on the floor). Their content
  areas are empty: the game fills them live.
- **Live windows** (`src/level/ideScreens.js`, snippets in
  `src/level/codeSnippets.js`, tested): code is typed line by line with VS
  Code-style syntax colours, a blinking cursor and line numbers, then its
  output prints (pandas / scikit-learn analysis, SQL aggregations with result
  tables, LeetCode-style Java: Two Sum, binary search); full windows scroll,
  then the next file starts. The dashboard counts its KPIs (revenue, users,
  churn), regrows its bar chart and draws a forecast line. Each window is
  drawn once and follows the panel's nearest repeat; off-screen windows don't
  update. Window rects: `EDITOR_WINDOWS` in `stageArt.js` (keep in step with
  `WINDOWS` in the art script).
- **Tiles:** no more gutter column every 32 px (it read as vertical stripes):
  a lit edge over a status-bar band, then a dark body with a few faint dashes.
  The comment-line platforms have a lit green top edge and a soft shadow.

## The data lake (Dec 2026)

Stage 1 has the Liffey, Stage 2 a data stream: Stage 3's holes hold a **data
lake** (the pun). Tiles 2 and 3 of `stage3_tiles` are a slow teal lake with
bits and little tables in it (`waterSpeed` [7, 3]: it barely moves), written
into the holes by `tools/gen-level-stage3.js`. The small holes keep their
"X FAIL" sign and float one file each; the wide hole (the moving line's) is
the Data Lake itself: a **DATA LAKE** sign and three files dumped in it and
never read again (`lake_csv`, `lake_json`, `lake_sql`), bobbing
(`def.lake`, `StageScene.markPits` / `floatFiles`).

## The flight moves (Dec 2026)

Playtest: the flight's background was a still picture with no continuity. Now
(`src/level/flightScenery.js`) the sky over the city is `bg_flight` + its
mirror (`bg_flight_wide`, so it tiles without a seam) and scrolls while she
flies (20 px/s), and the arena's floor is the landing scene's runway rushing
past (110 px/s) over the tarmac, so the flight leads straight into the
landing. The landing scene's sky uses `bg_flight_wide` too (it showed the
seam as it scrolled).
