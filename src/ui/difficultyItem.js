// A menu item that cycles the difficulty: ◀ Bachelor ▶ (themed) or ◀ Regular ▶.
import { stepDifficulty } from '../config/difficulty.js';
import { Settings } from '../state/Settings.js';
import { labels } from './labels.js';

const step = (dir) => () => Settings.set('difficulty', stepDifficulty(Settings.get('difficulty'), dir));

export function difficultyItem(width = 16) {
  return {
    label: () => `${labels().difficulty.padEnd(width)}◀ ${labels()[Settings.get('difficulty')]} ▶`,
    onLeft: step(-1),
    onRight: step(1),
    onSelect: () => {
      const next = stepDifficulty(Settings.get('difficulty'), 1);
      // Enter cycles round: past the hardest, back to the easiest.
      Settings.set('difficulty', next === Settings.get('difficulty') ? 'simple' : next);
    },
  };
}
