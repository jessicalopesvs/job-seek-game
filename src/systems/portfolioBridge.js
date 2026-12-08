// Gameplay milestones -> the portfolio page that embeds the game (postMessage).
//
// The game itself has no analytics and sets no cookies. When it runs inside
// the portfolio, it tells the parent page what happened (a stage started,
// she burned out, a stage was cleared...). The portfolio forwards these to
// Google Tag Manager only if the visitor accepted analytics there.
// Played on its own, or embedded by any other site, nothing is sent.
//
// Message: { source: 'job-seek-game', type: 'event', name: 'game_*', params }
import { GameState } from '../state/GameState.js';
import { EVENTS } from '../state/events.js';
import { Settings } from '../state/Settings.js';

/** Pages allowed to receive the events (portfolio in production + local dev). */
export const PORTFOLIO_ORIGINS = Object.freeze([
  'https://jessicalopes.eu',
  'https://www.jessicalopes.eu',
  'https://jessicalopesvs.github.io',
  'http://localhost:5173',
  'http://localhost:4173',
]);

const SOURCE = 'job-seek-game';

/** The embedding page's origin, if it is the portfolio; otherwise null. */
export function portfolioOrigin(win = window) {
  if (win.parent === win) return null; // not in an iframe
  let origin = win.location.ancestorOrigins?.[0] ?? null;
  if (!origin && win.document.referrer) {
    try { origin = new URL(win.document.referrer).origin; } catch { origin = null; }
  }
  return PORTFOLIO_ORIGINS.includes(origin) ? origin : null;
}

let target;

/** Send one event to the portfolio (no-op when not embedded by it). */
export function reportEvent(name, params = {}) {
  if (target === undefined) target = portfolioOrigin();
  if (!target) return;
  try {
    window.parent.postMessage({ source: SOURCE, type: 'event', name, params }, target);
  } catch { /* the parent went away */ }
}

/** Subscribe to the gameplay bus once, at start-up. */
export function initPortfolioBridge() {
  const difficulty = () => Settings.get('difficulty');
  const bus = GameState.bus;

  bus.on(EVENTS.STAGE_START, ({ stage }) => reportEvent('game_stage_start', { stage, difficulty: difficulty() }));
  bus.on(EVENTS.BURNED_OUT, () => reportEvent('game_burnout', { stage: GameState.stage, difficulty: difficulty() }));
  bus.on(EVENTS.BOSS_DEFEATED, () => reportEvent('game_boss_defeated', { stage: GameState.stage, difficulty: difficulty() }));
  bus.on(EVENTS.STAGE_CLEAR, ({ stage }, results) => reportEvent('game_stage_clear', {
    stage,
    difficulty: difficulty(),
    grade: results?.grade?.key,
    seconds: Math.round(results?.seconds ?? 0),
  }));
}
