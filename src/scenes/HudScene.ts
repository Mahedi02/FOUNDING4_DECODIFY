import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { save } from '@/systems/SaveManager';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { TouchControls } from '@/ui/TouchControls';

/**
 * Heads-up display, running as a parallel scene above the game.
 *
 * It listens to the event bus rather than reaching into GameScene. That keeps
 * the HUD replaceable: delete this file and the game still runs.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private skillsText!: Phaser.GameObjects.Text;
  private ammoText!: Phaser.GameObjects.Text;
  private bossText?: Phaser.GameObjects.Text;
  private shardsText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private deathsText!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 54, 0x0b1220, 0.5)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add.image(30, 27, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(48, 27, '', { fontFamily: GAME.FONT, fontSize: '18px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(136, 27, '', { fontFamily: GAME.MONO, fontSize: '14px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH / 2, 4, level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '14px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.livesText = this.add
      .text(GAME.WIDTH - 62, 27, '', { fontFamily: GAME.FONT, fontSize: '20px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.skillsText = this.add
      .text(GAME.WIDTH - 118, 27, '', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#b7f0ff',
      })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.ammoText = this.add
      .text(254, 27, '', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#b7f0ff',
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.shardsText = this.add
      .text(322, 27, '', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#b7f0ff',
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.timerText = this.add
      .text(418, 27, '', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#dbe7ff',
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.deathsText = this.add
      .text(548, 27, '', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#ffb4b4',
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH - 24, 27, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    if (level?.objects?.some((object) => object.type === 'enemy.frostGolem')) {
      this.bossText = this.add
        .text(GAME.WIDTH / 2, 64, '', {
          fontFamily: GAME.MONO,
          fontSize: '14px',
          color: '#d9f3ff',
          backgroundColor: '#0b1220dd',
          padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5, 0)
        .setDepth(DEPTH.hud);
    }

    this.toast = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 74, '', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#ffffff',
        backgroundColor: '#0b1220cc',
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: 620 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.refreshStats();

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('skills:changed', () => this.refreshStats()),
      bus.on('ammo:changed', ({ ammo }) => this.ammoText.setText(`❄ ${ammo}`)),
      bus.on('boss:health', ({ current, max, phase }) => {
        this.bossText?.setText(`FROST GOLEM  ${'♥'.repeat(current)}${'♡'.repeat(max - current)}  PHASE ${phase}`);
      }),
      bus.on('shards:changed', ({ shards, levelShards }) =>
        this.shardsText.setText(`✦ ${levelShards}  RUN ${shards}`),
      ),
      bus.on('timer:changed', ({ elapsedMs }) =>
        this.timerText.setText(`TIME ${this.formatTime(elapsedMs)}`),
      ),
      bus.on('deaths:changed', ({ levelDeaths }) => this.deathsText.setText(`FALLS ${levelDeaths}`)),
      bus.on('toast', ({ text }) => this.showToast(text)),
    );

    if (level?.hint) {
      this.time.delayedCall(400, () => this.showToast(level.hint ?? ''));
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      this.touch = new TouchControls(this);
    }

    this.events.once('shutdown', () => {
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`SCORE ${gameState.score}`);
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, 3 - gameState.lives));
    this.livesText.setText(filled + empty);
    this.shardsText.setText(`✦ ${gameState.levelShards}  RUN ${gameState.shards}`);
    this.timerText.setText(`TIME ${this.formatTime(gameState.levelElapsedMs)}`);
    this.deathsText.setText(`FALLS ${gameState.levelDeaths}`);
    const skillIcons = save.snapshot.unlockedSkills
      .map((skill) => (skill === 'snowball' ? '❄' : '»'))
      .join(' ');
    this.skillsText.setText(skillIcons ? `SKILLS ${skillIcons}` : '');
  }

  private formatTime(timeMs: number): string {
    const totalSeconds = Math.floor(timeMs / 1000);
    const minutes = Math.floor(totalSeconds / 60)
      .toString()
      .padStart(2, '0');
    const seconds = (totalSeconds % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  private showToast(text: string): void {
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.time.delayedCall(4200, () => {
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 400 });
        });
      },
    });
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
