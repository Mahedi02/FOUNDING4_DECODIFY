import Phaser from 'phaser';
import { WINTER } from '@/config/winter';
import { bus } from '@/core/EventBus';
import { Enemy } from '@/entities/Enemy';
import { playSynthTone } from '@/core/sfx';
import { BossShockwave } from '@/entities/BossShockwave';
import { IcicleHazard } from '@/entities/IcicleHazard';
import type { GameScene } from '@/scenes/GameScene';
import { chooseBossAttack, type BossAttack } from './bossAttacks';

type BossState = 'idle' | 'telegraph' | 'attack' | 'recover' | 'phasePause' | 'defeated';

const ATTACK_WEIGHTS: Record<number, readonly { attack: BossAttack; weight: number }[]> = {
  1: [{ attack: 'charge', weight: 1 }],
  2: [
    { attack: 'charge', weight: 3 },
    { attack: 'icicleRain', weight: 2 },
  ],
  3: [
    { attack: 'charge', weight: 2 },
    { attack: 'icicleRain', weight: 2 },
    { attack: 'groundSlam', weight: 3 },
  ],
};

export class FrostGolem extends Enemy {
  health: number = WINTER.frostGolemMaxHealth;
  phase = 1;
  private aiState: BossState = 'idle';
  private stateUntil = 0;
  private attack: BossAttack = 'charge';
  private attackDir = -1;
  private recentAttacks: BossAttack[] = [];
  private warning: Phaser.GameObjects.Text;
  private bossTint = 0x7bb6d7;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'walker', 0);
    this.setScale(1.65);
    this.setTint(this.bossTint);
    this.body.setSize(25, 26);
    this.body.setOffset(3, 6);
    this.body.setCollideWorldBounds(true);
    this.body.setAllowGravity(true);
    this.points = 1500;
    this.warning = scene.add
      .text(x, y - 40, '', {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffe9a8',
        backgroundColor: '#14283acc',
        padding: { x: 5, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(this.depth + 1)
      .setVisible(false);
    this.once('destroy', () => this.warning.destroy());
    scene.groups.enemies.add(this);
    bus.emit('boss:health', {
      current: this.health,
      max: WINTER.frostGolemMaxHealth,
      phase: this.phase,
    });
  }

  protected tick(time: number, _delta: number): void {
    if (this.aiState === 'defeated') return;
    this.warning.setPosition(this.x, this.y - 42);

    if (this.aiState === 'idle') {
      this.setVelocityX(0);
      if (time >= this.stateUntil) this.beginTelegraph(time);
      return;
    }

    if (this.aiState === 'telegraph' && time >= this.stateUntil) {
      this.warning.setVisible(false);
      this.aiState = 'attack';
      this.executeAttack(time);
      return;
    }

    if (this.aiState === 'attack') {
      if (this.attack === 'charge' && (this.body.blocked.left || this.body.blocked.right)) {
        this.endAttack(time, true);
      } else if (time >= this.stateUntil) {
        this.endAttack(time, this.attack === 'charge');
      }
      return;
    }

    if (this.aiState === 'recover') {
      this.setVelocityX(0);
      if (time >= this.stateUntil) {
        this.aiState = 'idle';
        this.setTint(this.bossTint);
        this.stateUntil = time + (this.phase === 3 ? 250 : 500);
      }
      return;
    }

    if (this.aiState === 'phasePause' && time >= this.stateUntil) {
      this.aiState = 'idle';
      this.stateUntil = time + 250;
    }
  }

  override receiveSnowball(): void {
    if (!this.alive || this.aiState === 'defeated') return;
    this.damage();
    if (this.health === 0) return;
    if (this.aiState !== 'phasePause' && this.health > 0) {
      this.aiState = 'recover';
      this.stateUntil = this.scene.time.now + WINTER.bossPhasePauseMs;
    }
    this.setVelocity(0, 0);
    this.setTint(0xd9f3ff);
    this.scene.cameras.main.flash(90, 245, 252, 255);
    this.scene.cameras.main.shake(100, 0.004);
  }

  private beginTelegraph(time: number): void {
    const weights = ATTACK_WEIGHTS[this.phase] ?? ATTACK_WEIGHTS[1]!;
    this.attack = chooseBossAttack(weights, this.recentAttacks, Math.random());
    this.recentAttacks.push(this.attack);
    if (this.recentAttacks.length > 3) this.recentAttacks.shift();
    this.aiState = 'telegraph';
    this.stateUntil = time + WINTER.frostGolemTelegraphMs;
    this.attackDir = (this.scene as GameScene).player.x < this.x ? -1 : 1;
    const label =
      this.attack === 'charge'
        ? 'CHARGE!'
        : this.attack === 'icicleRain'
          ? 'ICICLE RAIN!'
          : 'GROUND SLAM!';
    this.warning.setText(label).setVisible(true);
    this.setTint(0xffe59a);
    playSynthTone(this.attack === 'charge' ? 220 : this.attack === 'icicleRain' ? 660 : 120, 180);
  }

  private executeAttack(time: number): void {
    const scene = this.scene as GameScene;
    if (this.attack === 'charge') {
      this.setVelocityX(this.attackDir * WINTER.frostGolemChargeSpeed);
      this.setFlipX(this.attackDir > 0);
      this.stateUntil = time + 1500;
    } else if (this.attack === 'icicleRain') {
      const target = scene.player.x;
      const arenaY = scene.level.tileToWorld(0, 10).y;
      new IcicleHazard(scene, target, arenaY, 0);
      new IcicleHazard(scene, Math.max(48, target - 128), arenaY, 350);
      new IcicleHazard(scene, Math.min(scene.level.widthPx - 48, target + 128), arenaY, 700);
      this.stateUntil = time + 900;
    } else {
      this.setVelocityX(0);
      new BossShockwave(scene, this.x - 24, this.body.bottom - 8, -1);
      new BossShockwave(scene, this.x + 24, this.body.bottom - 8, 1);
      this.scene.cameras.main.shake(150, 0.007);
      this.stateUntil = time + 600;
    }
  }

  private endAttack(time: number, stunned: boolean): void {
    this.aiState = 'recover';
    this.stateUntil = time + (stunned ? WINTER.frostGolemRecoverMs : 350);
    this.setVelocityX(0);
    if (stunned) {
      this.setTint(0x9beaff);
      this.damage();
    } else {
      this.setTint(0x9fc8dd);
    }
  }

  private damage(): void {
    this.health = Math.max(0, this.health - 1);
    playSynthTone(1040, 180);
    const nextPhase = Math.floor((WINTER.frostGolemMaxHealth - this.health) / 3) + 1;
    if (nextPhase !== this.phase && this.health > 0) {
      this.phase = nextPhase;
      this.bossTint = this.phase === 2 ? 0x699ec4 : 0x487799;
      this.setTint(0xffffff);
      this.scene.time.delayedCall(WINTER.bossPhasePauseMs, () => {
        if (this.active && this.aiState !== 'defeated') this.setTint(this.bossTint);
      });
      this.aiState = 'phasePause';
      this.stateUntil = this.scene.time.now + WINTER.bossPhasePauseMs;
      this.scene.cameras.main.flash(180, 218, 243, 255);
    }
    bus.emit('boss:health', {
      current: this.health,
      max: WINTER.frostGolemMaxHealth,
      phase: this.phase,
    });
    if (this.health === 0) this.defeat();
  }

  private defeat(): void {
    if (this.aiState === 'defeated') return;
    this.aiState = 'defeated';
    this.alive = false;
    this.body.enable = false;
    this.scene.cameras.main.flash(260, 255, 255, 255);
    this.scene.cameras.main.shake(250, 0.01);
    const emitter = this.scene.add.particles(this.x, this.y, 'particle', {
      speed: { min: 100, max: 320 },
      lifespan: 650,
      gravityY: 400,
      scale: { start: 1.5, end: 0 },
      tint: [0xb7f0ff, 0xffffff, 0x8ac6ff],
      emitting: false,
    });
    emitter.explode(28);
    emitter.once(Phaser.GameObjects.Particles.Events.COMPLETE, () => emitter.destroy());
    bus.emit('boss:defeated', {});
    this.destroy();
  }
}
