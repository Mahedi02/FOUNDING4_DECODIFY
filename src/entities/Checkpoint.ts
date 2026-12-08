import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export class Checkpoint extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  activated = false;
  private pulse?: Phaser.Tweens.Tween;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.checkpoint);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);
    this.body.setSize(24, 28);
    this.body.setOffset(4, 2);
    scene.groups.checkpoints.add(this);

    this.pulse = scene.tweens.add({
      targets: this,
      alpha: 0.72,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  activate(): void {
    if (this.activated) return;
    this.activated = true;
    this.pulse?.stop();
    this.pulse = undefined;
    this.setAlpha(1);
    this.setTint(0x7ef2d0);
    this.scene.tweens.add({
      targets: this,
      scaleX: 1.25,
      scaleY: 1.25,
      duration: 140,
      yoyo: true,
      ease: 'Back.easeOut',
    });
  }
}
