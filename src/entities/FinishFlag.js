import { DEPTH } from '../config/depth.js';

/** The graduation flag (§5): hidden until the panel leaves, then it drops in. */
export function createFinishFlag(scene, x, bottomY) {
  const flag = scene.physics.add.staticImage(x, bottomY, 'flag').setOrigin(0.5, 1).setDepth(DEPTH.PICKUPS);
  flag.refreshBody();
  flag.body.enable = false;
  flag.setVisible(false);
  flag.landed = false;

  flag.drop = () => {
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
