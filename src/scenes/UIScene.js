import Phaser from 'phaser';
import { EVENTS } from '../state/events.js';
import { GameState } from '../state/GameState.js';
import { BURNED_OUT, LABELS } from '../ui/labels.js';

const FONT = { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff' };
const HINT = 'A/D move · Space jump · J fire · W/S aim · S crouch · Shift dash';
const HINT_TIME = 7000;      // ms (§9)
const CONFIRM_DELAY = 500;   // ms before an end screen accepts input
const CONFIRM_KEYS = new Set(['KeyR', 'Enter', 'Space']);
const BOSS_BAR_W = 200;

/**
 * HUD, boss card and end screens. Runs in parallel with the stage, never
 * scrolls, and only knows the shared bus — never a gameplay object (§9).
 */
export default class UIScene extends Phaser.Scene {
  constructor() {
    super('UI');
  }

  create() {
    this.buildHud();
    this.buildBossUi();
    this.hintShown = false;
    this.endScreen = null;

    const bus = GameState.bus;
    const on = (event, fn) => {
      bus.on(event, fn, this);
      this.events.once('shutdown', () => bus.off(event, fn, this));
    };
    on(EVENTS.STAGE_START, this.onStageStart);
    on(EVENTS.MOTIVATION, this.drawMotivation);
    on(EVENTS.CAFFEINE, this.drawCaffeine);
    on(EVENTS.KN, this.drawKN);
    on(EVENTS.BURNED_OUT, this.showBurnedOut);
    on(EVENTS.BOSS_INTRO, this.showBossCard);
    on(EVENTS.BOSS_HP, this.drawBossHp);
    on(EVENTS.BOSS_DEFEATED, this.hideBossUi);
    on(EVENTS.STAGE_CLEAR, this.showApproved);

    // End screens accept the button, a click anywhere, and R / Enter / Space (§9).
    this.input.on('pointerdown', () => this.confirm());
    this.input.keyboard.on('keydown', (e) => { if (CONFIRM_KEYS.has(e.code)) this.confirm(); });

    this.onStageStart(GameState.snapshot()); // the stage may have started before us
    this.warnIfNoKeyboard();
  }

  // The game is keyboard-only. A phone or tablet gets told, not left guessing.
  warnIfNoKeyboard() {
    const touchOnly = window.matchMedia?.('(pointer: coarse)').matches
      && !window.matchMedia('(any-pointer: fine)').matches;
    if (!touchOnly) return;
    this.add.text(this.scale.width / 2, this.scale.height / 2,
      'This game needs a keyboard.\nOpen the link on a laptop or desktop.', {
        ...FONT, fontSize: '10px', align: 'center', backgroundColor: '#000000cc', padding: { x: 8, y: 6 },
      }).setOrigin(0.5).setDepth(10);
  }

  // --- HUD ---------------------------------------------------------------

  buildHud() {
    this.add.text(6, 5, LABELS.motivation, FONT);
    this.pips = [];
    this.add.text(6, 25, LABELS.caffeine, FONT);
    this.add.rectangle(6, 36, 50, 4, 0x000000, 0.5).setOrigin(0);
    this.caffeineBar = this.add.rectangle(6, 36, 50, 4, 0xc98b3c).setOrigin(0);
    this.knText = this.add.text(this.scale.width - 6, 5, '', FONT).setOrigin(1, 0);
    this.hint = this.add.text(this.scale.width / 2, this.scale.height - 6, HINT, FONT)
      .setOrigin(0.5, 1).setAlpha(0);
  }

  onStageStart(s) {
    this.drawMotivation(s.motivation, s.motivationMax);
    this.drawKN(s.kn, s.knTotal);
    this.drawCaffeine(1);
    this.hideBossUi(true);
    if (!this.hintShown) {
      this.hintShown = true;
      this.hint.setAlpha(1);
      this.tweens.add({ targets: this.hint, alpha: 0, delay: HINT_TIME, duration: 600 });
    }
  }

  drawMotivation(current, max) {
    while (this.pips.length < max) {
      this.pips.push(this.add.rectangle(6 + this.pips.length * 12, 15, 10, 6, 0xffffff).setOrigin(0));
    }
    this.pips.forEach((pip, i) => {
      const full = i < current;
      pip.setFillStyle(full ? 0xe8604c : 0x000000, full ? 1 : 0.5);
    });
  }

  drawCaffeine(value) {
    this.caffeineBar.width = 50 * value;
  }

  drawKN(count, total) {
    this.knText.setText(`${LABELS.kn} ${count}/${total}`);
  }

  // --- boss --------------------------------------------------------------

  buildBossUi() {
    const { width, height } = this.scale;
    const x = (width - BOSS_BAR_W) / 2;
    this.bossCard = this.add.text(width / 2, 58, '', {
      ...FONT, fontSize: '16px', color: '#f2ede0', stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setAlpha(0);
    this.bossLabel = this.add.text(width / 2, height - 20, LABELS.bossHp, FONT).setOrigin(0.5, 1);
    this.bossBg = this.add.rectangle(x, height - 16, BOSS_BAR_W, 5, 0x000000, 0.6).setOrigin(0);
    this.bossBar = this.add.rectangle(x, height - 16, BOSS_BAR_W, 5, 0xd01c1c).setOrigin(0);
    this.bossUi = [this.bossLabel, this.bossBg, this.bossBar];
    this.hideBossUi(true);
  }

  // The card arrives after the panel is in position, as confirmation (§8).
  showBossCard(name, current, max) {
    this.bossCard.setText(name).setAlpha(0).setScale(1.3);
    this.tweens.add({ targets: this.bossCard, alpha: 1, scale: 1, duration: 300, ease: 'Back.out' });
    this.tweens.add({ targets: this.bossCard, alpha: 0, delay: 2000, duration: 500 });
    this.drawBossHp(current, max);
    this.bossUi.forEach((o) => o.setAlpha(0).setVisible(true));
    this.tweens.add({ targets: this.bossUi, alpha: 1, duration: 300 });
  }

  drawBossHp(current, max) {
    this.bossBar.width = BOSS_BAR_W * (current / max);
  }

  hideBossUi(instant = false) {
    if (instant === true) {
      this.tweens.killTweensOf([this.bossCard, ...this.bossUi]);
      this.bossCard.setAlpha(0);
      this.bossUi.forEach((o) => o.setVisible(false));
      return;
    }
    this.tweens.add({ targets: this.bossUi, alpha: 0, duration: 400 });
  }

  // --- end screens -------------------------------------------------------

  showBurnedOut() {
    this.showEndScreen({
      title: BURNED_OUT,
      color: '#e8604c',
      button: LABELS.retry,
      onConfirm: () => GameState.resetForRetry(),
    });
  }

  showApproved(s) {
    // A stage survived but finished empty is a different kind of loss (§2).
    const line = s.kn === s.knTotal ? `${LABELS.kn} ${s.kn}/${s.knTotal}. Full marks.`
      : s.kn === 0 ? `${LABELS.kn} 0/${s.knTotal}. Approved, but you learned nothing on the way.`
        : `${LABELS.kn} ${s.kn}/${s.knTotal}. Passed, not mastered.`;
    this.showEndScreen({
      title: LABELS.approved,
      color: '#d01c1c',
      stamp: true,
      line,
      button: LABELS.playAgain,
      onConfirm: () => GameState.reset(),
    });
  }

  showEndScreen({ title, color, button, line, stamp = false, onConfirm }) {
    const { width, height } = this.scale;
    const cx = width / 2;
    const cy = height / 2;
    // The dim layer is NOT interactive: an interactive full-screen overlay once
    // swallowed the clicks meant for the retry button (§9).
    const parts = [this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0)];

    const titleText = this.add.text(cx, cy - 24, title, {
      ...FONT, fontSize: '24px', color, stroke: stamp ? color : undefined, strokeThickness: stamp ? 1 : 0,
    }).setOrigin(0.5);
    parts.push(titleText);
    if (stamp) {
      const box = this.add.rectangle(cx, cy - 24, titleText.width + 16, titleText.height + 6)
        .setStrokeStyle(2, Phaser.Display.Color.HexStringToColor(color).color).setAngle(-8);
      titleText.setAngle(-8);
      parts.push(box);
      [titleText, box].forEach((o) => o.setScale(2.5).setAlpha(0));
      this.tweens.add({ targets: [titleText, box], scale: 1, alpha: 1, duration: 220, ease: 'Quad.in' });
    }
    if (line) parts.push(this.add.text(cx, cy + 4, line, { ...FONT, color: '#dddddd' }).setOrigin(0.5));

    const btn = this.add.text(cx, cy + 24, button, {
      ...FONT, fontSize: '10px', backgroundColor: '#e8604c', padding: { x: 8, y: 4 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setBackgroundColor('#ff7a63'));
    btn.on('pointerout', () => btn.setBackgroundColor('#e8604c'));
    parts.push(btn);
    parts.push(this.add.text(cx, cy + 42, 'click, R, Enter or Space', { ...FONT, color: '#bbbbbb' }).setOrigin(0.5));

    this.endScreen = { parts, onConfirm, readyAt: this.time.now + CONFIRM_DELAY };
  }

  confirm() {
    const end = this.endScreen;
    if (!end || this.time.now < end.readyAt) return;
    end.parts.forEach((p) => p.destroy());
    this.endScreen = null;
    end.onConfirm();
    this.scene.get('Stage1').scene.restart();
  }
}
