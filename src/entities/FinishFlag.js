import { DEPTH } from '../config/depth.js';

/**
 * The finish flag (§5): Ireland's tricolour, waving. Hidden until the boss is
 * beaten, then it drops in. A stage can have its own finish instead
 * (`finish.texture`): Stage 2's ACCEPT button, which pulses to be pressed.
 */
export function createFinishFlag(scene, x, bottomY, finish = null) {
  const texture = finish?.texture ?? 'flag';
  const flag = scene.physics.add.staticSprite(x, bottomY, texture, 0).setOrigin(0.5, 1).setDepth(DEPTH.PICKUPS);
  const custom = texture !== 'flag';
  if (!custom && scene.anims.exists('flag_wave')) flag.play('flag_wave');
  const pulse = () => scene.tweens.add({ targets: flag, scale: 1.08, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  flag.refreshBody();
  flag.body.enable = false;
  flag.setVisible(false);
  flag.landed = false;

  /** Shows the flag already standing, for a stage with no boss to beat. */
  flag.place = () => {
    flag.setVisible(true).setY(bottomY);
    flag.landed = true;
    flag.body.enable = true;
    flag.refreshBody();
  };

  flag.drop = () => {
    if (custom) { // a button: it pops up where it is, then pulses to be pressed
      flag.setVisible(true).setScale(0);
      scene.tweens.add({
        targets: flag, scale: 1, duration: 300, ease: 'Back.out',
        onComplete: () => {
          flag.landed = true;
          flag.body.enable = true;
          flag.refreshBody();
          pulse();
        },
      });
      return;
    }
    flag.setVisible(true).setY(bottomY - 220);
    scene.tweens.add({
      targets: flag, y: bottomY, duration: 500, ease: 'Bounce.out',
      onComplete: () => {
        flag.landed = true;
        flag.body.enable = true;
        flag.refreshBody();
      },
    });
  };
  return flag;
}
