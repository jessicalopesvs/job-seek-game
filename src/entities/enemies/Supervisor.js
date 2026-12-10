import Phaser from 'phaser';
import { TUNING as T } from '../../config/tuning.js';
import { GameState } from '../../state/GameState.js';
import { applyContact, CONTACT } from '../../systems/ContactHurtbox.js';
import { fitBody, isAwake, makePersuadable, nearPlayer, patrolBounds, patrolStep, speak } from './Enemy.js';

const SPEED = 45;
const PACE_SPEED = 28; // px/s, walking his range while you are out of reach
const SIGHT = 180;     // px
const STOP_GAP = 6;    // px he keeps between his gate and her: he blocks the way, he never shoves
const ASK_EVERY = 2.8; // s between questions
const QUESTIONS = [
  "So... how's the thesis\ngoing?", 'Did you read my\ncomments?', 'Chapter 3 by\nFriday?', 'Is the lit review\ndone yet?',
  'Can we meet\ntomorrow?',
];

// The supervisor (§7): comes up asking how the thesis is going, and doesn't
// let her by until she's convinced him: a wall that walks (an invisible gate
// as tall as the screen, so she can't jump or dash past him). He stops just
// short of her and stands there asking: he never shoves her (a push sent her
// into the gaps between steps). Walking into him costs Motivation.
// A person: won over, never killed; then he walks off.
export class Supervisor extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'supervisor');
    scene.add.existing(this);
  }

  init({ range }, { player }) {
    fitBody(this, 'supervisor');
    makePersuadable(this, T.HP.supervisor, "Fine, submit it!"); // human: won over, never killed
    Object.assign(this, patrolBounds(range, this.body));
    this.player = player;
    this.dir = -1;
    this.askIn = 0;
    this.greeted = false;
    // The gate: tall and thin, on him, solid to her only (shots pass).
    this.gate = this.scene.add.zone(this.x, this.y - 200, Math.round(this.body.width) + 4, 480); // as wide as he is
    this.scene.physics.add.existing(this.gate);
    this.gate.body.setAllowGravity(false).setImmovable(true);
    // Touching him (his gate: it's a hair wider than he is) hurts, on the usual contact cooldown.
    this.gateCollider = this.scene.physics.add.collider(player, this.gate, () => {
      applyContact({ player, enemy: this, effects: CONTACT.supervisor, state: GameState, now: this.scene.time.now / 1000 });
    });
    this.onWon = () => this.openGate();
    this.once('destroy', () => this.openGate());
    return this;
  }

  openGate() {
    this.gateCollider?.destroy();
    this.gate?.destroy();
    this.gateCollider = null;
    this.gate = null;
  }

  /** True if a step toward `dir` would bring his gate up against her. */
  wouldReach(dir) {
    if (!this.gate) return false;
    const p = this.player.body;
    const half = this.gate.width / 2;
    const gap = dir > 0 ? p.left - (this.x + half) : (this.x - half) - p.right;
    return gap >= -half && gap < STOP_GAP; // she's on that side, close
  }

  update(_time, delta) {
    if (this.dead) return;
    this.gate?.setPosition(this.x, this.body.bottom - 240);
    if (!isAwake(this)) { this.setVelocityX(0); return; }

    const p = this.player;
    const near = nearPlayer(this, p, SIGHT, 64);
    // He arrives asking, and keeps asking while she's near.
    this.askIn -= delta / 1000;
    if (near && this.askIn <= 0) {
      speak(this, this.greeted ? Phaser.Utils.Array.GetRandom(QUESTIONS.slice(1)) : QUESTIONS[0], { ms: 2000 });
      this.greeted = true;
      this.askIn = ASK_EVERY;
    }
    const reachable = p.x > this.minX && p.x < this.maxX;
    if (near && reachable) {
      this.dir = p.x < this.x ? -1 : 1;
      this.setVelocityX(this.dir * SPEED);
      this.setFlipX(this.dir < 0);
    } else {
      patrolStep(this, PACE_SPEED);
    }
    // Close enough: he stands his ground, facing her, and asks.
    if (this.body.velocity.x && this.wouldReach(Math.sign(this.body.velocity.x))) this.setVelocityX(0);
  }
}
