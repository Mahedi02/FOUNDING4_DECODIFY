import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { WINTER } from '@/config/winter';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { playSynthTone } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { createPlayer } from '@/content/player';
import { Checkpoint } from '@/entities/Checkpoint';
import { AmmoPickup } from '@/entities/AmmoPickup';
import { IcicleHazard } from '@/entities/IcicleHazard';
import { FrostGolem } from '@/entities/enemies/FrostGolem';
import { IceBlock } from '@/entities/IceBlock';
import { IceGate } from '@/entities/IceGate';
import { IceSwitch } from '@/entities/IceSwitch';
import type { Coin } from '@/entities/Coin';
import type { Enemy } from '@/entities/Enemy';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import { SkillShrine } from '@/entities/SkillShrine';
import { Shard } from '@/entities/Shard';
import { Snowball } from '@/entities/Snowball';
import type { Spring } from '@/entities/Spring';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { save } from '@/systems/SaveManager';
import { TuningPanel } from '@/ui/TuningPanel';
import type { LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
  checkpoints: Phaser.Physics.Arcade.StaticGroup;
  shrines: Phaser.Physics.Arcade.StaticGroup;
  fallingHazards: Phaser.Physics.Arcade.Group;
  projectiles: Phaser.Physics.Arcade.Group;
  ammo: Phaser.Physics.Arcade.StaticGroup;
  gates: Phaser.Physics.Arcade.Group;
  switches: Phaser.Physics.Arcade.StaticGroup;
  breakables: Phaser.Physics.Arcade.Group;
}

interface GameSceneData {
  levelId?: string;
  respawnPoint?: { x: number; y: number };
}

