import Phaser from 'phaser';
import { DEBUG } from '../config/debug.js';
import { DEATH_ANIM_MS } from '../config/playerArt.js';
import { TUNING } from '../config/tuning.js';
import MovementOverlay from '../debug/MovementOverlay.js';
import { carryRider } from '../entities/MovingPlatform.js';
import { createPickups } from '../entities/Pickup.js';
import Player from '../entities/Player.js';
import { spriteYForFeet } from '../entities/playerLogic.js';
import { createProjectilePool } from '../entities/Projectile.js';
import { spawnEnemies } from '../entities/enemies/index.js';
import { DECOR_TILES } from '../level/legend.js';
import { kidSound } from '../entities/enemies/Child.js';
import { createFinishFlag } from '../entities/FinishFlag.js';
import { Arena } from '../level/Arena.js';
import { applyContact, applyHazard, CONTACT } from '../systems/ContactHurtbox.js';
import { createControls } from '../input/bindings.js';
import { buildLevel } from '../level/LevelBuilder.js';
import { groundSurfaceRow, parseLevel, standingY } from '../level/parseLevel.js';
import { EVENTS } from '../state/events.js';
import { GameState } from '../state/GameState.js';
import { Progress } from '../state/Progress.js';
import { Settings } from '../state/Settings.js';
import { Accuracy, scoreRun } from '../systems/grading.js';
import { createRain } from '../level/weather.js';
import { DEPTH } from '../config/depth.js';
import { Ambience, Music } from '../audio/music.js';
import { loopSfx, playSfx } from '../audio/sfx.js';
import { bossMusicRate } from '../audio/tempo.js';

const T = TUNING.TILE;

/**
 * One stage: the run section, the boss arena and the flag (§5), built from a
 * stage definition (src/stages/stageN.js). Every stage shares this scene's
 * systems; the definition supplies the level, spawns, art and boss.
 */
export default class StageScene extends Phaser.Scene {
  constructor(def) {
    super(def.key);
    this.def = def;
  }

