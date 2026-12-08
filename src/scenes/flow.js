// Moving between title, stages and overlays, in one place.
import { Ambience, Music } from '../audio/music.js';
import { GameState } from '../state/GameState.js';
import { reportEvent } from '../systems/portfolioBridge.js';

const OVERLAYS = ['Pause', 'Settings', 'Controls', 'Credits', 'Degree'];

/** Title -> a fresh run of stage `id`, with its HUD. */
export function startStage(scene, id = 1) {
  Music.stop(); // the menu theme is for menus; each stage starts its own (StageScene)
  GameState.reset();
  GameState.stage = id;
  scene.scene.stop('UI');
  scene.scene.launch('UI');
  scene.scene.start(GameState.sceneKey); // also stops the calling scene
}

/**
 * From the HUD's end screens: play stage `id`. `fresh` resets the run (new
 * stage or Apply Again); otherwise only Motivation and KN reset (retry).
 */
export function playStage(ui, id, { fresh = true } = {}) {
  const from = GameState.sceneKey;
  if (fresh) GameState.reset();
  else GameState.resetForRetry();
  GameState.stage = id;
  const to = GameState.sceneKey;
  if (from === to) {
    ui.scene.get(to).scene.restart();
  } else {
    ui.scene.stop(from);
    ui.scene.launch(to);
  }
}

/** The last stage's APPROVED -> the ending: she got the job (EndingScene). */
export function celebrate(ui) {
  reportEvent('game_complete', { stage: GameState.stage });
  ui.scene.stop(GameState.sceneKey);
  ui.scene.start('Ending'); // also stops the HUD
}

/** Anywhere -> title. Stops the stage, HUD and any overlay cleanly. */
export function quitToTitle(scene) {
  reportEvent('game_quit', { stage: GameState.stage });
  Ambience.stop();
  const stageKey = GameState.sceneKey;
  GameState.reset();
  for (const key of [...OVERLAYS, 'UI', stageKey]) {
    if (key !== scene.scene.key) scene.scene.stop(key);
  }
  scene.scene.start('Title');
}

/** Opens an overlay on top of `scene`, pausing it until the overlay closes. */
export function openOverlay(scene, key, data = {}) {
  reportEvent('game_menu', { screen: key });
  scene.scene.pause();
  scene.scene.launch(key, { ...data, returnTo: scene.scene.key });
}

/** Closes an overlay and resumes whoever opened it. */
export function closeOverlay(scene) {
  const { returnTo } = scene.overlayData ?? {};
  if (returnTo) scene.scene.resume(returnTo);
  scene.scene.stop();
}
