import Phaser from 'phaser';

// Action -> key names (brief §3). The only place that knows about physical keys,
// so a remapping screen later only has to edit this map.
export const BINDINGS = Object.freeze({
  left: ['A', 'LEFT'],
  right: ['D', 'RIGHT'],
  up: ['W', 'UP'],
  down: ['S', 'DOWN'],
  jump: ['SPACE'],
  fire: ['J'],
  dash: ['SHIFT'],
});

export function createControls(scene, bindings = BINDINGS) {
  const kb = scene.input.keyboard;
  const keys = Object.fromEntries(
    Object.entries(bindings).map(([action, names]) => [action, names.map((n) => kb.addKey(n))]),
  );
  return {
    isDown: (action) => keys[action].some((k) => k.isDown),
    // JustDown consumes the press: call it at most once per action per frame.
    justDown: (action) => keys[action].some((k) => Phaser.Input.Keyboard.JustDown(k)),
  };
}