  create() {
    const def = this.def;
    const SPAWNS = def.spawns;
    this.spawns = SPAWNS;
    this.level = parseLevel(this.cache.text.get(def.level));
    if (this.level.errors.length) console.warn(`${def.level}.txt:`, this.level.errors);

    this.cameras.main.setBackgroundColor(def.sky);
    this.world = buildLevel(this, this.level, def.tileset, {
      groundFill: def.groundFill, platform: def.platformTexture, mover: def.moverTexture, waterSpeed: def.waterSpeed,
    });
    const { width, height } = this.world;
    // No floor on the world: falling into a pit or the Liffey leaves the map.
    this.physics.world.setBounds(0, 0, width, height, true, true, true, false);

    const arenaFloor = groundSurfaceRow(this.level, SPAWNS.arena.fromCol) * T;
    def.createBackground(this, {
      width,
      mapHeight: height,
      baseY: groundSurfaceRow(this.level, 0) * T,
      arena: { x: SPAWNS.arena.fromCol * T, floorY: arenaFloor },
    });

    this.rain = def.weather === 'rain' ? createRain(this) : null;
    Music.play(def.music ?? `stage${def.id}`, { restart: true }); // a retry starts the track over too
    Ambience.play(def.ambience ?? []);
    this.bugBuzz = this.spawns.enemies?.some((e) => e.type === 'numpy') ? loopSfx(this, 'bug') : null;
    if (this.rain && this.renderer.type === Phaser.WEBGL) {
      // The hall, roof and all, as a hole in the rain (world space: it scrolls with the map).
      const hole = this.make.graphics({ add: false });
      hole.fillStyle(0xffffff).fillRect(SPAWNS.arena.fromCol * T, -2000, (SPAWNS.arena.toCol - SPAWNS.arena.fromCol + 1) * T,
        this.level.rows * T + 4000); // roof to floor, and the floor below
      const mask = hole.createGeometryMask();
      mask.setInvertAlpha(true);
      this.rain.setMask(mask);
      this.rainMasked = true;
    }

    const knTotal = SPAWNS.pickups.filter((p) => p.type === 'kn').length;
    GameState.startStage(def.id, knTotal);

    // Jessica's shot looks like the stage (Stage 2: her skills, then "APPLY"
    // buttons at the boss). Same hitbox whatever it looks like.
    const bullets = createProjectilePool(this, {
      texture: def.bulletTexture ?? 'bullet', rotate: def.bulletRotate ?? true, textures: def.bulletTextures,
      margin: 4, // her shots end at the screen's edge: they don't fly on to hit what isn't in view yet
    });
    this.bullets = bullets;
    const speech = createProjectilePool(this, { texture: 'speech' });
    const enemyBullets = createProjectilePool(this, {
      texture: 'enemy_shot', maxSize: 20, speed: TUNING.ENEMY_SHOT_SPEED, size: TUNING.ENEMY_SHOT_SIZE,
    });
    // Stage 2's auto-reply bots: "Thank you for applying" envelopes.
    const mail = createProjectilePool(this, {
      texture: 'envelope', maxSize: 12, speed: TUNING.STAGE2.MAIL_SPEED, size: { w: 12, h: 8 },
    });
    // Stage 3's overfit bots: "acc 100%?" bubbles. They cost Motivation, like any hit.
    const talk = createProjectilePool(this, {
      texture: 'overfit', maxSize: 8, speed: TUNING.STAGE3.TELLME_SPEED, size: { w: 40, h: 10 }, // the overfit bot's bubble
      lifetime: 5, rotate: false,
    });
    const startX = SPAWNS.player.col * T + T / 2;
    const startY = spriteYForFeet(standingY(this.level, SPAWNS.player.col));
    this.player = new Player(this, startX, startY, createControls(this), bullets, GameState.motivation)
      .setDepth(DEPTH.PLAYER);
    this.player.setCollideWorldBounds(true);
    this.player.speech = speech;
    this.player.onCite = (shot) => this.cite(this.citations, shot);

    // Results (Cuphead-style): time, Motivation left, KN held, accuracy.
    this.accuracy = new Accuracy();
    this.player.onShot = (shot) => this.accuracy.fire(shot);
    // Play time, counted frame by frame in update(): only while this scene runs.
    // (this.time.now is the game's clock, which keeps going while paused, in a
    // menu, in a background tab or during the landing: runs showed 9 minutes.)
    this.playTime = 0;
    this.lastSafe = { x: startX, y: startY };

    // Motivation lives on the player's Health; GameState mirrors it for the HUD.
    const health = this.player.health;
    GameState.setMotivation(health.current, health.max);
    health.on('changed', (current, max) => GameState.setMotivation(current, max));
    health.on('died', () => this.burnOut());

    this.pickups = createPickups(this, this.level, SPAWNS.pickups);
    this.vehicle = def.vehicle ? this.placeVehicle(def.vehicle) : null;
    if (def.pitSign && this.textures.exists(def.pitSign)) this.markPits(def.pitSign, def.lake);

    this.enemies = {
      walking: this.physics.add.group({ runChildUpdate: true }),
      flying: this.physics.add.group({ runChildUpdate: true, allowGravity: false }),
      children: this.physics.add.group({ runChildUpdate: true }),
      droppedBooks: this.physics.add.group({ runChildUpdate: true }),
      // Things bullets stop on, without harm either way (Stage 2's Spam filter).
      shields: this.physics.add.group({ runChildUpdate: true, allowGravity: false, immovable: true }),
    };
    spawnEnemies(this, this.level, SPAWNS.enemies, this.enemies, {
      player: this.player, shots: enemyBullets, mail, talk, droppedBooks: this.enemies.droppedBooks,
    });

    const { fromCol, toCol } = SPAWNS.arena;
    this.arena = new Arena(this, {
      x: fromCol * T, width: (toCol - fromCol + 1) * T, floorY: arenaFloor, mapWidth: width, mapHeight: height,
    });
    this.boss = def.createBoss?.(this, { arenaX: this.arena.x, floorY: arenaFloor, player: this.player }) ?? null;
    // The finish: Ireland's flag, or the stage's own (Stage 2: the ACCEPT
    // button on the boss's invitation window, where the boss says).
    const atBoss = def.finish && this.boss?.finishX !== undefined;
    this.flag = atBoss
      ? createFinishFlag(this, this.boss.finishX, this.boss.finishY ?? arenaFloor, def.finish)
      : createFinishFlag(this, SPAWNS.flag.col * T + T / 2, standingY(this.level, SPAWNS.flag.col));
    this.bossStarted = false;
    this.cleared = false;
    if (this.boss) {
      this.boss.on('defeated', () => {
        this.player.setSpeaking(false); // the fight is over: back to shooting
        this.player.citeEnabled = false;
        if (!this.boss.keepsArena) { // Stage 3's landing happens in the arena: it stays shut
          this.arena.open();
          this.arena.release(this.cameras.main, this.player);
        }
        if (def.landing) this.startLanding(def.landing); // Stage 3: off to land the plane
        else this.flag.drop(); // beating the boss literally unlocks the path
      });
    } else {
      this.flag.place(); // a stage with no boss yet (work in progress): the way is open
    }
    // K's heavy shot: a cited source (Stage 1), Jessica's CV (Stage 2), a STAR answer (Stage 3).
    const citeTexture = this.boss?.citeTexture ?? 'citation';
    const citeImg = this.textures.get(citeTexture).getSourceImage();
    this.citations = createProjectilePool(this, {
      texture: citeTexture, maxSize: 4, lifetime: 2, rotate: false,
      speed: this.boss?.citeSpeed ?? TUNING.BOSS.CITE_SPEED,
      size: { w: citeImg.width - 2, h: citeImg.height - 4 },
    });
    this.mail = mail;
    this.talk = talk;

    this.wireCollisions(bullets, enemyBullets, speech, this.citations);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, width, height);
    cam.startFollow(this.player, true, TUNING.CAMERA_LERP, TUNING.CAMERA_LERP);

