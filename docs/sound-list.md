# Sound list — Help Jessica Get a Job

Every sound the game should have, by where it plays. **In the game now**
(Dec 2026, all from Epidemic Sound, files in `src/audio/`):

| In use | File | Where |
|---|---|---|
| `menu` | Pagan Rituals — Roy Edwin Williams | title, settings, controls, credits |
| `stage1` | The Fiddle Tamer — Roy Edwin Williams | Stage 1 (and its boss) |
| `stage2` | Seashore — Adriel Fair | Stage 2 (and its boss) |
| `stage3` | Hill Walk — Rune Dale | Stage 3 (and the flight) |
| `landing` | Harp and Bodhrán | the landing scene |
| `ending` | Toma — Sonido Mundial | the celebration |
| ambience `street`, `rain` | Urban Ambience (Oxford Circus); Light Rain | Stage 1 (the rain ducks inside the hall) |
| ambience `wind` | Cold Wind | from boarding the plane, the flight, the landing |
| sfx `shot` | Suppressed Pistol, cut to one shot (.m4a) | every shot she fires |
| sfx `jump` | Footsteps Land/Jump (.m4a) | her jump; the touchdown (slowed) |
| sfx `coin` | Coin, Digital Ting | a KN |
| sfx `notify` | Menu UI Notification 02 | a text from home; the interview invitation |
| sfx `click` | UI Click | menus: move and choose |
| sfx `bell` | Pings, Tings, Desk Bell | IMPRESSED; the landing |
| sfx `airplane` | airplane (.m4a) | the paper plane takes off |
| sfx `bug` | flyingbug (.m4a), a loop | the numpy cubes buzz, louder the nearer |
| sfx `dash` | Swooshes, Fast Swipe Through Air 02 | the dash |
| sfx `hurt` | Rubber Impact, Balloon Hit, Thud | she loses Motivation |
| sfx `hit` | Windows Knock, Finger Taps | a shot lands on a minion; on a boss, lower and louder |
| sfx `bossIntro` | Stinger, Cartoon, Dramatic, Big Hit | a boss's name card |
| sfx `telegraph` | Scifi Alarm Alerts 03 | a boss attack winding up |
| sfx `approved` | Victory Musical Snippet, 8Bit | APPROVED (replaced the bell there) |
| sfx `offer` | Victory, Achievement, Orchestra | "We'd like to offer you the job!" |
| sfx `spamBlock` | Cartoon Anvil Hit | a shot stops on the Spam filter or the ATS wall |
| sfx `mailPing` | Email Get 01 | the inbox answers with rejections |
| sfx `applied` | Notification, Vintage, Sent | an APPLY lands on the job board |
| sfx `uiBack` | Click, Select, Previous | Esc / back in menus |
| sfx `fall` | 8 Bit Fall Tone 03 | she falls into a pit |
| sfx `burnout` | Female Frustrated Grunts (.wav → burnedout.m4a) | Motivation hits zero |

Wiring: music and ambience stream (`src/audio/music.js`: `Music`,
`Ambience`); effects are preloaded (`src/audio/sfx.js`: `playSfx`,
`loopSfx`), at the Settings' Sound volume. The rest of this list is still to find.

Priority: **1** = the game feels broken without it, **2** = makes it feel
finished, **3** = polish.

