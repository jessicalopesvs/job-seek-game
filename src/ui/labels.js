// On-screen names (§9). Themed or neutral is a player setting (M8), so no
// scene hard-codes the satire.
import { Settings } from '../state/Settings.js';

const THEMED = Object.freeze({
  motivation: 'MOTIVATION',
  caffeine: 'CAFFEINE',
  impression: 'Impression',
  offer: "We'd like to offer you the job!",
  kn: 'KN',
  retry: 'Resubmit Application',
  approved: 'APPROVED',
  bossHp: "Panel's Comprehension",
  applications: 'Applications Sent',
  swarmHint: 'Keep applying: shoot APPLY at the inbox',
  invite: 'New email: Invitation to interview!',
  playAgain: 'Apply Again',
  celebrate: 'Celebrate!',
  hired: 'SHE GOT THE JOB!',
  next: 'Next Application',
  continue: 'Continue',
  chooseStage: 'Choose stage',
  chooseDegree: 'Choose your degree',
  start: 'Start Application',
  paused: 'ON HOLD',
  resume: 'Resume',
  quit: 'Withdraw Application',
  difficulty: 'Degree',
  // Jessica's own path, easiest to hardest.
  simple: 'Undergraduate',
  regular: 'Bachelor',
  expert: "Master's",
});

const NEUTRAL = Object.freeze({
  motivation: 'HEALTH',
  caffeine: 'DASH',
  impression: 'BOSS',
  offer: 'Boss defeated',
  kn: 'ITEMS',
  retry: 'Retry',
  approved: 'STAGE CLEAR',
  bossHp: 'BOSS',
  applications: 'BOSS',
  swarmHint: 'Shoot the window, dodge the mail',
  invite: 'Boss defeated',
  playAgain: 'Play Again',
  celebrate: 'Ending',
  hired: 'THE END',
  next: 'Next Stage',
  continue: 'Continue',
  chooseStage: 'Choose stage',
  chooseDegree: 'Choose your difficulty',
  start: 'Start',
  paused: 'PAUSED',
  resume: 'Resume',
  quit: 'Quit to Title',
  difficulty: 'Difficulty',
  simple: 'Simple',
  regular: 'Regular',
  expert: 'Expert',
});

/** Fixed: not behind the setting. */
export const BURNED_OUT = 'BURNED OUT';

export function labelsFor(themed) {
  return themed ? THEMED : NEUTRAL;
}

/** The labels for the current setting. Call it each time; it can change in a menu. */
export function labels() {
  return labelsFor(Settings.get('themedLabels'));
}
