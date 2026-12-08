import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { WINTER } from '@/config/winter';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export class Snowball extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  constructor(scene: GameScene, x: number, y: number, direction: number) {
    super(scene, x, y, TEX.snowball);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.effects);
    this.body.setAllowGravity(true);
    this.body.setGravityY(WINTER.snowballGravity);
    this.body.setVelocity(direction * WINTER.snowballSpeed, -105);
    this.body.setSize(14, 14);
    this.body.setCollideWorldBounds(false);
    scene.groups.projectiles.add(this);
  }
}
