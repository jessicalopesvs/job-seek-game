import { TUNING } from '../config/tuning.js';

/**
 * The boss arena: the last 480 px band of the same map (§5). Freezing the
 * camera does the framing a separate scene would do, without rebuilding the
 * player at full health.
 */
export class Arena {
  constructor(scene, { x, width, floorY, mapWidth, mapHeight }) {
    Object.assign(this, { scene, x, width, floorY, mapWidth, mapHeight });
    this.walls = scene.physics.add.staticGroup(); // filled when the fight starts
  }

  /** True once the player is inside the hall. */
  entered(player) {
    return player.body.left > this.x + 16;
  }

  /** Invisible walls at both edges: input isn't locked, there's just nowhere to run. */
  close() {
    for (const wx of [this.x - 8, this.x + this.width + 8]) {
      const wall = this.scene.add.zone(wx, this.mapHeight / 2, 16, this.mapHeight);
      this.scene.physics.add.existing(wall, true);
      this.walls.add(wall);
    }
  }

  open() {
    this.walls.clear(true, true);
  }

  freeze(cam) {
    cam.stopFollow();
    const scrollY = Math.max(0, Math.min(this.floorY + 64 - cam.height, this.mapHeight - cam.height));
    cam.pan(this.x + this.width / 2, scrollY + cam.height / 2, 450, 'Sine.easeInOut', false, (_c, progress) => {
      if (progress === 1) cam.setBounds(this.x, scrollY, this.width, cam.height);
    });
  }

  release(cam, player) {
    cam.setBounds(0, 0, this.mapWidth, this.mapHeight);
    cam.startFollow(player, true, TUNING.CAMERA_LERP, TUNING.CAMERA_LERP);
  }
}