/**
 * The level scene: builds the world, owns the player, and resolves every
 * interaction (collect, stomp, hurt, bounce, finish).
 *
 * Deliberately flat — you can read it top to bottom. Systems live in
 * `src/systems` so this file stays about *rules*, not plumbing.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;

  private finished = false;
  private dying = false;
  private tuning?: TuningPanel;
  /** Last-seen platform positions, so we can compute their per-frame motion. */
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();
  private respawnPoint = { x: 0, y: 0 };
  private snowballAmmo = 0;
  private snowballReadyAt = 0;
  private dashReadyAt = 0;
  private gatesById = new Map<string, IceGate>();
  private bossEventUnsubscribe?: () => void;
  private wasGrounded = false;

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    save.unlockSkills(def.requiredSkills ?? []);
    this.finished = false;
    this.dying = false;
    this.wasGrounded = false;
    this.platformPrev.clear();
    this.gatesById.clear();
    this.snowballAmmo = save.hasSkill('snowball') ? WINTER.snowballInitialAmmo : 0;
    this.snowballReadyAt = 0;
    this.dashReadyAt = 0;
    gameState.startLevel(def.id);
    input.clearTransient();

    this.physics.world.gravity.y = TUNING.gravity;

    const theme = resolveTheme(def.theme);
    createBackground(this, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
      checkpoints: this.physics.add.staticGroup(),
      shrines: this.physics.add.staticGroup(),
      fallingHazards: this.physics.add.group({ allowGravity: false }),
      projectiles: this.physics.add.group({ allowGravity: false }),
      ammo: this.physics.add.staticGroup(),
      gates: this.physics.add.group({ allowGravity: false }),
      switches: this.physics.add.staticGroup(),
      breakables: this.physics.add.group({ allowGravity: false }),
    };

    this.level = new LevelManager(this, def);
    this.level.build();
    for (const object of this.groups.gates.getChildren()) {
      const gate = object as IceGate;
      this.gatesById.set(gate.gateId, gate);
    }

    const spawn = this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    this.respawnPoint = data.respawnPoint ?? spawn;
    this.player = createPlayer(this, spawn.x, spawn.y);
    this.player.setPosition(this.respawnPoint.x, this.respawnPoint.y);
    this.restoreCheckpointVisual();
    this.bossEventUnsubscribe?.();
    this.bossEventUnsubscribe = bus.on('boss:defeated', () => {
      for (const [id, gate] of this.gatesById) {
        if (id.startsWith('boss-')) gate.open();
      }
      bus.emit('toast', { text: 'The Frost Golem shatters. The keep is open!' });
    });

    this.setupCamera();
    this.setupCollisions();

    // HUD is a parallel scene so it never scrolls or fades with the camera.
    this.scene.launch(SCENES.HUD, { levelId: def.id });
    this.scene.bringToTop(SCENES.HUD);
    bus.emit('ammo:changed', { ammo: this.snowballAmmo });
    const boss = this.groups.enemies.getChildren().find((enemy) => enemy instanceof FrostGolem);
    if (boss instanceof FrostGolem) {
      bus.emit('boss:health', {
        current: boss.health,
        max: WINTER.frostGolemMaxHealth,
        phase: boss.phase,
      });
    }

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
    });

    this.bindKeys();

    this.events.once('shutdown', () => {
      this.bossEventUnsubscribe?.();
      this.bossEventUnsubscribe = undefined;
      this.scene.stop(SCENES.HUD);
      this.tuning?.destroy();
      this.tuning = undefined;
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    // Live-tunable gravity.
    this.physics.world.gravity.y = TUNING.gravity;
    gameState.addTime(delta);

    if (this.finished || this.dying) return;

    this.handleSkills(time);
    this.player.update(time, delta);
    const grounded = this.player.body.blocked.down;
    if (grounded && !this.wasGrounded) {
      this.burst(this.player.x, this.player.body.bottom, 0xd9f3ff, 5);
      playSynthTone(150, 45);
    }
    this.wasGrounded = grounded;
    this.carryRiders();

    if (this.player.y > this.level.heightPx + 120) this.killPlayer();
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setDeadzone(150, 90);
    cam.fadeIn(220, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    this.physics.add.collider(this.player, this.level.oneways);
    this.physics.add.collider(this.player, this.groups.platforms);
    this.physics.add.collider(this.player, this.groups.gates);
    this.physics.add.collider(this.player, this.groups.breakables);

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.gates);
    this.physics.add.collider(this.groups.enemies, this.groups.breakables);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);
    this.physics.add.collider(this.groups.fallingHazards, this.level.solids, (_hazard, object) => {
      (_hazard as IcicleHazard).destroy();
    });
    this.physics.add.collider(this.groups.fallingHazards, this.level.oneways, (_hazard, object) => {
      (_hazard as IcicleHazard).destroy();
    });
    this.physics.add.collider(this.groups.projectiles, this.level.solids, (projectile) => {
      (projectile as Snowball).destroy();
    });
    this.physics.add.collider(this.groups.projectiles, this.level.oneways, (projectile) => {
      (projectile as Snowball).destroy();
    });
    this.physics.add.collider(this.groups.projectiles, this.groups.gates, (projectile) => {
      (projectile as Snowball).destroy();
    });

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      this.damagePlayer(this.player.x);
    });

    this.physics.add.overlap(this.player, this.groups.fallingHazards, (_player, object) => {
      const icicle = object as IcicleHazard;
      if (!(icicle instanceof IcicleHazard) || icicle.isFalling) {
        this.damagePlayer(icicle.x);
        icicle.destroy();
      }
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });

    this.physics.add.overlap(this.player, this.groups.checkpoints, (_p, object) => {
      this.activateCheckpoint(object as Checkpoint);
    });

    this.physics.add.overlap(this.player, this.groups.shrines, (_p, object) => {
      this.activateShrine(object as SkillShrine);
    });

    this.physics.add.overlap(this.player, this.groups.ammo, (_p, object) => {
      this.collectAmmo(object as AmmoPickup);
    });

    this.physics.add.overlap(this.groups.projectiles, this.groups.enemies, (projectile, enemy) => {
      const snowball = projectile as Snowball;
      const target = enemy as Enemy;
      if (!target.alive) return;
      target.receiveSnowball();
      this.burst(snowball.x, snowball.y, 0xb7f0ff, 7);
      snowball.destroy();
    });

    this.physics.add.overlap(this.groups.projectiles, this.groups.breakables, (projectile, block) => {
      const snowball = projectile as Snowball;
      (block as IceBlock).break();
      this.burst(snowball.x, snowball.y, 0xb7f0ff, 10);
      snowball.destroy();
    });

    this.physics.add.overlap(this.player, this.groups.switches, (_player, object) => {
      this.activateSwitch(object as IceSwitch);
    });

    this.physics.add.overlap(this.player, this.groups.npcs, (_p, object) => {
      (object as Npc).talk(this.time.now);
    });

    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => {
        this.completeLevel();
      });
    }
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.input.keyboard?.on('keydown-R', () => {
      if (!this.finished) this.scene.restart({ levelId: this.levelDef.id });
    });
    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
    });
  }

  /* ------------------------------------------------------- interaction */

  private handleCoin(coin: Coin): void {
    if (coin instanceof Shard) {
      if (coin.collected || gameState.hasCollectedShard(coin.shardId)) return;
      if (!coin.collect()) return;
      gameState.collectShard(coin.shardId);
      playSynthTone(1120, 90);
      this.burst(coin.x, coin.y, 0x7ef2d0, 8);
      return;
    }
    if (!coin.collect()) return;
    gameState.addCoin();
    playSynthTone(930, 90);
    this.burst(coin.x, coin.y, 0xffd166, 6);
  }

  private handleEnemy(enemy: Enemy): void {
    if (!enemy.alive) return;

    const player = this.player;
    const stomping = player.body.velocity.y > 40 && player.body.bottom <= enemy.body.top + 18;

    if (enemy instanceof FrostGolem) {
      if (stomping) player.bounce();
      else this.damagePlayer(enemy.x);
      return;
    }

    if (stomping) {
      enemy.kill();
      player.bounce();
      gameState.addScore(enemy.points);
      this.burst(enemy.x, enemy.y, 0x9a6cff, 8);
      this.cameras.main.shake(70, 0.0035);
      return;
    }

    this.damagePlayer(enemy.x);
  }

  private damagePlayer(fromX: number): void {
    if (!this.player.hurt(fromX, this.time.now)) return;
    this.burst(this.player.x, this.player.y, 0xff6b6b, 5);
    playSynthTone(160, 130);
    this.cameras.main.shake(100, 0.006);
    if (!gameState.loseLife()) this.gameOver();
  }

  private handleSpring(spring: Spring): void {
    const player = this.player;
    // Only launch when not already travelling upward: avoids re-triggering.
    if (player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    player.springBounce();
    this.burst(spring.x, spring.y - 8, 0xff8ba5, 6);
  }

  private handleSkills(time: number): void {
    if (input.consumeSnowball() && save.hasSkill('snowball')) this.throwSnowball(time);
    if (
      input.consumeDash() &&
      save.hasSkill('iceDash') &&
      time >= this.dashReadyAt &&
      this.player.startIceDash(time)
    ) {
      this.dashReadyAt = time + WINTER.iceDashCooldownMs;
      playSynthTone(260, 100);
      this.burst(this.player.x, this.player.y, 0x9beaff, 5);
    }
  }

  private throwSnowball(time: number): void {
    if (this.snowballAmmo <= 0 || time < this.snowballReadyAt) return;
    this.snowballAmmo -= 1;
    this.snowballReadyAt = time + WINTER.snowballCooldownMs;
    new Snowball(
      this,
      this.player.x + this.player.direction * 18,
      this.player.y - 2,
      this.player.direction,
    );
    playSynthTone(560, 90);
    bus.emit('ammo:changed', { ammo: this.snowballAmmo });
  }

  private collectAmmo(pickup: AmmoPickup): void {
    if (this.snowballAmmo >= WINTER.snowballMaxAmmo) return;
    pickup.body.enable = false;
    pickup.destroy();
    this.snowballAmmo = Math.min(WINTER.snowballMaxAmmo, this.snowballAmmo + 3);
    playSynthTone(980, 100);
    bus.emit('ammo:changed', { ammo: this.snowballAmmo });
    this.burst(pickup.x, pickup.y, 0xb7f0ff, 7);
  }

  private activateSwitch(toggle: IceSwitch): void {
    if (toggle.activated) return;
    const gate = this.gatesById.get(toggle.gateId);
    if (!gate) {
      console.warn(`[level] Switch references missing gate "${toggle.gateId}".`);
      return;
    }
    toggle.activate();
    gate.open();
    playSynthTone(780, 160);
    this.burst(toggle.x, toggle.y, 0x7ef2d0, 10);
    bus.emit('toast', { text: 'Ice gate opened!' });
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(): void {
    if (this.dying || this.finished) return;
    this.dying = true;

    this.player.kill();
    playSynthTone(95, 220);
    const alive = gameState.loseLife();
    this.cameras.main.shake(140, 0.009);

    this.time.delayedCall(780, () => {
      if (alive) {
        this.scene.restart({
          levelId: this.levelDef.id,
          respawnPoint: this.respawnPoint,
        });
      } else {
        this.gameOver();
      }
    });
  }

  private activateCheckpoint(checkpoint: Checkpoint): void {
    if (checkpoint.activated) return;
    checkpoint.activate();
    this.respawnPoint = { x: checkpoint.x, y: checkpoint.y };
    playSynthTone(740);
    this.burst(checkpoint.x, checkpoint.y, 0x8ac6ff, 8);
    bus.emit('toast', { text: 'Checkpoint reached!' });
  }

  private activateShrine(shrine: SkillShrine): void {
    if (shrine.activated) return;
    shrine.activate();
    this.respawnPoint = { x: shrine.x, y: shrine.y };
    const newlyUnlocked = save.unlockSkill(shrine.skill);
    playSynthTone(newlyUnlocked ? 880 : 740, newlyUnlocked ? 180 : 120);
    this.burst(shrine.x, shrine.y, 0x7ef2d0, 12);
    if (newlyUnlocked) {
      bus.emit('skills:changed', { skills: save.snapshot.unlockedSkills });
      bus.emit('toast', { text: `${shrine.label} unlocked!` });
    } else {
      bus.emit('toast', { text: 'Checkpoint reached!' });
    }
  }

  private restoreCheckpointVisual(): void {
    for (const object of this.groups.checkpoints.getChildren()) {
      const checkpoint = object as Checkpoint;
      if (this.isRespawnPoint(checkpoint.x, checkpoint.y)) checkpoint.activate();
    }
    for (const object of this.groups.shrines.getChildren()) {
      const shrine = object as SkillShrine;
      if (this.isRespawnPoint(shrine.x, shrine.y)) shrine.activate();
    }
  }

  private isRespawnPoint(x: number, y: number): boolean {
    return Math.abs(x - this.respawnPoint.x) < 1 && Math.abs(y - this.respawnPoint.y) < 1;
  }

  private gameOver(): void {
    if (this.finished) return;
    this.time.delayedCall(120, () => this.finishRun('gameover'));
  }

  private completeLevel(): void {
    if (this.finished || this.dying) return;
    this.finished = true;

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;

    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.score,
    });

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.score,
      lives: gameState.lives,
    });

    this.burst(this.player.x, this.player.y - 24, 0x7ef2d0, 18);
    this.cameras.main.flash(180, 255, 255, 255);

    this.time.delayedCall(550, () => this.finishRun('complete'));
  }

  private finishRun(outcome: RunResult['outcome']): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
      timeMs: gameState.levelElapsedMs,
      shards: gameState.levelShards,
      deaths: gameState.levelDeaths,
    };

    this.scene.stop(SCENES.HUD);
    this.scene.start(SCENES.RESULT, result);
  }

  private pauseGame(): void {
    if (this.finished || this.dying) return;
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* -------------------------------------------------------- platform ride */

  /**
   * Carry whoever stands on a moving platform by its per-frame motion.
   *
   * We cannot use `platform.body.deltaX()` here: Arcade resets its delta after
   * the physics step, so by the time the scene's `update` runs it is always 0.
   * Instead we remember where each platform was last frame and move the rider
   * by the difference.
   */
  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      if (!body.blocked.down) continue;
      if (Math.abs(body.bottom - platformBody.top) > 8) continue;
      if (body.right <= platformBody.left || body.left >= platformBody.right) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  private burst(x: number, y: number, tint: number, quantity: number): void {
    const emitter = this.add.particles(x, y, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(quantity);
    this.time.delayedCall(700, () => emitter.destroy());
  }
}
