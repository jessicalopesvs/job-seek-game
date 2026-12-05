// Controls drawn as key caps ([A] [D] move), readable at a glance (the old
// hint was one 8 px line that blended into the ground). Built from the
// player's current bindings, so a remapped key shows as what it is now.
import { keyLabel } from '../input/keymap.js';
import { Settings } from '../state/Settings.js';

const CAP_FONT = { fontFamily: 'monospace', fontSize: '9px', color: '#1a1a1a' };
const WORD_FONT = { fontFamily: 'monospace', fontSize: '9px', color: '#ffffff' };

/** The main key of an action, as the player has it bound. */
export const keyOf = (action) => keyLabel(Settings.get('bindings')[action][0]);

/** The controls, by row: [label, [key caps...]] (pause is fixed). */
export function controlRows() {
  return [
    ['Move', [keyOf('left'), keyOf('right')]],
    ['Jump', [keyOf('jump')]],
    ['Fire', [keyOf('fire')]],
    ['Aim up', [keyOf('up')]],
    ['Crouch', [keyOf('down')]],
    ['Dash', [keyOf('dash')]],
    ['Special (1 KN)', [keyOf('cite')]],
    ['Pause', ['Esc', 'P']],
  ];
}

/** One key cap at (x, y) (left, middle). Returns [objects, width]. */
function cap(scene, x, y, text) {
  // The box first, then the letter: at the same depth, later draws on top.
  const box = scene.add.rectangle(x, y, 14, 13, 0xf4f1e8).setOrigin(0, 0.5).setStrokeStyle(1, 0x5a5550);
  const shade = scene.add.rectangle(x, y + 6, 14, 2, 0xb8b2a6).setOrigin(0, 0.5);
  const t = scene.add.text(0, 0, text, CAP_FONT).setOrigin(0.5);
  const w = Math.max(14, Math.ceil(t.width) + 8);
  box.setSize(w, 13);
  shade.setSize(w, 2);
  t.setPosition(x + w / 2, y);
  return [[box, shade, t], w];
}

/**
 * A row of key caps followed by a word ([A][D] move), from x. Returns
 * { objects, width } (objects to put in a container).
 */
export function capsAndWord(scene, x, y, keys, word) {
  const objects = [];
  let cx = x;
  for (const k of keys) {
    const [objs, w] = cap(scene, cx, y, k);
    objects.push(...objs);
    cx += w + 2;
  }
  const t = scene.add.text(cx + 2, y, word, WORD_FONT).setOrigin(0, 0.5);
  objects.push(t);
  return { objects, width: cx + 2 + t.width - x };
}

/** The bottom strip: every control on one line of key caps, centred, on a dark band. */
export function controlsStrip(scene, y) {
  const { width } = scene.scale;
  const entries = [
    [[keyOf('left'), keyOf('right')], 'move'], [[keyOf('jump')], 'jump'], [[keyOf('fire')], 'fire'],
    [[keyOf('up')], 'aim'], [[keyOf('down')], 'crouch'], [[keyOf('dash')], 'dash'],
  ];
  const parts = [];
  let x = 0;
  for (const [keys, word] of entries) {
    const r = capsAndWord(scene, x, 0, keys, word);
    parts.push(...r.objects);
    x += r.width + 10;
  }
  const total = x - 10;
  const band = scene.add.rectangle(0, 0, total + 16, 19, 0x0d1424, 0.85).setOrigin(0, 0.5);
  const c = scene.add.container((width - total) / 2, y, [band, ...parts]);
  band.setX(-8);
  return c;
}
