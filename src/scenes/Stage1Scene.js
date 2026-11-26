import Phaser from 'phaser';
import { STREET_PANEL } from '../art/placeholderArt.js';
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
import { ThesisPanel } from '../entities/boss/ThesisPanel.js';
import { createFinishFlag } from '../entities/FinishFlag.js';
import { Arena } from '../level/Arena.js';
import { applyContact, CONTACT } from '../systems/ContactHurtbox.js';
import { createControls } from '../input/bindings.js';
import { createBackground } from '../level/background.js';
import { buildLevel } from '../level/LevelBuilder.js';
import { groundSurfaceRow, parseLevel, standingY } from '../level/parseLevel.js';
import { STAGE1_SPAWNS as SPAWNS } from '../level/spawns.js';
import { EVENTS } from '../state/events.js';
import { GameState } from '../state/GameState.js';
import { DEPTH } from '../config/depth.js';

const T = TUNING.TILE;

export default class Stage1Scene extends Phaser.Scene {
  constructor() {
    super('Stage1');
  }

  create() {
    this.level = parseLevel(this.cache.text.get('stage1'));
    if (this.level.errors.length) console.warn('stage1.txt:', this.level.errors);

    this.cameras.main.setBackgroundColor('#9fb4c4'); // overcast Dublin sky
    this.world = buildLevel(this, this.level);
    const { width, height } = this.world;
    // No floor on the world: falling into a pit or the Liffey leaves the map.
    this.physics.world.setBounds(0, 0, width, height, true, true, true, false);

    const arenaFloor = groundSurfaceRow(this.level, SPAWNS.arena.fromCol) * T;
    createBackground(this, {
      width,
      baseY: groundSurfaceRow(this.level, 0) * T,
      panelBaseY: STREET_PANEL.h - 12, // pavement line inside the panel
      arena: { x: SPAWNS.arena.fromCol * T, floorY: arenaFloor },
    });

    const knTotal = SPAWNS.pickups.filter((p) => p.type === 'kn').length;
    GameState.startStage(1, knTotal);

    const bullets = createProjectilePool(this);
    const enemyBullets = createProjectilePool(this, {
      texture: 'enemy_shot', maxSize: 20, speed: TUNING.ENEMY_SHOT_SPEED, size: TUNING.ENEMY_SHOT_SIZE,
    });
    const startX = SPAWNS.player.col * T + T / 2;
    const startY = spriteYForFeet(standingY(this.level, SPAWNS.player.col));
    this.player = new Player(this, startX, startY, createControls(this), bullets, GameState.motivation)
      .setDepth(DEPTH.PLAYER);
    this.player.setCollideWorldBounds(true);
    this.lastSafe = { x: startX, y: startY };

    // Motivation lives on the player's Health; GameState mirrors it for the HUD.
    const health = this.player.health;
    GameState.setMotivation(health.current, health.max);
    health.on('changed', (current, max) => GameState.setMotivation(current, max));
    health.on('died', () => this.burnOut());

    this.pickups = createPickups(this, this.level, SPAWNS.pickups);

    this.enemies = {
      walking: this.physics.add.group({ runChildUpdate: true }),
      flying: this.physics.add.group({ runChildUpdate: true, allowGravity: false }),
      children: this.physics.add.group({ runChildUpdate: true }),
      droppedBooks: this.physics.add.group({ runChildUpdate: true }),
    };
    spawnEnemies(this, this.level, SPAWNS.enemies, this.enemies, {
      player: this.player, shots: enemyBullets, droppedBooks: this.enemies.droppedBooks,
    });

    const { fromCol, toCol } = SPAWNS.arena;
    this.arena = new Arena(this, {
      x: fromCol * T, width: (toCol - fromCol + 1) * T, floorY: arenaFloor, mapWidth: width, mapHeight: height,
    });
    this.panel = new ThesisPanel(this, { arenaX: this.arena.x, floorY: arenaFloor, player: this.player });
    this.flag = createFinishFlag(this, SPAWNS.flag.col * T + T / 2, standingY(this.level, SPAWNS.flag.col));
    this.bossStarted = false;
    this.cleared = false;
    this.panel.on('defeated', () => {
      this.arena.open();
      this.arena.release(this.cameras.main, this.player);
      this.flag.drop(); // beating the boss literally unlocks the path
    });

    this.wireCollisions(bullets, enemyBullets);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, width, height);
    cam.startFollow(this.player, true, TUNING.CAMERA_LERP, TUNING.CAMERA_LERP);

