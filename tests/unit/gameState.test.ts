import { afterEach, describe, expect, it } from 'vitest';
import { bus } from '@/core/EventBus';
import { GameState } from '@/systems/GameState';

afterEach(() => bus.clear());

describe('GameState run statistics', () => {
  it('keeps elapsed time and collected shards across same-level respawns', () => {
    const state = new GameState();
    state.startRun('1-3');
    state.addTime(1500);

    expect(state.collectShard('village-1')).toBe(true);
    state.startLevel('1-3');
    state.addTime(200);

    expect(state.levelElapsedMs).toBe(1700);
    expect(state.levelShards).toBe(1);
    expect(state.hasCollectedShard('village-1')).toBe(true);
    expect(state.collectShard('village-1')).toBe(false);
  });

  it('resets level stats on progression but preserves run stats', () => {
    const state = new GameState();
    state.startRun('1-3');
    state.addTime(2100);
    state.collectShard('village-1');
    state.loseLife();
    state.startLevel('1-4');

    expect(state.shards).toBe(1);
    expect(state.deaths).toBe(1);
    expect(state.levelShards).toBe(0);
    expect(state.levelDeaths).toBe(0);
    expect(state.levelElapsedMs).toBe(0);
  });

  it('resets run counters and shard collection on a fresh run', () => {
    const state = new GameState();
    state.startRun('1-3');
    state.addTime(2100);
    state.collectShard('village-1');
    state.loseLife();
    state.startRun('1-4');

    expect(state.lives).toBe(3);
    expect(state.shards).toBe(0);
    expect(state.deaths).toBe(0);
    expect(state.elapsedMs).toBe(0);
    expect(state.levelElapsedMs).toBe(0);
    expect(state.hasCollectedShard('village-1')).toBe(false);
  });
});
