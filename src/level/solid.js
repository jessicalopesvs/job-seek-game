// Is there solid ground (a colliding tile of the ground layer) here? Shots use
// it so they can't pass through walls: one that started inside a step's tiles
// used to fly on through the whole wall (Arcade only separates at a tile's
// face, by up to tileBias px).

/** True if the ground layer has a colliding tile at world point (x, y). */
export function solidAt(layer, x, y) {
  return Boolean(layer?.getTileAtWorldXY(x, y)?.collides);
}

/** True if any point on the segment (x0, y0)-(x1, y1), sampled every `step` px, is solid. */
export function solidBetween(layer, x0, y0, x1, y1, step = 8) {
  if (!layer) return false;
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
  for (let i = 0; i <= n; i++) {
    if (solidAt(layer, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)) return true;
  }
  return false;
}

/**
 * True if a shot with a `w` x `h` hitbox, moving from (x0, y0) to (x1, y1),
 * ran into solid ground on the way. Its whole front edge counts, not just the
 * centre: a shot grazing the top of a step (centre just above it, the rest of
 * it inside) used to slide over it. `inset` px are let off each side of the
 * edge, so a shot skimming a floor by a hair isn't stopped.
 */
export function shotHitsWall(layer, x0, y0, x1, y1, w, h, inset = 1) {
  if (!layer) return false;
  const len = Math.hypot(x1 - x0, y1 - y0);
  const d = len ? { x: (x1 - x0) / len, y: (y1 - y0) / len } : { x: 1, y: 0 };
  const ahead = Math.abs(d.x) * (w / 2) + Math.abs(d.y) * (h / 2);
  const across = Math.max(0, Math.abs(d.y) * (w / 2) + Math.abs(d.x) * (h / 2) - inset);
  const p = { x: -d.y, y: d.x }; // across the line of flight
  for (const s of [-1, 0, 1]) {
    const ox = d.x * ahead + p.x * across * s;
    const oy = d.y * ahead + p.y * across * s;
    if (solidBetween(layer, x0 + ox, y0 + oy, x1 + ox, y1 + oy)) return true;
  }
  return false;
}
