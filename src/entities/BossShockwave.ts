import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { WINTER } from '@/config/winter';
import type { GameScene } from '@/scenes/GameScene';

export class BossShockwave extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  constructor(scene: GameScene, x: number, y: number, direction: number) {
    super(scene, x, y, 'tile-ice');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.hazards);
    this.setTint(0x9beaff);
    this.setScale(1.2, 0.3);
    this.body.setAllowGravity(false);
    this.body.setImmovable(false);
    this.body.setSize(28, 12);
    this.body.setVelocityX(direction * WINTER.frostGolemGroundSlamSpeed);
    scene.groups.fallingHazards.add(this);
    scene.time.delayedCall(1600, () => this.destroy());
  }
}
