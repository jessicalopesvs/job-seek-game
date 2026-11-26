// The Thesis Panel's attacks (§8), one async function each, keyed by the names
// used in PanelBrain's patterns. Adding an attack is one entry here and one in
// a pattern. Everything that travels a lane comes from the right, where the panel is.
import { TUNING } from '../../config/tuning.js';

const B = TUNING.BOSS;
const LEFT = Object.freeze({ x: -1, y: 0 });
const DOWN = Object.freeze({ x: 0, y: 1 });

async function sweep(panel, lane) {
  await panel.laneWarning(lane);
  panel.pools.sweep.shoot(panel.right - 4, panel.laneY(lane), LEFT);
}

export const ATTACKS = Object.freeze({
  // The Supervisor's Question: chest-height fire. Crouch under it (§3).
  async question(panel) {
    await panel.telegraph(panel.member('supervisor'));
    panel.pools.question.shoot(panel.right - 4, panel.laneY('high'), LEFT);
  },

  highSweep: (panel) => sweep(panel, 'high'), // crouch
  lowSweep: (panel) => sweep(panel, 'low'),   // jump

  // Loose paper fanned out from the internal examiner, raining down-left.
  async fan(panel) {
    const m = panel.member('internal');
    await panel.telegraph(m);
    for (const deg of B.FAN_ANGLES) {
      const r = (deg * Math.PI) / 180;
      panel.pools.paper.shoot(m.x, m.y, { x: Math.cos(r), y: Math.sin(r) });
    }
  },

  // The external marks where you stand; a red correction lands there.
  async revision(panel) {
    const x = panel.player.x;
    await panel.floorMark(x, B.REVISION_TELEGRAPH);
    panel.pools.strike.shoot(x, panel.floorY - 200, DOWN);
  },

  // Signature, once at 25% HP: four sweeps alternating high and low, so there is
  // no memorised safe spot — crouch, jump, crouch, jump.
  async generalFailure(panel) {
    for (const lane of ['high', 'low', 'high', 'low']) {
      await sweep(panel, lane);
      await panel.seq.wait(B.SIGNATURE_GAP * 1000);
    }
  },
});
