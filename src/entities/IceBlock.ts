import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export class IceBlock extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.iceBlock);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.tiles + 1);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    scene.groups.breakables.add(this);
  }

  break(): void {
    if (!this.active) return;
    this.body.enable = false;
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scale: 1.5,
      duration: 140,
      onComplete: () => this.destroy(),
    });
  }
}