    this.lastCaffeine = -1;
    // Pause: Esc or P, or automatically when the tab loses focus (M8).
    this.input.keyboard.on('keydown-ESC', () => this.openPause());
    this.input.keyboard.on('keydown-P', () => this.openPause());
    const onBlur = () => this.openPause();
    this.game.events.on('blur', onBlur);
    this.game.events.on('hidden', onBlur);
    this.events.once('shutdown', () => {
      this.game.events.off('blur', onBlur);
      this.game.events.off('hidden', onBlur);
    });

    this.overlay = DEBUG ? new MovementOverlay(this) : null;
    if (DEBUG) {
      this.input.keyboard.on('keydown-H', () => this.player.hurt()); // test a hit
      this.drawSpawnMarkers();
    }
  }

  /**
   * Every collision relationship in the stage, in one place (§11). Two are
   * deliberately absent:
   * - playerBullets x platforms: bullets pass through one-way platforms (§7).
   * - playerBullets x children: shooting a child is impossible by construction.
   */
  wireCollisions(bullets, enemyBullets, speech, citations) {
    const { ground, platforms, movingPlatforms } = this.world;
    const { walking, flying, children, droppedBooks, shields } = this.enemies;
    const add = this.physics.add;

    add.collider(this.player, [ground, platforms, movingPlatforms]);
    add.overlap(this.player, this.pickups, (_p, pickup) => this.collect(pickup));
    if (this.vehicle) add.overlap(this.player, this.vehicle, () => this.boardVehicle());

    add.collider([walking, children], [ground, platforms]);
    add.collider(droppedBooks, ground);

    add.collider([bullets, speech, citations], ground, (bullet) => bullet.kill());
    add.overlap(bullets, [walking, flying], (bullet, enemy) => {
      if (enemy.dead || enemy.ghosted) return; // a ghosting recruiter isn't there to hit
      // Only what she can see: a shot flying on past the edge of the screen
      // used to wear down minions that hadn't appeared yet.
      if (!this.onScreen(enemy)) return;
      this.accuracy.hit(bullet);
      bullet.kill();
      enemy.takeShot();
    });
    // The Spam filter eats bullets, and shows it (§7: no silent walls).
    add.overlap(bullets, shields, (bullet, shield) => {
      bullet.kill();
      shield.block?.();
    });

    add.collider([enemyBullets, this.mail, this.talk], ground, (shot) => shot.kill());
    const hazards = [enemyBullets, this.mail, this.talk, ...(this.boss?.hazards ?? [])];
    // Sprite first: for sprite-vs-group, Arcade always calls back (sprite, member).
    add.overlap(this.player, hazards, (_p, shot) => {
      if (!this.player.dashing && applyHazard(this.player, shot.effects ?? undefined)) shot.kill(); // a dash passes through
    });
    if (this.boss) this.wireBoss(bullets, speech, citations);
    add.collider(this.player, this.arena.walls);
    add.overlap(this.player, this.flag, () => { if (this.flag.landed) this.clear(); });

    const now = () => this.time.now / 1000;
    const touch = (effects) => (_p, enemy) => {
      if (enemy.dead || !effects) return;
      if (!this.player.dashing && applyContact({ player: this.player, enemy, effects, state: GameState, now: now() })) {
        enemy.onTouched?.(); // e.g. a Loading spinner is used up once it jams you
      }
    };
    // By the enemy's kind, not its current texture: the Ghosting recruiter
    // changes texture (ghost_sheet) while ghosting, and a lookup by texture
    // found nothing there and crashed the update loop (the game froze).
    const kind = (enemy) => enemy.contactKey ?? enemy.texture.key;
    add.overlap(this.player, walking, (_p, enemy) => touch(CONTACT[kind(enemy)])(_p, enemy));
    add.overlap(this.player, flying, (_p, enemy) => touch(CONTACT[kind(enemy)])(_p, enemy));
    add.overlap(this.player, droppedBooks, (_p, book) => {
      if (!this.player.dashing && this.player.hurt(CONTACT.droppedBook.damage)) book.destroy();
    });
    add.overlap(this.player, children, (_p, child) => {
      if (!this.player.dashing && child.grab(this.player, now())) {
        kidSound(this); // one of the three voices
        applyContact({ player: this.player, enemy: child, effects: CONTACT.child, state: GameState, now: now() });
      }
    });
  }

  /**
   * The boss's side of the collisions, through the boss interface (see
   * ThesisPanel). Its hurtboxes ignore hits until it says they count.
   */
  wireBoss(bullets, speech, citations) {
    const add = this.physics.add;
    const boss = this.boss;
    add.collider(boss.groundHazards, this.world.ground, (shot) => shot.kill());
    // 'speak' bosses are answered with words: only speech reaches them.
    const attacks = boss.mode === 'speak' ? speech : bullets;
    // A wall that stops shots (Stage 2's ATS filter); wired first so a shot
    // stopped there never reaches the target behind it. K's shot isn't stopped.
    if (boss.shotBlockers) {
      add.overlap(attacks, boss.shotBlockers, (a) => {
        boss.filtered?.(a);
        a.kill();
      });
      add.collider(this.player, boss.shotBlockers);
    }
    add.overlap(attacks, boss.hurtboxes, (a, target) => {
      if (!boss.hit(target, 1, a)) return;
      // A boss hit: the minion's knock, lower and louder (or the boss's own: the swarm's "sent").
      if (boss.hitSound) playSfx(this, boss.hitSound, { gap: 120 });
      else playSfx(this, 'hit', { rate: 0.7, volume: 1.4, gap: 60 });
      this.accuracy.hit(a);
      a.kill();
    });
    if (boss.answerables) {
      add.overlap(attacks, boss.answerables, (a, obj) => {
        this.accuracy.hit(a);
        a.kill();
        boss.answer(obj);
      });
    }
    if (boss.allowCite) {
      // K's shot lands hard and clears the hazards in its way. A piercing one
      // (the CV) carries on through everything it hits.
      add.overlap(citations, boss.hurtboxes, (c, target) => {
        if (boss.hit(target, boss.citeDamage, c) && !boss.citePierces) c.kill();
      });
      add.overlap(citations, boss.hazards, (_c, hazard) => hazard.kill());
    }
  }

  /** True while at least half of `obj` is inside the camera's view. */
  onScreen(obj) {
    const v = this.cameras.main.worldView;
    return obj.x > v.x && obj.x < v.right && obj.y > v.y && obj.y < v.bottom;
  }

  /** A sign staked at the near edge of every hole (Stage 3: a failing test). */
  markPits(key, lake = null) {
    const level = this.level;
    for (let c = 1; c < level.cols; c++) {
      if (groundSurfaceRow(level, c) !== null || groundSurfaceRow(level, c - 1) === null) continue;
      let end = c;
      while (end + 1 < level.cols && groundSurfaceRow(level, end + 1) === null) end++;
      // Stage 3: a hole wide enough is the Data Lake itself, signposted, with files bobbing in it.
      const isLake = lake && end - c + 1 >= lake.minWidth && this.textures.exists(lake.sign);
      this.add.image(c * T - 10, standingY(level, c - 1), isLake ? lake.sign : key).setOrigin(0.5, 1).setDepth(DEPTH.GROUND + 1);
      if (lake) this.floatFiles(lake.floaters, c, end, isLake ? 3 : 1);
    }
  }

  /** `n` files bobbing on the data lake between columns `from` and `to`. */
  floatFiles(keys, from, to, n) {
    const row = this.level.decor.findIndex((r) => r[from] === DECOR_TILES['~']);
    if (row < 0) return;
    const surfaceY = row * T + 5; // the wave's crest in the tile
    const span = (to - from + 1) * T;
    for (let i = 0; i < n; i++) {
      const tex = keys[(from + i) % keys.length];
      if (!this.textures.exists(tex)) continue;
      const x = from * T + (span * (i + 0.5)) / n + Phaser.Math.Between(-4, 4);
      const f = this.add.image(x, surfaceY + 4, tex).setOrigin(0.5, 1).setDepth(DEPTH.WATER + 0.1)
        .setAngle(Phaser.Math.Between(-12, 12));
      this.tweens.add({ // afloat: it bobs and rocks, half sunk
        targets: f, y: f.y + 2, angle: f.angle + Phaser.Math.Between(6, 10) * (i % 2 ? 1 : -1),
        duration: Phaser.Math.Between(1300, 1900), yoyo: true, repeat: -1, ease: 'Sine.inOut',
      });
    }
  }

  /**
   * Stage 3: the paper plane (her CV, folded) waiting on the ground just before
   * the arena, bobbing, with a tag. Walking into it is the take-off.
   */
  placeVehicle({ col, texture }) {
    const x = col * T + T / 2;
    const y = standingY(this.level, col) - 14;
    const v = this.physics.add.staticImage(x, y, texture).setDepth(DEPTH.PICKUPS);
    v.body.setSize(40, 24);
    this.tweens.add({ targets: v, y: y - 5, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    v.tag = this.add.text(x, y - 22, 'Your CV', {
      fontFamily: 'monospace', fontSize: '8px', color: '#1a1a1a', backgroundColor: '#ffd84a', padding: { x: 2, y: 1 },
    }).setOrigin(0.5, 1).setDepth(DEPTH.PICKUPS);
    return v;
  }

  /** She climbs on, the plane lifts her up, then flies itself into the interview. */
  boardVehicle() {
    if (!this.vehicle?.active || this.player.flying) return;
    this.vehicle.tag.destroy();
    this.vehicle.destroy();
    const p = this.player;
    p.setFlying(true, null);
    playSfx(this, 'airplane');
    Ambience.play([...(this.def.ambience ?? []), 'wind']); // up in the air
    p.iframeTime = 2.2; // a cutscene: nothing hurts her while it takes off
    p.autopilot = { vx: 0, vy: -70 };
    const t = this.add.text(this.scale.width / 2, 50, 'Your CV takes off!', {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffffff', backgroundColor: '#2a4f9e', padding: { x: 6, y: 3 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.BULLETS);
    this.tweens.add({ targets: t, alpha: 0, delay: 1400, duration: 300, onComplete: () => t.destroy() });
    // Up first, then off to the interview (the arena starts the fight when she's in).
    this.time.delayedCall(700, () => { if (p.autopilot) p.autopilot = { vx: 140, vy: 0 }; });
  }

  collect(pickup) {
    if (pickup.kind === 'kn') {
      GameState.addKN();
      playSfx(this, 'coin');
    } else if (pickup.kind === 'cheer') {
      // A text from home ("You got this! ❤") gives Motivation back; it only
      // disappears if it actually helped (§4). (Coffee is the dash's Caffeine.)
      if (this.player.health.heal(1) === 0) return;
      playSfx(this, 'notify'); // a text from home
    }
    pickup.destroy();
  }

  update(_time, delta) {
    // A frame of play. Capped, so a stall (a tab coming back) can't add minutes.
    if (!this.cleared) this.playTime += Math.min(delta, 250);
    carryRider(this.player, this.world.movingPlatforms);
    this.player.update(delta / 1000);
    this.trackSafeGround();
    // No rain indoors. With WebGL the rain is masked out of the hall (it fell
    // inside it when she walked out to the flag); without it, it stops while
    // she's inside.
    // The rain is quieter heard from inside the hall.
    if (this.rain) {
      const a = this.arena;
      Ambience.duck('rain', this.player.x > a.x + 16 && this.player.x < a.x + a.width ? 0.25 : 1);
    }
    // The numpy cubes buzz like the bugs they are: louder the closer the nearest one.
    if (this.bugBuzz) {
      let near = Infinity;
      for (const e of this.enemies.flying.getChildren()) {
        if (e.texture.key === 'numpy' && !e.dead && e.visible) near = Math.min(near, Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y));
      }
      this.bugBuzz.set(1 - near / 260);
    }
    if (this.rain && !this.rainMasked) {
      const a = this.arena;
      const outdoors = this.player.x < a.x || this.player.x > a.x + a.width;
      if (this.rain.visible !== outdoors) {
        this.rain.setVisible(outdoors);
        this.rain.emitting = outdoors;
      }
    }
    if (this.boss && !this.bossStarted && this.arena.entered(this.player)) this.startBossFight();
    if (this.player.body.top > this.world.height) this.fell();

    const caffeine = Math.round(this.player.caffeine * 100) / 100;
    if (caffeine !== this.lastCaffeine) {
      this.lastCaffeine = caffeine;
      GameState.bus.emit(EVENTS.CAFFEINE, caffeine);
    }
    this.overlay?.update(this.player);
  }

  openPause() {
    // Not over an end screen, and not twice.
    if (this.cleared || this.player.health.isDead || !this.scene.isActive()) return;
    this.scene.pause();
    this.scene.launch('Pause');
  }

  /** K in the thesis defence: spend 1 KN on a cited argument. */
  cite(citations, { x, y, dir }) {
    if (!GameState.spendKN(1)) {
      GameState.bus.emit(EVENTS.CITE_FAILED); // nothing studied, nothing to cite
      return false;
    }
    citations.shoot(x, y, dir);
    return true;
  }

  startBossFight() {
    this.bossStarted = true;
    // The stage's track speeds up with the fight: a step at the entrance, then
    // at each third of the bar; back to normal once it's won.
    const rates = TUNING.BOSS.MUSIC_RATES;
    Music.setRate(rates[0]);
    const onHp = (current, max) => Music.setRate(bossMusicRate(current, max, rates));
    const onWon = () => Music.setRate(1, 1500);
    GameState.bus.on(EVENTS.BOSS_HP, onHp);
    GameState.bus.on(EVENTS.BOSS_DEFEATED, onWon);
    this.events.once('shutdown', () => {
      GameState.bus.off(EVENTS.BOSS_HP, onHp);
      GameState.bus.off(EVENTS.BOSS_DEFEATED, onWon);
      Music.setRate(1, 300); // a retry or the next stage starts at normal speed
    });
    this.arena.close();
    this.arena.freeze(this.cameras.main);
    this.player.setSpeaking(this.boss.mode === 'speak'); // the thesis defence: J talks
    this.player.citeEnabled = this.boss.allowCite;
    if (this.boss.allowCite) GameState.bus.emit(EVENTS.CITE_READY, this.boss.citeHint);
    const bossShot = this.def.bossBulletTexture;
    if (bossShot) this.bullets.setTextures([bossShot]); // Stage 2: from skills to APPLY
    this.boss.start();
  }

  /**
   * Stage 3: the offer is in; the landing is a scene of its own (the ground
   * all runway). This one sleeps meanwhile (its clock stops, so the landing
   * isn't timed) and the landing calls clear() when the plane is down.
   */
  startLanding(key) {
    this.cameras.main.fadeOut(500);
    this.time.delayedCall(520, () => {
      this.scene.launch(key, { stageKey: this.scene.key });
      this.scene.sleep();
    });
  }

  clear() {
    if (this.cleared) return;
    this.cleared = true;
    this.player.setVelocity(0, 0);
    const seconds = this.playTime / 1000;
    const results = scoreRun({
      seconds,
      motivation: this.player.health.current,
      motivationMax: this.player.health.max,
      kn: GameState.kn,
      knTotal: GameState.knTotal,
      accuracy: this.accuracy.share,
      difficulty: Settings.get('difficulty'),
    });
    results.seconds = seconds;
    results.accuracy = this.accuracy.share;
    Progress.recordClear(GameState.stage, GameState.kn);
    results.totalXp = Progress.addResult(GameState.stage, results);
    GameState.bus.emit(EVENTS.STAGE_CLEAR, GameState.snapshot(), results);
    this.scene.pause(); // UIScene shows APPROVED
  }

  fell() {
    this.player.fallDamage(1);
    if (!this.player.health.isDead) this.player.respawnAt(this.lastSafe.x, this.lastSafe.y);
  }

  burnOut() {
    playSfx(this, 'burnout');
    Music.sag(); // the music slows and quietens: she's run out of steam
    this.player.die();
    this.time.delayedCall(DEATH_ANIM_MS, () => {
      GameState.bus.emit(EVENTS.BURNED_OUT);
      this.scene.pause(); // UIScene owns the end screen and restarts this scene
    });
  }

  // Remember the last spot standing firmly on ground (not a platform, not an edge).
  trackSafeGround() {
    const { body } = this.player;
    if (!body.blocked.down || body.touching.down) return;
    const under = (x) => this.world.ground.getTileAtWorldXY(x, body.bottom + 1);
    if (under(body.left - 4) && under(body.right + 4)) {
      this.lastSafe = { x: this.player.x, y: this.player.y };
    }
  }

  drawSpawnMarkers() {
    const SPAWNS = this.spawns;
    const g = this.add.graphics().setDepth(DEPTH.DEBUG);
    const { fromCol, toCol } = SPAWNS.arena;
    g.lineStyle(1, 0xff00ff).strokeRect(fromCol * T, 0, (toCol - fromCol + 1) * T, this.world.height);
    g.fillStyle(0xffffff).fillRect(SPAWNS.flag.col * T + 14, standingY(this.level, SPAWNS.flag.col) - 48, 4, 48);
  }
}
