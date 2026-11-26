// The Thesis Panel's attacks (§8), one async function each, keyed by the names
// in PanelBrain's patterns. Every examiner fires its own thing (Cuphead-style),
// and every projectile is a question or an exclamation, not a bullet.
// Adding an attack is one entry here and one in a pattern.
import { TUNING } from '../../config/tuning.js';

const B = TUNING.BOSS;
const LEFT = Object.freeze({ x: -1, y: 0 });
const DOWN = Object.freeze({ x: 0, y: 1 });

// Supervisor: a burst of "!" along one lane, from his lectern toward you.
async function volley(panel, lane) {
  const m = panel.member('supervisor');
  await panel.telegraph(m);
  for (let i = 0; i < B.VOLLEY_COUNT; i++) {
    panel.pools.exclaim.shoot(m.x - 14, panel.laneY(lane), LEFT);
    if (i < B.VOLLEY_COUNT - 1) await panel.seq.wait(B.VOLLEY_GAP * 1000);
  }
}

// Turns a big "?" toward Jessica a little every frame, at a limited rate, so
// it can be outrun and out-turned but not ignored.
function follow(panel, q, speed) {
  const scene = panel.scene;
  const steer = () => {
    if (!q.active || !q.body) {
      scene.events.off('update', steer);
      return;
    }
    const v = q.body.velocity;
    const want = Math.atan2(panel.player.y - q.y, panel.player.x - q.x);
    const have = Math.atan2(v.y, v.x);
    const diff = Math.atan2(Math.sin(want - have), Math.cos(want - have));
    const maxTurn = B.BIG_Q_TURN * (scene.game.loop.delta / 1000);
    const angle = have + Math.max(-maxTurn, Math.min(maxTurn, diff));
    q.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
  };
  scene.events.on('update', steer);
}

export const ATTACKS = Object.freeze({
  exclaimHigh: (panel) => volley(panel, 'high'), // crouch
  exclaimLow: (panel) => volley(panel, 'low'),   // jump

  // Supervisor: marks where you stand, then a big "!" lands there.
  async exclaimSlam(panel) {
    const x = panel.player.x;
    await panel.floorMark(x, B.SLAM_TELEGRAPH * panel.d.telegraph);
    panel.pools.slam.shoot(x, panel.floorY - 200, DOWN);
  },

  // Internal examiner (the bundle of paper): small "?"s fanned down-left.
  async questionFan(panel) {
    const m = panel.member('internal');
    await panel.telegraph(m);
    for (const deg of B.FAN_ANGLES) {
      const r = (deg * Math.PI) / 180;
      panel.pools.fan.shoot(m.x, m.y - 12, { x: Math.cos(r), y: Math.sin(r) });
    }
  },

  // External examiner (the single eye): one big "?" that follows you.
  // It takes BIG_Q_HP lines of speech to answer.
  async bigQuestion(panel) {
    const m = panel.member('external');
    await panel.telegraph(m);
    const from = { x: m.x - 12, y: m.y - 16 };
    const dx = panel.player.x - from.x;
    const dy = panel.player.y - from.y;
    const len = Math.hypot(dx, dy) || 1;
    const q = panel.pools.bigQuestion.shoot(from.x, from.y, { x: dx / len, y: dy / len });
    if (!q) return;
    q.hp = B.BIG_Q_HP;
    follow(panel, q, B.BIG_Q_SPEED * panel.d.speed);
  },

  // Signature, once (not on Simple): four "!" volleys alternating high and low,
  // so there is no memorised safe spot — crouch, jump, crouch, jump.
  async generalFailure(panel) {
    for (const lane of ['high', 'low', 'high', 'low']) {
      await volley(panel, lane);
      await panel.seq.wait(B.SIGNATURE_GAP * 1000);
    }
  },
});
