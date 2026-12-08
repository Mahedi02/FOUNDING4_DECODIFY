import { TEX } from '@/core/textures';
import { Coin } from '@/entities/Coin';
import type { GameScene } from '@/scenes/GameScene';
import { gameState } from '@/systems/GameState';

export class Shard extends Coin {
  constructor(scene: GameScene, x: number, y: number, readonly shardId: string) {
    super(scene, x, y);
    this.setTexture(TEX.shard);
    if (gameState.hasCollectedShard(shardId)) {
      this.collected = true;
      this.body.enable = false;
      this.setVisible(false);
      scene.tweens.killTweensOf(this);
    }
  }
}
