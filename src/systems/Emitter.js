// Minimal event emitter with no Phaser dependency, so systems that use it can
// be unit-tested in Node.
export class Emitter {
  constructor() {
    this.handlers = new Map();
  }

  on(event, fn, ctx) {
    if (!this.handlers.has(event)) this.handlers.set(event, []);
    this.handlers.get(event).push({ fn, ctx, once: false });
    return this;
  }

  once(event, fn, ctx) {
    this.on(event, fn, ctx);
    this.handlers.get(event).at(-1).once = true;
    return this;
  }

  off(event, fn, ctx) {
    const list = this.handlers.get(event);
    if (!list) return this;
    this.handlers.set(event, fn ? list.filter((h) => h.fn !== fn || (ctx && h.ctx !== ctx)) : []);
    return this;
  }

  emit(event, ...args) {
    const list = this.handlers.get(event);
    if (!list?.length) return false;
    for (const h of [...list]) {
      if (h.once) this.off(event, h.fn, h.ctx);
      h.fn.apply(h.ctx, args);
    }
    return true;
  }

  removeAll() {
    this.handlers.clear();
  }
}
