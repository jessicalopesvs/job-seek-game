# Stage 2 — Sending Applications (design)

**Status:** signed off and built with stand-in art (minions, boss, K shot,
layout). See "As built" at the end for what differs from this draft.

From the brief (§12): *inside a laptop — folders, tabs, the cloud. Boss: the
Rejection email swarm.* Stage 1 took knowledge and motivation; **Stage 2 takes
your shot.** The browser setting matters here: the game is literally running in
the thing it depicts.

Same size as Stage 1 (§12): 4 beats × ~30 tiles, a ~33 s run, the arena in the
last 15 tiles, a ~90 s stage. Same rules: every obstacle is a real thing, not
everything kills, readable over varied.

---

## Beats

| Beat | Setting | Terrain | Minions |
|---|---|---|---|
| 1 | The desktop | icons and windows as platforms, the taskbar as the running line | Job scammer, Loading spinner |
| 2 | Folders | nested folders as steps (`Applications/final/final_v3/`) | Spam filter, Auto-reply bot |
| 3 | Browser tabs | a row of tabs climbing up; one tab closes under you (falls away) | Ghosting recruiter, Loading spinner |
| 4 | The cloud | upload bars as moving platforms across a gap ("uploading… 87%") | Auto-reply bot, Job scammer |
| Arena | The inbox | flat floor; the mail client fills the right of the frame | the Rejection email swarm |

One background for the whole run (a desktop wallpaper with windows), as Stage 1
uses one street.

## Minions — they take your shot

Like Stage 1, most don't do damage. Three of five take something else.

| Minion | HP | Behaviour | What it takes |
|---|---|---|---|
| Spam filter | — | a floating shield marked "FILTERED"; your bullets stop on it with a visible "blocked" flash | your shot: go round it or over it |
| Loading spinner | 2 | drifts toward you; on contact, a spinner sits over Jessica's head | your shot: fire jams for 1.5 s |
| Ghosting recruiter | 3 | a person who walks up and down ("Tell me more about your experience!"), then every few seconds ghosts you: turns into a see-through bedsheet ghost ("..."); while ghosted, bullets pass through | your shot (wasted on nobody) + 1 Motivation on contact |
| Auto-reply bot | 3 | stands and fires "Thank you for applying" envelopes straight ahead | 1 Motivation — the only one that simply wants to hit you |
| Job scammer | 2 | a shady person in a trench coat, fedora and sunglasses, waving cash: paces, then hustles at you pitching ("Earn money from home!", "Just pay a small fee!"); human, so won over ("...fine, I'll get a real job.") | 1 Motivation on contact |

The Spam filter is deliberately unshootable, so it must *show* that it blocks:
in a run-and-gun, shooting something with no reaction reads as a bug (§7, the
bookshelf lesson).

## Boss — the Rejection Email Swarm

- **Setting:** the inbox. A huge mail client window on the right of the frame,
  the unread counter at the top. Everything comes from the right, as in Stage 1.
- **HP is the unread count** ("Unread: 22"). Each envelope shot down is marked as
  read. The bar label: "Inbox" (themed) / "BOSS" (neutral). *(Changed after
  playtest: the window is the target and the bar is "Applications Sent"; see
  "As built".)*
- **Jessica shoots** in this fight (mode `shoot`), unlike the thesis defence.
  In this stage her shots are **"APPLY" buttons**.
- **Formations, fixed not random:**

| Attack | Sequence | Answer |
|---|---|---|
| Line | a row of envelopes along the high or low lane | crouch / jump |
| V | a V formation that opens toward you | stand in the gap |
| Circle | envelopes orbit the inbox, then fly out one by one | shoot them as they leave |
| Auto-reply | "Thank you for applying" letters that jam your fire on contact | dodge or dash |

- **Below 50%:** Reply-All, two formations at once.
- **Signature at 25%:** *"We regret to inform you"* — a wall of letters sweeping
  across with one gap, high then low then high, as Stage 1's General Failure.
- **Defeat:** "Inbox zero". The window minimises to the taskbar and the flag
  drops.
