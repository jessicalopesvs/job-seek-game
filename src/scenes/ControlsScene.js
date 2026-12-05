import Phaser from 'phaser';
import { ACTION_NAMES, keyLabel, remap } from '../input/keymap.js';
import { Settings } from '../state/Settings.js';
import { dim, heading, Menu, MENU_FONT } from '../ui/Menu.js';
import { closeOverlay } from './flow.js';

const { KeyCodes } = Phaser.Input.Keyboard;
const keyName = (keyCode) => Object.keys(KeyCodes).find((n) => KeyCodes[n] === keyCode);

// Shows the controls and remaps them: pick an action, then press a key.
export default class ControlsScene extends Phaser.Scene {
  constructor() {
    super('Controls');
  }

  init(data) {
    this.overlayData = data;
  }

  create() {
    const { width, height } = this.scale;
    dim(this);
    heading(this, 22, 'CONTROLS');
    const back = () => closeOverlay(this);

    const actionItem = (action) => ({
      label: () => `${ACTION_NAMES[action].padEnd(18)} ${Settings.get('bindings')[action].map(keyLabel).join(' / ')}`,
      onSelect: () => this.listen(action),
    });
    this.menu = new Menu(this, {
      x: width / 2 - 110,
      y: 48,
      spacing: 14,
      onBack: back,
      items: [
        ...Object.keys(ACTION_NAMES).map(actionItem),
        { label: 'Reset to defaults', onSelect: () => Settings.resetBindings() },
        { label: 'Back', onSelect: back },
      ],
    });

    this.add.text(width / 2, height - 28, 'Pause: Esc or P   ·   Retry: R, Enter, Space or click', {
      ...MENU_FONT, fontSize: '8px', color: '#9a958a',
    }).setOrigin(0.5);
    this.message = this.add.text(width / 2, height - 14, 'Select an action, then press its new key', {
      ...MENU_FONT, fontSize: '8px', color: '#ffffff',
    }).setOrigin(0.5);
  }

  // Waits for the next key press and binds it. Esc cancels.
  listen(action) {
    this.menu.enabled = false;
    this.message.setText(`Press a key for "${ACTION_NAMES[action]}" (Esc cancels)`).setColor('#ffd84a');
    // Wait a frame so the Enter/Space that opened this doesn't bind itself.
    this.time.delayedCall(0, () => this.input.keyboard.once('keydown', (e) => {
      const name = keyName(e.keyCode);
      if (name === 'ESC' || !name) {
        this.message.setText('Cancelled').setColor('#ffffff');
      } else {
        const result = remap(Settings.get('bindings'), action, name);
        if (result.ok) {
          Settings.set('bindings', result.bindings);
          this.message.setText(`${ACTION_NAMES[action]}: ${keyLabel(name)}`).setColor('#ffffff');
        } else if (result.reason === 'reserved') {
          this.message.setText(`${keyLabel(name)} is reserved for the game (pause, menus, mute)`).setColor('#e8604c');
        } else {
          this.message.setText(`${keyLabel(name)} is already used for "${ACTION_NAMES[result.by]}"`).setColor('#e8604c');
        }
      }
      // Re-enable after this key's own keydown has been handled by the menu.
      this.time.delayedCall(0, () => {
        this.menu.enabled = true;
        this.menu.refresh();
      });
    }));
  }
}
