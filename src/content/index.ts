import { registerEntity } from '@/core/Registry';
import { Coin } from '@/entities/Coin';
import { AmmoPickup } from '@/entities/AmmoPickup';
import { Shard } from '@/entities/Shard';
import { Checkpoint } from '@/entities/Checkpoint';
import { IcicleHazard } from '@/entities/IcicleHazard';
import { IceBlock } from '@/entities/IceBlock';
import { IceGate } from '@/entities/IceGate';
import { IceSwitch } from '@/entities/IceSwitch';
import { Goal } from '@/entities/Goal';
import { MovingPlatform } from '@/entities/MovingPlatform';
import { Npc } from '@/entities/Npc';
import { SkillShrine } from '@/entities/SkillShrine';
import { Walker } from '@/entities/enemies/Walker';
import { FrostStalker } from '@/entities/enemies/FrostStalker';
import { Chillwing } from '@/entities/enemies/Chillwing';
import { FrostGolem } from '@/entities/enemies/FrostGolem';
import { isSkill } from '@/config/skills';

/**
 * ┌──────────────────────────────────────────────────────────────────┐
 * │  YOUR GAME LIVES HERE                                            │
 * └──────────────────────────────────────────────────────────────────┘
 *
 * Every object in a level JSON is created by a factory registered below.
 * `"type": "coin"` in JSON -> the coin factory -> `new Coin(...)`.
 *
 * The built-ins are registered first. Add your own in the PARTICIPANT ZONE.
 *
 * The factory receives pixel coordinates (the level loader has already
 * converted the tile position for you).
 */

/* ------------------------------------------------------------ built-ins */

registerEntity('coin', (scene, spec) => new Coin(scene, spec.x, spec.y));
registerEntity('collectible.shard', (scene, spec) =>
  new Shard(
    scene,
    spec.x,
    spec.y,
    typeof spec.id === 'string' ? spec.id : `${spec.x},${spec.y}`,
  ),
);
registerEntity('pickup.snowballAmmo', (scene, spec) => new AmmoPickup(scene, spec.x, spec.y));

registerEntity('enemy.walker', (scene, spec) => new Walker(scene, spec.x, spec.y));
registerEntity('enemy.frostStalker', (scene, spec) => new FrostStalker(scene, spec.x, spec.y));
registerEntity('enemy.chillwing', (scene, spec) => new Chillwing(scene, spec.x, spec.y));
registerEntity('enemy.frostGolem', (scene, spec) => new FrostGolem(scene, spec.x, spec.y));

registerEntity('goal', (scene, spec) => new Goal(scene, spec.x, spec.y));

registerEntity('checkpoint', (scene, spec) => new Checkpoint(scene, spec.x, spec.y));

registerEntity('hazard.icicle', (scene, spec) => {
  const delayMs = typeof spec.delayMs === 'number' && Number.isFinite(spec.delayMs)
    ? spec.delayMs
    : 0;
  return new IcicleHazard(scene, spec.x, spec.y, delayMs);
});

registerEntity('ice.block', (scene, spec) => new IceBlock(scene, spec.x, spec.y));
registerEntity('puzzle.gate', (scene, spec) => {
  const gateId = typeof spec.gateId === 'string' ? spec.gateId : 'main';
  return new IceGate(scene, spec.x, spec.y, gateId);
});
registerEntity('puzzle.switch', (scene, spec) => {
  const gateId = typeof spec.gateId === 'string' ? spec.gateId : 'main';
  return new IceSwitch(scene, spec.x, spec.y, gateId);
});

registerEntity('shrine.skill', (scene, spec) => {
  if (!isSkill(spec.skill)) {
    console.warn(`Invalid skill shrine skill "${String(spec.skill)}"; shrine skipped.`);
    return null;
  }
  return new SkillShrine(scene, spec.x, spec.y, spec.skill);
});

registerEntity('platform.moving', (scene, spec) => {
  return new MovingPlatform(scene, spec.x, spec.y, {
    dx: Number(spec.dx ?? 0),
    dy: Number(spec.dy ?? 0),
    speed: Number(spec.speed ?? 80),
  });
});

registerEntity('npc.keeper', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Keeper'),
    lines: Array.isArray(spec.lines) ? spec.lines.map(String) : [],
    // Optional: `"texture": "npc-smith"` in level JSON after preloading
    // `assets/npc-smith.png`. See docs/CHARACTERS.md.
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  });
});

/* ------------------------------------------------- PARTICIPANT ZONE ___ */

// TODO(workshop): register your NPC here (challenge 1).
// TODO(workshop): register your enemy here (challenge 2).
// TODO(workshop): register your collectible here (challenge 6).
//
// One line each. The walkthroughs are in docs/CHALLENGES.md.
//
// Pattern:
//   import { MyThing } from '@/entities/MyThing';
//   registerEntity('my.thing', (scene, spec) => new MyThing(scene, spec.x, spec.y));

/**
 * A second NPC type. Copy this pattern for your own characters.
 *
 *   import { Npc } from '@/entities/Npc';
 *
 *   registerEntity('npc.smith', (scene, spec) =>
 *     new Npc(scene, spec.x, spec.y, {
 *       name: 'Smith',
 *       lines: ['I fix things.', 'Mostly things I broke.'],
 *     }),
 *   );
 *
 * Then in any level JSON:
 *
 *   { "type": "npc.smith", "x": 12, "y": 13 }
 */

/**
 * Your first enemy. Copy `Walker` (src/entities/enemies/Walker.ts) to a new
 * file, change how it moves, then register it here.
 *
 *   import { MySlime } from '@/entities/enemies/MySlime';
 *   registerEntity('enemy.slime', (scene, spec) => new MySlime(scene, spec.x, spec.y));
 */

// Nothing else needed: importing this file runs the registrations.
