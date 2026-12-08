import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export class IceSwitch extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  activated = false;

  constructor(scene: GameScene, x: number, y: number, readonly gateId: string) {
    super(scene, x, y, TEX.iceSwitch);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);
    this.body.setSize(24, 20);
    this.body.setOffset(4, 9);
    scene.groups.switches.add(this);
  }

  activate(): void {
    if (this.activated) return;
    this.activated = true;
    this.setTint(0x7ef2d0);
    this.setScale(0.8, 1.1);
  }
}
