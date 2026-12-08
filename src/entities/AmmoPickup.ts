import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export class AmmoPickup extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.snowball);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);
    this.setTint(0x9beaff);
    this.body.setSize(20, 20);
    scene.groups.ammo.add(this);
  }
}
