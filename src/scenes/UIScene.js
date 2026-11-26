import Phaser from 'phaser';
import { EVENTS } from '../state/events.js';
import { GameState } from '../state/GameState.js';
import { Settings } from '../state/Settings.js';
import { BURNED_OUT, labels } from '../ui/labels.js';
import { celebrate, playStage, quitToTitle } from './flow.js';
import { nextStage } from '../stages/registry.js';
import { keyLabel } from '../input/keymap.js';
import { XP_RULES } from '../systems/grading.js';
import { playSfx } from '../audio/sfx.js';
import { Music } from '../audio/music.js';
import { Progress } from '../state/Progress.js';
import { capsAndWord, controlRows, controlsStrip } from '../ui/keyHints.js';

const XP_MULT = XP_RULES.MULTIPLIER;

const FONT = { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff' };
const HINT_TIME = 8000;      // ms the key-cap strip stays at the start of a stage (§9)
const CONFIRM_DELAY = 500;   // ms before an end screen accepts input
const CONFIRM_KEYS = new Set(['Enter', 'Space']);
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
    on(EVENTS.CITE_READY, this.showCiteHint);
    on(EVENTS.CITE_FAILED, this.flashNoKN);

    // End screens accept the button, a click anywhere, and R / Enter / Space (§9).
    this.input.on('pointerdown', () => this.confirm());
    this.input.keyboard.on('keydown', (e) => {
      if (CONFIRM_KEYS.has(e.code)) this.confirm();
      else if (e.code === 'KeyR') this.confirm('again');
      else if (e.code === 'Escape' && this.endScreen) quitToTitle(this);
    });

    // Labels can be switched in Settings mid-run (from the pause menu).
    const onSettings = (key) => { if (key === 'themedLabels') this.refreshLabels(); };
    Settings.on('changed', onSettings);
    this.events.once('shutdown', () => Settings.off('changed', onSettings));
    this.refreshLabels();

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
    this.motivationLabel = this.add.text(6, 5, '', FONT);
    this.pips = [];
    this.caffeineLabel = this.add.text(6, 25, '', FONT);
    this.add.rectangle(6, 36, 50, 4, 0x000000, 0.5).setOrigin(0);
    this.caffeineBar = this.add.rectangle(6, 36, 50, 4, 0xc98b3c).setOrigin(0);
    this.knText = this.add.text(this.scale.width - 6, 5, '', FONT).setOrigin(1, 0);
    // The controls as key caps on a dark band (the old 8 px line wasn't legible).
    this.hint = controlsStrip(this, this.scale.height - 12).setAlpha(0);
  }

  refreshLabels() {
    const l = labels();
    this.motivationLabel.setText(l.motivation);
    this.caffeineLabel.setText(l.caffeine);
    this.bossLabel.setText(this.bossLabelText ?? l.bossHp);
    if (this.kn) this.drawKN(this.kn.count, this.kn.total);
  }

  onStageStart(s) {
    this.drawMotivation(s.motivation, s.motivationMax);
    this.drawKN(s.kn, s.knTotal);
    this.drawCaffeine(1);
    this.hideBossUi(true);
    if (!Progress.tutorialSeen) {
      this.showHowToPlay(); // the very first run: the controls, before anything moves
    } else if (!this.hintShown) {
      this.flashHint();
    }
  }

  flashHint() {
    this.hintShown = true;
    this.hint.setAlpha(1);
    this.tweens.add({ targets: this.hint, alpha: 0, delay: HINT_TIME, duration: 600 });
  }

  /**
   * The first run: a card with every control as key caps and what to do. The
   * stage waits (paused) until a key or a click; then the strip reminds her.
   */
  showHowToPlay() {
    const { width, height } = this.scale;
    const stageKey = GameState.sceneKey;
    this.scene.pause(stageKey);
    const parts = [];
    parts.push(this.add.rectangle(0, 0, width, height, 0x000000, 0.6).setOrigin(0));
    const panelW = 340;
    const panelH = 176;
    const left = (width - panelW) / 2;
    const top = (height - panelH) / 2;
    parts.push(this.add.rectangle(left, top, panelW, panelH, 0x0d1424, 0.95).setOrigin(0).setStrokeStyle(1, 0xffd84a));
    parts.push(this.add.text(width / 2, top + 14, 'HOW TO PLAY', {
      fontFamily: 'monospace', fontSize: '14px', color: '#ffd84a',
    }).setOrigin(0.5));
    const rows = controlRows();
    rows.forEach(([word, keys], i) => {
      const col = i < 4 ? 0 : 1;
      const r = capsAndWord(this, left + 22 + col * 165, top + 40 + (i % 4) * 20, keys, word);
      parts.push(...r.objects);
    });
    parts.push(this.add.text(width / 2, top + 130,
      'Reach the end of each stage and win over the boss.\nPeople are convinced, not defeated: shoot your arguments!', {
        fontFamily: 'monospace', fontSize: '9px', color: '#d9d4c7', align: 'center', lineSpacing: 3,
      }).setOrigin(0.5));
    const go = this.add.text(width / 2, top + panelH - 12, 'Press any key to start', {
      fontFamily: 'monospace', fontSize: '10px', color: '#ffffff',
    }).setOrigin(0.5);
    parts.push(go);
    this.tweens.add({ targets: go, alpha: 0.35, duration: 600, yoyo: true, repeat: -1 });
    parts.forEach((p) => p.setDepth(50));

    let done = false;
    const dismiss = () => {
      if (done) return;
      done = true;
      playSfx(this, 'click', { rate: 0.8 });
      parts.forEach((p) => p.destroy());
      this.input.keyboard.off('keydown', dismiss);
      this.input.off('pointerdown', dismiss);
      Progress.markTutorialSeen();
      this.scene.resume(stageKey);
      this.flashHint();
    };
    // A short beat first, so a key still held from the menu doesn't skip it.
    this.time.delayedCall(400, () => {
      this.input.keyboard.on('keydown', dismiss);
      this.input.on('pointerdown', dismiss);
    });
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
    this.kn = { count, total };
    this.knText.setText(`${labels().kn} ${count}/${total}`);
  }

  // --- boss --------------------------------------------------------------

  buildBossUi() {
    const { width, height } = this.scale;
    const x = (width - BOSS_BAR_W) / 2;
    this.bossCard = this.add.text(width / 2, 58, '', {
      ...FONT, fontSize: '16px', color: '#f2ede0', stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setAlpha(0);
    this.bossLabel = this.add.text(width / 2, height - 20, '', FONT).setOrigin(0.5, 1);
    this.bossBg = this.add.rectangle(x, height - 16, BOSS_BAR_W, 5, 0x000000, 0.6).setOrigin(0);
    this.bossBar = this.add.rectangle(x, height - 16, 0, 5, 0xe0b130).setOrigin(0);
    this.bossUi = [this.bossLabel, this.bossBg, this.bossBar];
    this.hideBossUi(true);
  }

  // The card arrives after the panel is in position, as confirmation (§8).
  showBossCard(name, current, max, { label = labels().bossHp, fills = true } = {}) {
    playSfx(this, 'bossIntro');
    this.bossLabelText = label;
    this.bossLabel.setText(label);
    this.bossFills = fills;
    this.bossCard.setText(name).setAlpha(0).setScale(1.3);
    this.tweens.add({ targets: this.bossCard, alpha: 1, scale: 1, duration: 300, ease: 'Back.out' });
    this.tweens.add({ targets: this.bossCard, alpha: 0, delay: 2000, duration: 500 });
    this.drawBossHp(current, max);
    this.bossUi.forEach((o) => o.setAlpha(0).setVisible(true));
    this.tweens.add({ targets: this.bossUi, alpha: 1, duration: 300 });
  }

  // The bar fills as the panel comes to understand the thesis: it shows the
  // damage done, not the HP left. Full = they get it = defeated.
  drawBossHp(current, max) {
    const share = current / max;
    this.bossBar.width = BOSS_BAR_W * (this.bossFills === false ? share : 1 - share);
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

  // --- citing sources ----------------------------------------------------

  showCiteHint(what = 'cite a source') {
    const key = keyLabel(Settings.get('bindings').cite[0]);
    const hint = this.add.text(this.scale.width / 2, 16, `${key}: ${what} (spends 1 ${labels().kn})`, {
      ...FONT, color: '#ffd84a', backgroundColor: '#000000aa', padding: { x: 4, y: 2 },
    }).setOrigin(0.5, 0);
    this.tweens.add({ targets: hint, alpha: 0, delay: 4000, duration: 500, onComplete: () => hint.destroy() });
  }

  // Pressed cite with nothing studied: the KN counter flashes red.
  flashNoKN() {
    this.knText.setColor('#e8604c');
    this.time.delayedCall(400, () => this.knText.setColor('#ffffff'));
  }

  // --- end screens -------------------------------------------------------

  showBurnedOut() {
    this.showEndScreen({
      title: BURNED_OUT,
      color: '#e8604c',
      button: labels().retry,
      // Retry keeps the stage; only Motivation and KN reset.
      onConfirm: () => playStage(this, GameState.stage, { fresh: false }),
    });
  }

  // APPROVED, then the results counting up one line at a time (Cuphead-style).
  showApproved(s, r) {
    playSfx(this, 'approved'); // the stage-cleared jingle
    Music.duck(0.15, 2300);     // the music steps back for it (it's much louder)
    const l = labels();
    const next = nextStage(GameState.stage); // unlocked by this clear
    const difficultyKey = Settings.get('difficulty');
    const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
    const rows = [
      ['Time', mmss(r.seconds), r.parts.time],
      [l.motivation, `${s.motivation}/${s.motivationMax}`, r.parts.motivation],
      [l.kn, `${s.kn}/${s.knTotal}`, r.parts.kn],
      ['Accuracy', `${Math.round(r.accuracy * 100)}%`, r.parts.accuracy],
    ];
    // A stage survived but finished empty is a different kind of loss (§2).
    const comment = s.kn === 0 ? 'Approved, but you learned nothing on the way.' : '';
    const ROW_MS = 280;

    this.showEndScreen({
      title: l.approved,
      color: '#d01c1c',
      stamp: true,
      titleY: 34,
      buttonY: 222,
      // The last stage (the interview) won the job: the button goes to the celebration.
      button: next ? l.next : l.celebrate,
      help: next ? 'Enter, Space or click: next  ·  R: again  ·  Esc: title'
        : 'Enter, Space or click: celebrate  ·  R: again  ·  Esc: title',
      confirmDelay: ROW_MS * (rows.length + 2),
      onConfirm: () => (next ? playStage(this, next.id) : celebrate(this)),
      onAgain: () => playStage(this, GameState.stage),
      build: (parts, cx) => {
        const left = cx - 110;
        const right = cx + 110;
        rows.forEach(([name, value, points], i) => {
          const y = 70 + i * 14;
          const a = this.add.text(left, y, `${name}  ${value}`, { ...FONT, color: '#dddddd' }).setOrigin(0, 0.5);
          const b = this.add.text(right, y, '', { ...FONT, color: '#ffd84a' }).setOrigin(1, 0.5);
          [a, b].forEach((t) => t.setAlpha(0));
          parts.push(a, b);
          const counter = { n: 0 };
          this.tweens.add({ targets: [a, b], alpha: 1, delay: i * ROW_MS, duration: 120 });
          this.tweens.add({
            targets: counter, n: points, delay: i * ROW_MS, duration: ROW_MS - 40,
            onUpdate: () => b.setText(`${Math.round(counter.n)} / 25`),
          });
        });
        parts.push(this.add.rectangle(cx, 128, 220, 1, 0x666666));

        const totals = [
          this.add.text(cx, 140, `${r.score}/100  ×${XP_MULT[difficultyKey]} ${l[difficultyKey]}  =  +${r.xp} XP`, {
            ...FONT, color: '#ffffff',
          }),
          this.add.text(cx, 160, r.grade.name, {
            ...FONT, fontSize: '14px', color: '#e0b130', stroke: '#000000', strokeThickness: 3,
          }),
          this.add.text(cx, 178, comment, { ...FONT, color: '#e8604c' }),
          this.add.text(cx, 194, `Total XP ${r.totalXp}`, { ...FONT, color: '#9a958a' }),
        ];
        totals.forEach((t, i) => {
          t.setOrigin(0.5).setAlpha(0);
          parts.push(t);
          this.tweens.add({ targets: t, alpha: 1, delay: rows.length * ROW_MS + i * 120, duration: 200 });
        });
      },
    });
  }

  showEndScreen({
    title, color, button, line, stamp = false, onConfirm, onAgain, help,
    titleY, buttonY, build, confirmDelay = CONFIRM_DELAY,
  }) {
    const { width, height } = this.scale;
    const cx = width / 2;
    const cy = height / 2;
    const tY = titleY ?? cy - 24;
    const bY = buttonY ?? cy + 24;
    // The dim layer is NOT interactive: an interactive full-screen overlay once
    // swallowed the clicks meant for the retry button (§9).
    const parts = [this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0)];

    const titleText = this.add.text(cx, tY, title, {
      ...FONT, fontSize: '24px', color, stroke: stamp ? color : undefined, strokeThickness: stamp ? 1 : 0,
    }).setOrigin(0.5);
    parts.push(titleText);
    if (stamp) {
      const box = this.add.rectangle(cx, tY, titleText.width + 16, titleText.height + 6)
        .setStrokeStyle(2, Phaser.Display.Color.HexStringToColor(color).color).setAngle(-8);
      titleText.setAngle(-8);
      parts.push(box);
      [titleText, box].forEach((o) => o.setScale(2.5).setAlpha(0));
      this.tweens.add({ targets: [titleText, box], scale: 1, alpha: 1, duration: 220, ease: 'Quad.in' });
    }
    if (line) parts.push(this.add.text(cx, cy + 4, line, { ...FONT, color: '#dddddd' }).setOrigin(0.5));
    build?.(parts, cx);

    const btn = this.add.text(cx, bY, button, {
      ...FONT, fontSize: '10px', backgroundColor: '#e8604c', padding: { x: 8, y: 4 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setBackgroundColor('#ff7a63'));
    btn.on('pointerout', () => btn.setBackgroundColor('#e8604c'));
    parts.push(btn);
    const helpText = help ?? 'click, R, Enter or Space  ·  Esc: title';
    parts.push(this.add.text(cx, bY + 18, helpText, { ...FONT, color: '#bbbbbb' }).setOrigin(0.5));

    this.endScreen = { parts, onConfirm, onAgain: onAgain ?? onConfirm, readyAt: this.time.now + confirmDelay };
  }

  /** Main action (button, click, Enter, Space) or 'again' (R). */
  confirm(which = 'main') {
    const end = this.endScreen;
    if (!end || this.time.now < end.readyAt) return;
    playSfx(this, 'click', { rate: 0.8 }); // the end screen's button, like a menu choice
    end.parts.forEach((p) => p.destroy());
    this.endScreen = null;
    (which === 'again' ? end.onAgain : end.onConfirm)();
  }
}
