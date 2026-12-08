export type BossAttack = 'charge' | 'icicleRain' | 'groundSlam';

export function chooseBossAttack(
  weights: readonly { attack: BossAttack; weight: number }[],
  recent: readonly BossAttack[],
  roll: number,
): BossAttack {
  const available = weights.filter(
    ({ attack }) =>
      !(recent.length >= 2 && recent[recent.length - 1] === attack && recent[recent.length - 2] === attack),
  );
  const total = available.reduce((sum, item) => sum + Math.max(0, item.weight), 0);
  if (total <= 0) return available[0]?.attack ?? 'charge';
  let choice = Math.max(0, Math.min(0.999999, roll)) * total;
  for (const item of available) {
    choice -= Math.max(0, item.weight);
    if (choice < 0) return item.attack;
  }
  return available[available.length - 1]?.attack ?? 'charge';
}
