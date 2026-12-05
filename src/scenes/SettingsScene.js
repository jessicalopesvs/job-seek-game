import Phaser from 'phaser';
import { Settings } from '../state/Settings.js';
import { difficultyItem } from '../ui/difficultyItem.js';
import { dim, heading, Menu, MENU_FONT } from '../ui/Menu.js';
import { closeOverlay, openOverlay } from './flow.js';

const STEP = 0.1;

const percent = (v) => `${Math.round(v * 100)}%`;
const nudge = (key, dir) => () => {
  const v = Math.round((Settings.get(key) + dir * STEP) * 10) / 10;
  Settings.set(key, Math.min(1, Math.max(0, v)));
};
const toggleLabels = () => Settings.set('themedLabels', !Settings.get('themedLabels'));

export default class SettingsScene extends Phaser.Scene {
  constructor() {
    super('Settings');
  }

  init(data) {
    this.overlayData = data;
  }

  create() {
    const { width, height } = this.scale;
    dim(this);
    heading(this, 48, 'SETTINGS');
    const back = () => closeOverlay(this);

    new Menu(this, {
      x: width / 2 - 100,
      y: 86,
      onBack: back,
      items: [
        {
          label: () => `Music volume    ◀ ${percent(Settings.get('musicVolume'))} ▶`,
          onLeft: nudge('musicVolume', -1), onRight: nudge('musicVolume', 1), onSelect: nudge('musicVolume', 1),
        },
        {
          label: () => `Sound volume    ◀ ${percent(Settings.get('sfxVolume'))} ▶`,
          onLeft: nudge('sfxVolume', -1), onRight: nudge('sfxVolume', 1), onSelect: nudge('sfxVolume', 1),
        },
        {
          label: () => `Labels          ◀ ${Settings.get('themedLabels') ? 'Themed' : 'Neutral'} ▶`,
          onLeft: toggleLabels, onRight: toggleLabels, onSelect: toggleLabels,
        },
        difficultyItem(16),
        { label: 'Controls…', onSelect: () => openOverlay(this, 'Controls') },
        { label: 'Back', onSelect: back },
      ],
    });

    this.add.text(width / 2, height - 30, 'Difficulty changes the boss only, and applies from the next run.\nThemed labels: MOTIVATION, CAFFEINE… Neutral: HEALTH, DASH…', {
      ...MENU_FONT, fontSize: '8px', color: '#9a958a', align: 'center',
    }).setOrigin(0.5);
  }
}