- Difficulty uses the same three levels and the same scaling as Stage 1.

## KN in this stage

K spends 1 KN on sending **her CV** (first drafted as a tailored cover letter) — a piercing shot that
marks a whole formation as read (clears every envelope it passes). Same key and
trade-off as citing a source in Stage 1.

## Art and audio needed

- Background: desktop wallpaper panel with windows, 400 × 180 (mirrors like
  the street).
- Tileset: window frame, taskbar, folder, tab, upload bar, the inbox floor.
- Minions: the five above, 32 × 32 (see `art-guide.md` for format).
- Boss: the mail client window, envelopes (small and large), the unread counter.
- Music: a run track and a boss track.

## Decisions

All three proposals were approved as drafted: the five minions, the swarm with
the unread count as HP, and K as a piercing special shot. After playtest: the
shots became "APPLY" buttons and the K shot became Jessica's CV.

## As built

- **Minions** in `src/entities/enemies/`: `SpamFilter` (shields group, shows
  "FILTERED", rate-limited), `LoadingSpinner` (jams fire 1.5 s, then it's used
  up; a spinner turns over Jessica's head), `GhostingRecruiter` (2.5 s shown /
  1.5 s faded), `AutoReplyBot` (stands, telegraphs, fires a chest-high envelope:
  crouch under it), `ScamOffer` (was `PopupAd`; slides in from the screen's right edge when you
  get near). HP in `TUNING.STAGE2.HP`.
- **After playtest (more, tougher minions):** 18 minions instead of 8, about
  one every 6 tiles, with every beat mixing three or four kinds. HP raised:
  spinner 3, ghost 5, auto-reply bot 5, scam 4.
- The Spam filter sits in front of an auto-reply bot and a KN in beat 2, so the
  way through is over it.
- **Boss, after playtest: keep applying.** The theme is persistence: the
  candidate gets rejections every day and keeps applying anyway.
  - **The target is the inbox window.** Every APPLY shot that reaches it is an
    application sent: a green tick rises off it and the bar, "Applications
    Sent", fills. You need difficulty HP x 2 applications (44 on Bachelor).
    A banner says so when the fight starts.
  - **Every application gets an answer.** Every 5 applications (or after
    4 s with none, because rejections come anyway), the window replies with
    the next formation. After each reply there's a breather (the difficulty's
    interval x 1.2, about 2.4 s on Bachelor at the start), and applications
    sent during it don't count toward the next reply, so waves never stack. The first email of each reply carries a speech bubble,
    "Unfortunately...". The red badge counts the rejections received.
  - **Rejections can't be shot down**, only dodged: APPLY shots pass through
    them. The more you apply, the more comes back. `replyDue()` in
    `swarmPatterns.js` (tested) holds the rule.
  - Formations, in fixed order: Line high (5, crouch), Line low (3, jump),
    V (5 aimed at you, stand in a gap), Circle (6 orbit in front of the window,
    then fly at you one by one), Auto-reply (2 "thank you" letters that jam).
    Below 50%: two at once.
  - Signature "We regret to inform you": three walls of envelopes. The first
    and last leave a gap at the floor (crouch); the middle is a low stack two
    envelopes high (22 px, a jump rises 46), so jump it. It used to be a
    solid column you could only dash through; playtest found it read as
    impossible.
  - **Defeat:** the mail stops, one new email arrives (the badge turns green,
    "1") and the window opens on the **interview invitation** with an ACCEPT
    button. Then it minimises to the taskbar and the flag drops.
- **Jessica's shots** in Stage 2 are "APPLY" buttons (`apply_btn`, 35 × 13,
  5 × 7 letters after playtest found 3 × 5 unreadable), upright at every aim;
  same hitbox as a bullet. Stage definitions can set `bulletTexture` for this.
- **K** sends Jessica's CV (`cv`): it counts as 3 applications and clears
  every rejection in its path on the way to the window.
- **Not built yet:** the tab that closes under you in beat 3 (needs a
  collapsing platform), and real art and music.

## ATS filter wall (added Dec 2026)

