import { WINTER } from '@/config/winter';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

type ChillwingState = 'patrol' | 'alert' | 'charge' | 'recover';

export class Chillwing extends Enemy {
  private aiState: ChillwingState = 'patrol';
  private stateUntil = 0;
  private dir = -1;
  private homeY: number;
  private warning: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.walker, 1);
    this.homeY = y;
    this.body.setAllowGravity(false);
    this.body.setSize(24, 20);
    this.body.setOffset(4, 8);
    this.setTint(0xc8f1ff);
    this.warning = scene.add
      .text(x, y - 24, '!', { fontSize: '20px', fontStyle: 'bold', color: '#fff2a8' })
      .setOrigin(0.5)
      .setDepth(this.depth + 1)
      .setVisible(false);
    this.once('destroy', () => this.warning.destroy());
    scene.groups.enemies.add(this);
  }

  protected tick(time: number, _delta: number): void {
    this.warning.setPosition(this.x, this.y - 24);
    const player = (this.scene as GameScene).player;
    if (this.aiState === 'patrol') {
      if (this.x < 32 || this.body.blocked.left) this.dir = 1;
      if (this.x > (this.scene as GameScene).level.widthPx - 32 || this.body.blocked.right) {
        this.dir = -1;
      }
      this.setVelocity(this.dir * WINTER.chillwingPatrolSpeed, 0);
      if (Math.abs(player.x - this.x) < 210 && Math.abs(player.y - this.y) < 145) {
        this.aiState = 'alert';
        this.stateUntil = time + WINTER.enemyTelegraphMs;
        this.setVelocity(0, 0);
        this.warning.setVisible(true);
      }
      return;
    }

    if (this.aiState === 'alert' && time >= this.stateUntil) {
      this.aiState = 'charge';
      this.stateUntil = time + 650;
      this.warning.setVisible(false);
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      this.setVelocity(
        (dx / length) * WINTER.chillwingDiveSpeed,
        (dy / length) * WINTER.chillwingDiveSpeed,
      );
    } else if (this.aiState === 'charge' && (this.body.blocked.down || time >= this.stateUntil)) {
      this.aiState = 'recover';
      this.stateUntil = time + WINTER.enemyRecoverMs;
      this.setVelocity(0, 0);
      this.setTint(0x8ac6ff);
    } else if (this.aiState === 'recover') {
      if (time >= this.stateUntil) {
        this.aiState = 'patrol';
        this.setTint(0xc8f1ff);
      } else {
        this.setVelocity(0, this.y < this.homeY ? 75 : -75);
      }
    }
  }
}
