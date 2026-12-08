import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { Button } from '@/ui/Button';
import { input } from '@/systems/InputManager';
import type { HowToPlayScene } from '@/scenes/HowToPlayScene';

/** Pause overlay. Runs above the frozen game scene. */
export class PauseScene extends Phaser.Scene {
  private levelId = '1-1';

  constructor() {
    super(SCENES.PAUSE);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? '1-1';
    input.clearTransient();

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05080d, 0.72)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay - 1);

    this.add
      .text(GAME.WIDTH / 2, 132, 'PAUSED', {
        fontFamily: GAME.FONT,
        fontSize: '52px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0b1220',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    new Button(this, GAME.WIDTH / 2, 232, 'Resume', {
      primary: true,
      onClick: () => this.resume(),
    });
    new Button(this, GAME.WIDTH / 2, 292, 'Restart level', { onClick: () => this.restart() });
    new Button(this, GAME.WIDTH / 2, 352, 'Quit to level select', { onClick: () => this.quit() });
    new Button(this, GAME.WIDTH / 2, 412, 'How to Play  (H)', {
      onClick: () => this.openHowToPlay(),
    });

    this.add
      .text(GAME.WIDTH / 2, 466, 'ESC / P  resume      R  restart      Q  quit', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#c9d6e8',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ESC', () => {
      if (this.isHowToPlayOpen()) this.getGuide().close();
      else this.resume();
    });
    this.input.keyboard?.on('keydown-P', () => {
      if (!this.isHowToPlayOpen()) this.resume();
    });
    this.input.keyboard?.on('keydown-R', () => {
      if (!this.isHowToPlayOpen()) this.restart();
    });
    this.input.keyboard?.on('keydown-Q', () => {
      if (!this.isHowToPlayOpen()) this.quit();
    });
    this.input.keyboard?.on('keydown-H', () => {
      if (!this.isHowToPlayOpen()) this.openHowToPlay();
    });
  }

  private resume(): void {
    this.scene.resume(SCENES.GAME);
    this.scene.stop();
  }

  private restart(): void {
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.GAME, { levelId: this.levelId });
  }

  private quit(): void {
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.LEVEL_SELECT);
  }

  private openHowToPlay(): void {
    this.scene.launch(SCENES.HOW_TO_PLAY, { parentScene: SCENES.PAUSE });
  }

  private isHowToPlayOpen(): boolean {
    return this.scene.isActive(SCENES.HOW_TO_PLAY);
  }

  private getGuide(): HowToPlayScene {
    return this.scene.get(SCENES.HOW_TO_PLAY) as HowToPlayScene;
  }
}
