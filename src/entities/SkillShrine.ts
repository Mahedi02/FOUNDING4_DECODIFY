import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { SKILL_LABELS, type Skill } from '@/config/skills';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export class SkillShrine extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly label: string;
  activated = false;
  private pulse?: Phaser.Tweens.Tween;

  constructor(scene: GameScene, x: number, y: number, readonly skill: Skill) {
    super(scene, x, y, TEX.shrine);
    this.label = SKILL_LABELS[skill];
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);
    this.body.setSize(26, 28);
    this.body.setOffset(3, 2);
    scene.groups.shrines.add(this);

    this.pulse = scene.tweens.add({
      targets: this,
      scale: 1.08,
      alpha: 0.78,
      duration: 650,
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
    this.setScale(1);
    this.setTint(0xffffff);
    this.scene.tweens.add({
      targets: this,
      scale: 1.3,
      alpha: 1,
      duration: 180,
      yoyo: true,
      ease: 'Back.easeOut',
    });
  }
}
