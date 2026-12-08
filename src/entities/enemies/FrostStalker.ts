import { WINTER } from '@/config/winter';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

type StalkerState = 'patrol' | 'alert' | 'charge' | 'recover';

export class FrostStalker extends Enemy {
  private aiState: StalkerState = 'patrol';
  private stateUntil = 0;
  private dir = -1;
  private warning: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.walker, 0);
    this.body.setSize(25, 26);
    this.body.setOffset(3, 6);
    this.setTint(0x9fdcf2);
    this.warning = scene.add
      .text(x, y - 25, '!', { fontSize: '20px', fontStyle: 'bold', color: '#fff2a8' })
      .setOrigin(0.5)
      .setDepth(this.depth + 1)
      .setVisible(false);
    this.once('destroy', () => this.warning.destroy());
    scene.groups.enemies.add(this);
  }

  protected tick(time: number, _delta: number): void {
    this.warning.setPosition(this.x, this.y - 25);
    if (this.aiState === 'patrol') {
      const level = (this.scene as GameScene).level;
      const aheadX = this.x + this.dir * (this.body.halfWidth + 5);
      if (this.body.blocked.left) this.dir = 1;
      else if (this.body.blocked.right || (level && !level.isSolidAt(aheadX, this.body.bottom + 5))) {
        this.dir *= -1;
      }
      this.setVelocityX(this.dir * WINTER.frostStalkerPatrolSpeed);
      const player = (this.scene as GameScene).player;
      if (Math.abs(player.x - this.x) < 190 && Math.abs(player.y - this.y) < 90) {
        this.beginAlert(time);
      }
      return;
    }

    if (this.aiState === 'alert' && time >= this.stateUntil) {
      const player = (this.scene as GameScene).player;
      this.dir = player.x < this.x ? -1 : 1;
      this.aiState = 'charge';
      this.warning.setVisible(false);
    } else if (this.aiState === 'charge') {
      this.setVelocityX(this.dir * WINTER.frostStalkerChargeSpeed);
      if (this.body.blocked.left || this.body.blocked.right || time >= this.stateUntil) {
        this.aiState = 'recover';
        this.stateUntil = time + WINTER.enemyRecoverMs;
        this.setVelocityX(0);
        this.setTint(0xb7f0ff);
      }
    } else if (this.aiState === 'recover' && time >= this.stateUntil) {
      this.aiState = 'patrol';
      this.setTint(0x9fdcf2);
    }
  }

  private beginAlert(time: number): void {
    this.aiState = 'alert';
    this.stateUntil = time + WINTER.enemyTelegraphMs;
    this.setVelocityX(0);
    this.warning.setVisible(true);
  }
}