    this.lastCaffeine = -1;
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
  wireCollisions(bullets, enemyBullets) {
    const { ground, platforms, movingPlatforms } = this.world;
    const { walking, flying, children, droppedBooks } = this.enemies;
    const add = this.physics.add;

    add.collider(this.player, [ground, platforms, movingPlatforms]);
    add.overlap(this.player, this.pickups, (_p, pickup) => this.collect(pickup));

    add.collider([walking, children], [ground, platforms]);
    add.collider(droppedBooks, ground);

    add.collider(bullets, ground, (bullet) => bullet.kill());
    add.overlap(bullets, [walking, flying], (bullet, enemy) => {
      if (enemy.dead) return;
      bullet.kill();
      enemy.takeShot();
    });

    const { pools, examiners } = this.panel;
    add.collider([enemyBullets, pools.paper, pools.strike], ground, (shot) => shot.kill());
    // Sprite first: for sprite-vs-group, Arcade always calls back (sprite, member).
    add.overlap(this.player, [enemyBullets, ...Object.values(pools)], (_p, shot) => {
      if (this.player.hurt(1)) shot.kill(); // shots pass through a dash
    });
    // Bullets pass through the panel during the walk-in: it ignores damage (§8).
    add.overlap(bullets, examiners, (bullet, m) => { if (this.panel.hit(m)) bullet.kill(); });
    add.collider(this.player, this.arena.walls);
    add.overlap(this.player, this.flag, () => { if (this.flag.landed) this.clear(); });

    const now = () => this.time.now / 1000;
    const touch = (effects) => (_p, enemy) => {
      if (enemy.dead) return;
      applyContact({ player: this.player, enemy, effects, state: GameState, now: now() });
    };
    add.overlap(this.player, walking, (_p, enemy) => touch(CONTACT[enemy.texture.key])(_p, enemy));
    add.overlap(this.player, flying, (_p, enemy) => touch(CONTACT[enemy.texture.key])(_p, enemy));
    add.overlap(this.player, droppedBooks, (_p, book) => {
      if (this.player.hurt(CONTACT.droppedBook.damage)) book.destroy();
    });
    add.overlap(this.player, children, (_p, child) => {
      if (child.grab(this.player, now())) {
        applyContact({ player: this.player, enemy: child, effects: CONTACT.child, state: GameState, now: now() });
      }
    });
  }

  collect(pickup) {
    if (pickup.kind === 'kn') {
      GameState.addKN();
    } else if (pickup.kind === 'coffee') {
      // A coffee only disappears if it actually helped (§4).
      if (this.player.health.heal(1) === 0) return;
    }
    pickup.destroy();
  }

  update(_time, delta) {
    carryRider(this.player, this.world.movingPlatforms);
    this.player.update(delta / 1000);
    this.trackSafeGround();
    if (!this.bossStarted && this.arena.entered(this.player)) this.startBossFight();
    if (this.player.body.top > this.world.height) this.fell();

    const caffeine = Math.round(this.player.caffeine * 100) / 100;
    if (caffeine !== this.lastCaffeine) {
      this.lastCaffeine = caffeine;
      GameState.bus.emit(EVENTS.CAFFEINE, caffeine);
    }
    this.overlay?.update(this.player);
  }

  startBossFight() {
    this.bossStarted = true;
    this.arena.close();
    this.arena.freeze(this.cameras.main);
    this.panel.start();
  }

  clear() {
    if (this.cleared) return;
    this.cleared = true;
    this.player.setVelocity(0, 0);
    GameState.bus.emit(EVENTS.STAGE_CLEAR, GameState.snapshot());
    this.scene.pause(); // UIScene shows APPROVED
  }

  fell() {
    this.player.fallDamage(1);
    if (!this.player.health.isDead) this.player.respawnAt(this.lastSafe.x, this.lastSafe.y);
  }

  burnOut() {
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
    const g = this.add.graphics().setDepth(DEPTH.DEBUG);
    const { fromCol, toCol } = SPAWNS.arena;
    g.lineStyle(1, 0xff00ff).strokeRect(fromCol * T, 0, (toCol - fromCol + 1) * T, this.world.height);
    g.fillStyle(0xffffff).fillRect(SPAWNS.flag.col * T + 14, standingY(this.level, SPAWNS.flag.col) - 48, 4, 48);
  }
}
