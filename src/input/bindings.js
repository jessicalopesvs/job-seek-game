import Phaser from 'phaser';
import { Settings } from '../state/Settings.js';

/**
 * Keyboard controls for gameplay, from the saved bindings (src/input/keymap.js).
 * Follows remaps made in the pause menu without restarting the stage.
 */
export function createControls(scene) {
  const kb = scene.input.keyboard;
  let keys = {};
  const build = () => {
    keys = Object.fromEntries(
      Object.entries(Settings.get('bindings')).map(([action, names]) => [action, names.map((n) => kb.addKey(n))]),
    );
  };
  build();

  const onChange = (key) => { if (key === 'bindings') build(); };
  Settings.on('changed', onChange);
  scene.events.once('shutdown', () => Settings.off('changed', onChange));

  return {
    isDown: (action) => keys[action].some((k) => k.isDown),
    // JustDown consumes the press: call it at most once per action per frame.
    justDown: (action) => keys[action].some((k) => Phaser.Input.Keyboard.JustDown(k)),
  };
}
