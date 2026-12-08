import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { WINTER } from '@/config/winter';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export class IcicleHazard extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  private falling = false;
  private warning: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, targetY: number, delayMs = 0) {
    super(scene, x, targetY - WINTER.icicleSpawnHeight, TEX.icicle);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.hazards);
    this.setTint(0xb7f0ff);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(16, 20);
    this.body.setOffset(8, 8);
    scene.groups.fallingHazards.add(this);

    this.warning = scene.add
      .text(x, targetY - 16, '▼', {
        fontSize: '22px',
        color: '#ffcf70',
        stroke: '#17202c',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hazards + 1);
    this.once('destroy', () => this.warning.destroy());

    scene.time.delayedCall(Math.max(0, delayMs), () => {
      if (!this.active) return;
      this.warning.setColor('#ff7777');
      scene.time.delayedCall(WINTER.icicleWarningMs, () => {
        if (!this.active) return;
        this.falling = true;
        this.warning.destroy();
        this.body.setImmovable(false);
        this.body.setAllowGravity(true);
        this.body.setGravityY(WINTER.icicleFallSpeed);
        this.body.setVelocityY(WINTER.icicleFallSpeed);
      });
    });
  }

  get isFalling(): boolean {
    return this.falling;
  }
}