Style: short, soft-edged, cozy (the art's warm pixel look); chiptune-tinged
but not harsh. Effects 8–16-bit flavoured, under 1 s unless noted. Music
loops seamlessly. A licence and a credit for every file (see the end).

### Still to find (updated Dec 2026)

✅ in the game, ⚠️ covered by a stand-in (said which), ❌ missing.

- **Priority 1:** `enemy_pop` (a minion
  destroyed), `won_over` (a person convinced), `boss_defeat`,
  `jingle_burnout` (optional now: the grunt covers it); a shot per stage (one shared shot now).
- **Priority 2:** `land`, `jam`, `cite`,
  `cite_empty`, `child_grab`, `supervisor_ask`, `exam_shot`, `deadline_ring`,
  `bot_fire`, `ghost_vanish`, `ats_slam`/`ats_scan` (the wall dropping;
  shots stopping on it play `spamBlock`), `cloud_tick`/`cloud_timeout`,
  `examiner_question`, `examiner_slam`, `balloon`/`drone`/`jet`,
  `ui_pause`/`ui_resume`, `results_tick`, `grade`.
- **Priority 3:** `step`, `crouch`, `book_flap`, `scam_pitch`, `pandas_walk`,
  `overfit_bubble`, `cheer_full`, `amb_hall`, `amb_laptop`, `amb_ide`.

Search words that work on Epidemic Sound: whoosh, hit, punch, pop, approve,
success fanfare, warning, game over, stamp, typing, alarm clock, paper.
Drop the files in `src/audio/` (any name); they're wired in `src/audio/sfx.js`.

---

## Music

| Id | Where | Feel | P | In game |
|---|---|---|---|---|
| `music_menu` | title, settings, controls, credits | the opening theme | 1 | ✅ Pagan Rituals |
| `music_stage1` | Stage 1, the run (Dublin in the rain) | light Irish folk, walking pace, a bit cheeky | 1 | ✅ The Fiddle Tamer |
| `music_boss1` | the thesis defence | the folk theme, tense, faster, a ticking undertone | 1 | ✅ the Stage 1 track, sped up in steps (1.08–1.22×) |
| `music_stage2` | Stage 2, inside the laptop | lo-fi synth, bouncy, "clicking through job boards" | 1 | ✅ Seashore |
| `music_boss2` | the Rejection Email Swarm | the same, driving, notification pings in the beat | 1 | ✅ the Stage 2 track, sped up in steps |
| `music_stage3` | Stage 3, the IDE | focused lo-fi coding beat | 1 | ✅ Hill Walk |
| `music_boss3` | the Interview Flight | soaring, heroic, the stage theme lifted up | 1 | ✅ the Stage 3 track, sped up in steps |
| `music_landing` | the landing scene | calm, hopeful, building to a resolve | 2 | ✅ Harp and Bodhrán |
| `jingle_approved` | APPROVED (stage cleared) | a short triumphant sting, 2–3 s | 1 | ✅ Victory Snippet, 8Bit ("reach end stages", `approved`) |
| `jingle_burnout` | BURNED OUT (game over) | a soft deflating sting, 2 s | 1 | ⚠️ the `burnout` grunt plays as she falls; no jingle on the screen |
| `music_ending` | the celebration | the menu theme as a full, happy party arrangement | 2 | ✅ Toma |

## Jessica

| Id | When | Feel | P | In game |
|---|---|---|---|---|
| `jump` | she jumps | a light hop | 1 | ✅ `jump` |
| `land` | she lands from a jump or fall | a soft step | 2 | ❌ |
| `step` | running (every other footfall) | quiet; cobbles / clicky keys / soft carpet by stage | 3 | ❌ |
| `dash` | dash (L) | a quick whoosh with a coffee-slurp tail | 1 | ✅ Swooshes, Fast Swipe Through Air 02 |
| `crouch` | crouches | a faint fabric rustle | 3 | ❌ |
| `shot_idea` | Stage 1 shot: the bolt of an idea | a small bright zap ("ding" of an idea) | 1 | ⚠️ one shared shot (`shot`) |
| `shot_skill` | Stage 2 run shot: a skill chip | a soft chip "tick" | 1 | ⚠️ one shared shot (`shot`) |
| `shot_apply` | Stage 2 boss shot: APPLY | a satisfying button click | 1 | ⚠️ one shared shot (`shot`) |
| `shot_code` | Stage 3 shot `</>` | a keyboard "clack" | 1 | ⚠️ one shared shot (`shot`) |
| `cite` | K: citation / CV / STAR answer | a heavier "whump" + sparkle, per stage | 2 | ❌ |
| `cite_empty` | K with no KN | a dull "nope" | 2 | ❌ |
| `hurt` | loses Motivation | an "oof" thud (no voice, or a tiny non-word) | 1 | ✅ Rubber Impact, Balloon Hit, Thud ("ooff") |
| `burnout` | Motivation hits zero | a slow sigh-like descending tone | 1 | ✅ Voices, Female, Frustrated Grunts (`burnout`) |
| `fall` | falls in a hole | a drop whistle | 2 | ✅ 8 Bit Fall Tone 03 (`fall`, in place of the hurt sound) |
| `jam` | fire jammed (loading spinner) | a stuck-loading "whirr-click" | 2 | ❌ |
| `board_plane` | she picks up the paper plane | paper folding, then a whoosh up | 2 | ✅ `airplane` |
| `touchdown` | the plane lands | a paper skid and a bump | 2 | ✅ `jump` slowed + `bell` |
| `kid` | a child comes on screen, chatters every 4–8 s while visible, and grabs her leg (Stage 1); never two at once | a child's voice, the three shuffled | 2 | ✅ kids1-uva, kids2-balbuciando, kids3-cachorrolate |
| `seagull` | gulls cross the sky (half the flocks, at most every 8 s) | a gull's cry | 3 | ✅ seagull sound |

## Pickups

| Id | When | Feel | P | In game |
|---|---|---|---|---|
| `pickup_kn` | a KN (knowledge) | a page flip + a bright chime | 1 | ✅ `coin` |
| `pickup_cheer` | a text from home | a phone "ding-ding" with a warm tail | 1 | ✅ `notify` |
| `cheer_full` | touching one at full Motivation (it stays) | a soft "already full" blip | 3 | ❌ |

## Minions

| Id | When | Feel | P | In game |
|---|---|---|---|---|
| `enemy_hit` | a minion is hit | a small thwack (shared) | 1 | ✅ Windows Knock, Finger Taps (`hit`) |
| `enemy_pop` | a minion is destroyed | a puff / pop (shared) | 1 | ❌ |
| `won_over` | a person is won over (approval bar full) | an approving "mm-hm!" chime | 1 | ❌ |
| `exam_shot` | the exam spits a crumpled F | paper crumple + toss | 2 | ❌ |
| `child_grab` | a child clings to her | a giggle | 2 | ❌ |
| `supervisor_ask` | the supervisor asks about the thesis | a short mumble (no words) | 2 | ❌ |
| `book_flap` | the flying book | page flutter, looping while near | 3 | ❌ |
| `deadline_ring` | the Deadline alarm clock | an alarm-clock rattle | 2 | ❌ |
| `spam_block` | a shot stops on the Spam filter | a dull "bonk" | 1 | ✅ Cartoon Anvil Hit (`spamBlock`; the ATS wall too) |
| `ghost_vanish` | the recruiter ghosts / comes back | a whoosh out / in | 2 | ❌ |
| `scam_pitch` | the scammer pitches | a sly "psst" / cash flick | 3 | ❌ |
| `bot_fire` | the auto-reply bot fires a letter | a fax/printer zip | 2 | ❌ |
| `spinner_jam` | a spinner lands on her | the loading whirr (see `jam`) | 2 | ❌ |
| `pandas_walk` | the pandas cub | tiny squeaky steps | 3 | ❌ |
| `cloud_tick` / `cloud_timeout` | the cloud counts 3-2-1, then 504 | ticks, then a buzz | 2 | ❌ |
| `numpy_blink` | the numpy cube blinks an index | a digital blip | 2 | ⚠️ a buzz loop by distance instead (`bug`) |
| `overfit_bubble` | the overfit bot's "acc 100%?" | a smug robot beep | 3 | ❌ |

## Bosses

| Id | When | Feel | P | In game |
|---|---|---|---|---|
| `boss_intro` | a boss's name card appears | a dramatic sting | 1 | ✅ Stinger, Cartoon, Dramatic, Big Hit (`bossIntro`) |
| `telegraph` | any attack winds up (red flash) | a short rising warning tone | 1 | ✅ Scifi Alarm Alerts 03 (all three bosses) |
| `boss_hit` | a hit on a boss | a firmer thwack than `enemy_hit` | 1 | ✅ the minion knock, lower and louder (`hit`); the swarm plays `applied` |
| `boss_defeat` | a boss is beaten | a release chord | 1 | ❌ |
| `examiner_question` | thesis: a "?" or "!" volley | a pen scratch / murmur | 2 | ❌ |
| `examiner_slam` | thesis: the big "!" slams | a gavel thud | 2 | ❌ |
| `mail_ping` | swarm: rejection emails fly | an email "ping" | 1 | ✅ Email Get 01 (`mailPing`, once per reply) |
| `applied` | swarm: an application sent (page flips) | a "sent" swoosh | 1 | ✅ Notification, Vintage, Sent (each APPLY that lands) |
| `ats_slam` / `ats_scan` | swarm: the ATS wall drops / scans / spits | a metal slam; a scanner beep | 2 | ❌ |
| `invite` | swarm: the invitation arrives | a special, warm notification | 1 | ✅ `notify` |
| `balloon` / `drone` / `jet` | flight: each aircraft's presence | burner puff / rotor hum / jet whine (loops) | 2 | ❌ |
| `impressed` | flight: "IMPRESSED ✓" stamp | a rubber stamp + small cheer | 1 | ✅ `bell` |
| `offer` | "We'd like to offer you the job!" | the biggest fanfare in the game | 1 | ✅ Victory, Achievement, Orchestra (`offer`) |
## Interface

| Id | When | Feel | P | In game |
|---|---|---|---|---|
| `ui_move` | moving between menu items | a soft tick | 1 | ✅ `click`, higher |
| `ui_select` | choosing | a confirm click | 1 | ✅ `click`, lower |
| `ui_back` | back / cancel | a lower click | 1 | ✅ Click, Select, Previous (`uiBack`, Esc in menus) |
| `ui_pause` / `ui_resume` | pause menu opens / closes | a muffle in / out | 2 | ❌ |
| `results_tick` | the results lines counting up | a quick ticking | 2 | ❌ |
| `results_stamp` | the APPROVED stamp lands | a rubber stamp thump | 1 | ✅ `bell` |
| `grade` | the grade appears (First Class...) | a chime, brighter for better grades | 2 | ❌ |

## Ambience (loops, quiet under the music)

| Id | Where | Feel | P | In game |
|---|---|---|---|---|
| `amb_rain` | Stage 1 outdoors (not in the hall) | steady soft rain | 2 | ✅ Light Rain (ducks in the hall) |
| `amb_street` | Stage 1: the bus passing, gulls | a bus rumble pass-by; gull calls | 3 | ⚠️ Urban Ambience (no bus/gull calls) |
| `amb_hall` | the examination hall | a quiet room tone, a cough | 3 | ❌ |
| `amb_laptop` | Stage 2 | a soft fan hum, distant notification blips | 3 | ❌ |
| `amb_ide` | Stage 3 run | keyboard typing far off | 3 | ❌ |
| `amb_wind` | the flight and the landing | wind rush | 2 | ✅ Cold Wind |

---

## Wiring (when the files arrive)

- Music: add each track to `TRACKS` in `src/audio/music.js` and call
  `Music.play(key)` per scene (stage run → boss on `startBossFight`).
- Effects: load them in `PreloadScene` with Phaser's sound manager (short
  files are fine in memory, unlike the 10-minute music) and add an
  **SFX volume** next to the music volume in Settings.
- Free sources with clear licences: freesound.org (check each file: CC0 or
  CC-BY), Kenney's audio packs (CC0), OpenGameArt; or generate the effects
  with jsfxr / ChipTone. Record the source, author and licence of every file
  in the credits (the menu theme has none recorded yet).