In the boss fight, a steel wall marked **ATS** slams down in front of the
inbox at times: a red line on the floor warns where it lands (and a banner
names it the first time), it stays down `ATS_DOWN` s, then lifts, every
`ATS_EVERY` s after `ATS_FIRST` s (`TUNING.STAGE2`). While it's down it stops
APPLY shots (with a "FILTERED" flash) and Jessica; anyone under it is pushed
out to the left. **A CV (K) gets through**: a tailored CV beats the ATS. The
wall lifts for good when the invitation arrives.

The Pop-up ad became the **Job scammer** (key `scam`, `ScamOffer.js`): a
person, not a window, so a ground walker that's won over, never killed.

**NPCs move more (Dec 2026):** the recruiter walks faster (55 px/s), the
auto-reply bot stomps about its patch between shots and stops to fire, the
spinner drifts faster on a loopy wobble, and the Spam filter sways in a slow
figure-of-eight. People (recruiter, scammer) are 48 px full-body walkers.
Contact effects are looked up by `enemy.contactKey` (the kind), not the
current texture: the recruiter's ghost texture once crashed the game.

## Jessica's shot and the finish (Dec 2026)

- **In the run she fires her skills**: chips reading `SQL`, `PYTHON`, `EXCEL`,
  `TEAMWORK`, a different one each shot (`SKILLS` in `placeholderArt.js`,
  drawn in code). An APPLY button made no sense against a scammer; skills do:
  she argues with what she knows (people are won over by it).
- **At the inbox she fires APPLY buttons** (`bossBulletTexture`): the pool
  switches when the boss fight starts.
- **No flag at the end of Stage 2.** When the invitation arrives, the
  window's own ACCEPT button pops up and pulses (`finish: { texture:
  'accept_btn' }`, at the boss's `finishX`/`finishY`). Walking up to the window
  and into it accepts the interview and clears the stage.

## The boss window: one posting after another (Dec 2026)

The target is now a **job board page** (`job_window`), not the mail client.
Every APPLY shot that lands stamps it **"Applied ✓"** and the page moves on to
the next posting: a new logo, title, company, place and line like "Over 100
applicants" (`jobAt(n)` in `swarmPatterns.js`, made-up companies only). The tab
counts them: "Jobs (n)". The rejection emails still come out of it, the
unread badge still counts them, and the win still opens the invitation.

## The map, redone (Dec 2026)

`tools/gen-level-stage2.js` builds the four beats on the new tiles:
- **Desktop (0-29):** a desktop icon step, a window's title bar above it (the
  platform KN), a 1-tile gap, a small window to hop on.
- **Folders (30-59):** nested folders as stairs up and down, two 1-tile gaps.
- **Browser tabs (60-89):** a row of tabs up high with gaps between them and
  a higher tab bar for the brave.
- **The cloud (90-119):** two wide gaps crossed by upload bars (movers).
- **Inbox (120-134):** flat, at the cloud's height.

19 minions, four or five a beat, every beat mixing kinds. Walkers patrol flat
stretches only (a test checks it). **The ATS fires too:** while it's down it
spits three rejected CVs (`ats_shot`, 1 damage), low, high, low, each warned by
the wall flashing red (`TUNING.STAGE2.ATS_SHOTS`).

## From behind, and the invitation (Dec 2026)

- **Minions from the left:** a spawn with `fromLeft: true` stays hidden until
  Jessica passes its column, then walks in from the left edge of the screen
  heading right (`enterFromLeft` in `enemies/index.js`), saying `line` if it
  can talk. Three in Stage 2: a scammer ("Psst! Hey, you!") on the desktop, a
  recruiter ("Wait! One more question!") after the tabs, a spinner before the inbox.
- **The invitation** is a proper email now (`inbox_invite` + text in
  `RejectionSwarm.invitation`): "Inbox · 1 new", the sender (the last company
  she applied to, with its logo), "to: Jessica", the subject "Invitation to
  interview", a line naming the job she applied for, a time slot
  ("Thu 10:00 · video call") and the ACCEPT button. It stays until she accepts.
