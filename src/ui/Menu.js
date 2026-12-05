// A keyboard-first list menu that also works with the mouse (§9: menus and end
// screens accept every reasonable input).
//   item: { label: string | () => string, onSelect?, onLeft?, onRight? }
// ↑/↓ or W/S move, Enter/Space select, ←/→ or A/D adjust, Esc goes back.
import { playSfx } from '../audio/sfx.js';


export const MENU_FONT = Object.freeze({ fontFamily: 'monospace', fontSize: '10px', color: '#d9d4c7' });
const SELECTED = '#ffd84a';

const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  select: ['Enter', 'Space'],
  back: ['Escape'],
};
const is = (code, name) => KEYS[name].includes(code);

export class Menu {
  constructor(scene, { x, y, items, spacing = 16, onBack = null, style = {} }) {
    this.scene = scene;
    this.items = items;
    this.onBack = onBack;
    this.index = 0;
    this.enabled = true;

    this.texts = items.map((_item, i) => scene.add.text(x, y + i * spacing, '', { ...MENU_FONT, ...style })
      .setOrigin(0, 0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => { if (this.enabled) this.select(i); })
      .on('pointerdown', () => {
        if (!this.enabled) return;
        this.select(i);
        this.activate();
      }));

    this.onKey = (e) => this.handleKey(e.code);
    scene.input.keyboard.on('keydown', this.onKey);
    scene.events.once('shutdown', () => scene.input.keyboard?.off('keydown', this.onKey));
    this.refresh();
  }

  handleKey(code) {
    if (!this.enabled) return;
    if (is(code, 'up')) this.select((this.index + this.items.length - 1) % this.items.length);
    else if (is(code, 'down')) this.select((this.index + 1) % this.items.length);
    else if (is(code, 'left')) this.adjust(-1);
    else if (is(code, 'right')) this.adjust(1);
    else if (is(code, 'select')) this.activate();
    else if (is(code, 'back') && this.onBack) {
      playSfx(this.scene, 'uiBack');
      this.onBack();
    }
  }

  select(i) {
    if (i !== this.index) playSfx(this.scene, 'click', { volume: 0.85, rate: 1.25 }); // a light tick
    this.index = i;
    this.refresh();
  }

  activate() {
    playSfx(this.scene, 'click', { rate: 0.8 }); // a firmer click
    this.items[this.index].onSelect?.();
    this.refresh();
  }

  adjust(dir) {
    const item = this.items[this.index];
    (dir < 0 ? item.onLeft : item.onRight)?.();
    this.refresh();
  }

  refresh() {
    this.texts.forEach((t, i) => {
      if (!t.active) return;
      const { label } = this.items[i];
      const text = typeof label === 'function' ? label() : label;
      const on = i === this.index;
      t.setText(`${on ? '▸ ' : '  '}${text}`).setColor(on ? SELECTED : MENU_FONT.color);
    });
  }
}

/** A dim backdrop for overlay screens. Not interactive: it must never swallow clicks (§9). */
export function dim(scene, alpha = 0.75) {
  const { width, height } = scene.scale;
  return scene.add.rectangle(0, 0, width, height, 0x000000, alpha).setOrigin(0);
}

export function heading(scene, y, text, size = '16px') {
  return scene.add.text(scene.scale.width / 2, y, text, {
    ...MENU_FONT, fontSize: size, color: '#f2ede0', stroke: '#000000', strokeThickness: 3,
  }).setOrigin(0.5);
}
