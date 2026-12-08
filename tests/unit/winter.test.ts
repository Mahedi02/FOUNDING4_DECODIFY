import { describe, expect, it } from 'vitest';
import { WINTER } from '@/config/winter';
import { chooseBossAttack, type BossAttack } from '@/entities/enemies/bossAttacks';

describe('winter enemy tuning', () => {
  it('gives both enemy types a readable telegraph of at least half a second', () => {
    expect(WINTER.enemyTelegraphMs).toBeGreaterThanOrEqual(500);
  });

  describe('Frost Golem attack selection', () => {
    const attacks: { attack: BossAttack; weight: number }[] = [
      { attack: 'charge', weight: 1 },
      { attack: 'icicleRain', weight: 1 },
      { attack: 'groundSlam', weight: 1 },
    ];

    it('does not select an attack for a third consecutive time', () => {
      expect(chooseBossAttack(attacks, ['charge', 'charge'], 0)).not.toBe('charge');
    });

    it('selects by weight while keeping deterministic bounds', () => {
      expect(chooseBossAttack(attacks, [], 0)).toBe('charge');
      expect(chooseBossAttack(attacks, [], 0.5)).toBe('icicleRain');
      expect(chooseBossAttack(attacks, [], 0.999)).toBe('groundSlam');
    });

    it('uses nine health points across three three-hit phases', () => {
      expect(WINTER.frostGolemMaxHealth).toBe(9);
      expect(WINTER.frostGolemTelegraphMs).toBeGreaterThanOrEqual(500);
    });
  });

  it('keeps recovery and warning timings finite and positive', () => {
    expect(WINTER.enemyRecoverMs).toBeGreaterThan(0);
    expect(WINTER.icicleWarningMs).toBeGreaterThan(0);
  });

  it('defines finite ammo and dash limits', () => {
    expect(WINTER.snowballMaxAmmo).toBeGreaterThanOrEqual(WINTER.snowballInitialAmmo);
    expect(WINTER.snowballCooldownMs).toBeGreaterThan(0);
    expect(WINTER.iceDashCooldownMs).toBeGreaterThan(WINTER.iceDashDurationMs);
  });
});
