import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export class IceGate extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  constructor(scene: GameScene, x: number, y: number, readonly gateId: string) {
    super(scene, x, y, TEX.iceGate);
    this.setOrigin(0.5, 1);
    this.y += 16;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.hazards);
    scene.groups.gates.add(this);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(28, 62);
    this.body.setOffset(2, 1);
  }

  open(): void {
    if (!this.body.enable) return;
    this.body.enable = false;
    this.scene.tweens.add({
      targets: this,
      alpha: 0.15,
      duration: 250,
      onComplete: () => this.setVisible(false),
    });
  }
}
