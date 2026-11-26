// Names of the events on the shared bus. Gameplay emits, the HUD listens (§9).
export const EVENTS = Object.freeze({
  STAGE_START: 'stage-start',   // (snapshot)
  MOTIVATION: 'motivation',     // (current, max)
  CAFFEINE: 'caffeine',         // (0..1)
  KN: 'kn',                     // (count, total)
  BURNED_OUT: 'burned-out',
  BOSS_INTRO: 'boss-intro',     // (name, current, max, { label, fills }): name card + bar
  BOSS_HP: 'boss-hp',           // (current, max)
  BOSS_DEFEATED: 'boss-defeated',
  STAGE_CLEAR: 'stage-clear',   // (snapshot, results)
  CITE_READY: 'cite-ready',     // the defence started: show how to cite
  CITE_FAILED: 'cite-failed',   // pressed cite with no KN
});
