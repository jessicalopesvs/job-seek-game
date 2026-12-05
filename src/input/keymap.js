// Action -> key names (brief §3). No Phaser here, so remapping rules are
// unit-tested. Key names are Phaser KeyCodes names ('A', 'LEFT', 'SPACE'…).
// The first key of each action is the one the Controls screen remaps; the
// second (arrows) stays as an alternative.

export const DEFAULT_BINDINGS = Object.freeze({
  left: Object.freeze(['A', 'LEFT']),
  right: Object.freeze(['D', 'RIGHT']),
  up: Object.freeze(['W', 'UP']),
  down: Object.freeze(['S', 'DOWN']),
  jump: Object.freeze(['SPACE']),
  fire: Object.freeze(['J']),
  dash: Object.freeze(['L']),   // was Shift: beside J and K is easier to hit mid-fight
  cite: Object.freeze(['K']),   // spend 1 KN on an argument (thesis defence only)
});

export const ACTION_NAMES = Object.freeze({
  left: 'Walk left',
  right: 'Walk right',
  up: 'Aim up',
  down: 'Crouch / aim down',
  jump: 'Jump',
  fire: 'Fire',
  dash: 'Dash',
  cite: 'Cite a source (1 KN)',
});

/** Keys the game itself uses: pause (Esc, P), menu confirm (Enter), mute (M, M9). */
export const RESERVED_KEYS = Object.freeze(['ESC', 'P', 'ENTER', 'M']);

/**
 * Binds `key` as the main key for `action`. Refuses reserved keys and keys
 * another action already uses. Returns { ok, bindings } or { ok: false, reason, by }.
 */
export function remap(bindings, action, key) {
  if (RESERVED_KEYS.includes(key)) return { ok: false, reason: 'reserved' };
  const owner = Object.keys(bindings).find((a) => a !== action && bindings[a].includes(key));
  if (owner) return { ok: false, reason: 'taken', by: owner };
  const rest = bindings[action].slice(1).filter((k) => k !== key);
  return { ok: true, bindings: { ...bindings, [action]: [key, ...rest] } };
}

// Old defaults that saved settings may still hold; they move to the new default.
const LEGACY_DEFAULTS = Object.freeze({ dash: 'SHIFT' });

/** Bindings read from storage, repaired against the defaults. */
export function sanitizeBindings(saved) {
  const out = {};
  for (const [action, defaults] of Object.entries(DEFAULT_BINDINGS)) {
    const keys = saved?.[action];
    const legacy = Array.isArray(keys) && keys.length === 1 && keys[0] === LEGACY_DEFAULTS[action];
    const valid = !legacy && Array.isArray(keys) && keys.length > 0 && keys.every((k) => typeof k === 'string');
    out[action] = valid ? [...keys] : [...defaults];
  }
  return out;
}

const PRETTY = { LEFT: '←', RIGHT: '→', UP: '↑', DOWN: '↓', SPACE: 'Space', SHIFT: 'Shift', ESC: 'Esc' };

export function keyLabel(name) {
  return PRETTY[name] ?? name;
}
