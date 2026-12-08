import { bus } from '@/core/EventBus';

/**
 * Run state that must survive a scene restart: lives, coins, score.
 *
 * Kept as a module singleton on purpose — restarting the GameScene (death,
 * retry) should not wipe the run.
 */
export class GameState {
  lives = 3;
  /** Coins collected across the whole run (shown in the HUD). */
  coins = 0;
  score = 0;
  /** Coins collected in the current level (saved as the level best). */
  levelCoins = 0;
  shards = 0;
  levelShards = 0;
  deaths = 0;
  levelDeaths = 0;
  elapsedMs = 0;
  levelElapsedMs = 0;
  currentLevelId = '';
  private collectedShardIds = new Set<string>();

  startRun(levelId: string): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.shards = 0;
    this.deaths = 0;
    this.elapsedMs = 0;
    this.collectedShardIds.clear();
    this.currentLevelId = '';
    this.startLevel(levelId);
  }

  /** Entering a new level keeps lives/score, resets per-level counters. */
  startLevel(levelId: string): void {
    if (this.currentLevelId !== levelId) {
      this.levelShards = 0;
      this.levelDeaths = 0;
      this.levelElapsedMs = 0;
    }
    this.currentLevelId = levelId;
    this.levelCoins = 0;
    bus.emit('shards:changed', { shards: this.shards, levelShards: this.levelShards });
    bus.emit('timer:changed', { elapsedMs: this.levelElapsedMs });
    bus.emit('deaths:changed', { deaths: this.deaths, levelDeaths: this.levelDeaths });
  }

  addCoin(): void {
    this.coins += 1;
    this.levelCoins += 1;
    this.addScore(10);
    bus.emit('coins:changed', { coins: this.coins });
  }

  addScore(points: number): void {
    this.score += points;
    bus.emit('score:changed', { score: this.score });
  }

  hasCollectedShard(shardId: string): boolean {
    return this.collectedShardIds.has(`${this.currentLevelId}:${shardId}`);
  }

  collectShard(shardId: string): boolean {
    const key = `${this.currentLevelId}:${shardId}`;
    if (this.collectedShardIds.has(key)) return false;
    this.collectedShardIds.add(key);
    this.addShard();
    return true;
  }

  private addShard(): void {
    this.shards += 1;
    this.levelShards += 1;
    this.addScore(50);
    bus.emit('shards:changed', { shards: this.shards, levelShards: this.levelShards });
  }

  addTime(deltaMs: number): void {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) return;
    const previousSecond = Math.floor(this.levelElapsedMs / 1000);
    this.elapsedMs += deltaMs;
    this.levelElapsedMs += deltaMs;
    if (Math.floor(this.levelElapsedMs / 1000) !== previousSecond) {
      bus.emit('timer:changed', { elapsedMs: this.levelElapsedMs });
    }
  }

  /** Returns true when the player still has lives left. */
  loseLife(): boolean {
    this.lives = Math.max(0, this.lives - 1);
    this.deaths += 1;
    this.levelDeaths += 1;
    bus.emit('lives:changed', { lives: this.lives });
    bus.emit('deaths:changed', { deaths: this.deaths, levelDeaths: this.levelDeaths });
    return this.lives > 0;
  }

  reset(): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.shards = 0;
    this.levelShards = 0;
    this.deaths = 0;
    this.levelDeaths = 0;
    this.elapsedMs = 0;
    this.levelElapsedMs = 0;
    this.collectedShardIds.clear();
    this.currentLevelId = '';
  }
}

export const gameState = new GameState();
