// Every stage, in order. Plain data, no Phaser: GameState, the level tools and
// the tests read it. The Phaser side of each stage is in src/stages/stageN.js.
export const STAGES = Object.freeze([
  Object.freeze({ id: 1, key: 'Stage1', name: 'College', level: 'stage1' }),
  Object.freeze({ id: 2, key: 'Stage2', name: 'Sending Applications', level: 'stage2' }),
  Object.freeze({ id: 3, key: 'Stage3', name: 'The Interview', level: 'stage3' }),
]);

export const stageById = (id) => STAGES.find((s) => s.id === id) ?? null;
export const nextStage = (id) => stageById(id + 1);
export const levelFile = (stage) => `levels/${stage.level}.txt`;
