export const SKILLS = ['snowball', 'iceDash'] as const;

export type Skill = (typeof SKILLS)[number];

export function isSkill(value: unknown): value is Skill {
  return typeof value === 'string' && SKILLS.some((skill) => skill === value);
}

export const SKILL_LABELS: Record<Skill, string> = {
  snowball: 'Snowball',
  iceDash: 'Ice Dash',
};
