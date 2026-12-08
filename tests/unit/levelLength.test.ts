import { describe, expect, it } from 'vitest';
import { allLevels } from '@/levels/worlds';

describe('extended level routes', () => {
  it('gives every stage a long route with checkpoints spaced 30 tiles apart', () => {
    for (const level of allLevels()) {
      expect(level.map[0]?.length, level.id).toBeGreaterThanOrEqual(96);
      const checkpoints = (level.objects ?? [])
        .filter((object) => object.type === 'checkpoint')
        .map((object) => object.x)
        .sort((a, b) => a - b);

      expect(checkpoints, level.id).toEqual([30, 60]);
      expect(checkpoints[1]! - checkpoints[0]!).toBeGreaterThanOrEqual(30);
      expect((level.objects ?? []).find((object) => object.type === 'goal')?.x).toBe(90);
    }
  });

  it('keeps every one-way ledge within a normal jump from the ground', () => {
    for (const level of allLevels()) {
      const width = level.map[0]!.length;
      const groundRow = level.map.findIndex(
        (row, y) =>
          y > level.playerStart.y &&
          [...row].filter((tile) => tile === '#' || tile === '~').length >= width / 2,
      );
      const ledgeRows = level.map.flatMap((row, y) => (row.includes('=') ? [y] : []));

      expect(groundRow, level.id).toBeGreaterThan(0);
      expect(
        ledgeRows.every((row) => row >= groundRow - 3),
        level.id,
      ).toBe(true);
    }
  });

  it('spawns ground enemies on the surface and gives the large boss extra clearance', () => {
    for (const level of allLevels()) {
      const groundRow = level.map.findIndex(
        (row, y) =>
          y > level.playerStart.y &&
          [...row].filter((tile) => tile === '#' || tile === '~').length >=
            level.map[0]!.length / 2,
      );
      const enemies = (level.objects ?? []).filter((object) =>
        ['enemy.walker', 'enemy.frostStalker', 'enemy.frostGolem'].includes(object.type),
      );

      for (const enemy of enemies) {
        expect(enemy.y, `${level.id} ${enemy.type}`).toBe(
          enemy.type === 'enemy.frostGolem' ? groundRow - 2 : groundRow - 1,
        );
      }
    }
  });
});
