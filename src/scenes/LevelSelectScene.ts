import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { WORLDS, type World } from '@/levels/worlds';
import { save } from '@/systems/SaveManager';
import { gameState } from '@/systems/GameState';
import type { LevelDef } from '@/types';
import { Button } from '@/ui/Button';
import type { HowToPlayScene } from '@/scenes/HowToPlayScene';

interface Card {
  level: LevelDef;
  container: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Rectangle;
  locked: boolean;
}

/**
 * Level select. Shows every level in the world, greys out locked ones, and
 * starts the chosen level. Progression is read from the save file.
 */
export class LevelSelectScene extends Phaser.Scene {
  private cards: Card[] = [];
  private selected = 0;

  constructor() {
    super(SCENES.LEVEL_SELECT);
  }

  create(): void {
    const theme = resolveTheme('winter');
    createBackground(this, theme, GAME.WIDTH);

    this.add
      .rectangle(GAME.WIDTH / 2, 82, 560, 92, 0x102338, 0.52)
      .setStrokeStyle(1, 0xd9f3ff, 0.18);
    this.add.rectangle(GAME.WIDTH / 2, GAME.HEIGHT - 30, GAME.WIDTH, 60, 0x102338, 0.78);

    this.add
      .text(GAME.WIDTH / 2, 64, 'Choose a Level', {
        fontFamily: GAME.FONT,
        fontSize: '42px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1b2430',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME.WIDTH / 2, 106, 'Beat a level to unlock the next one', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#e6f0ff',
      })
      .setOrigin(0.5);

    let worldIndex = 0;
    for (const world of WORLDS) {
      const rowY = 138 + worldIndex * 186;
      this.add
        .rectangle(GAME.WIDTH / 2, rowY, 190, 26, 0x102338, 0.78)
        .setStrokeStyle(1, 0xd9f3ff, 0.25);
      this.add
        .text(GAME.WIDTH / 2, rowY, world.name, {
          fontFamily: GAME.MONO,
          fontSize: '15px',
          color: '#fff0bd',
        })
        .setOrigin(0.5);

      world.levels.forEach((level, localIndex) => {
        this.createCard(world, level, localIndex, rowY + 82);
      });
      worldIndex += 1;
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 58,
        '← → select   ENTER play   1-9 quick play   U unlock all   ESC back',
        { fontFamily: GAME.MONO, fontSize: '14px', color: '#eaf3ff' },
      )
      .setOrigin(0.5);

    new Button(this, GAME.WIDTH / 2, GAME.HEIGHT - 24, 'How to Play  (H)', {
      width: 210,
      height: 36,
      onClick: () => this.openHowToPlay(),
    });

    this.select(0);

    this.input.keyboard?.on('keydown-LEFT', () => {
      if (!this.isHowToPlayOpen()) this.move(-1);
    });
    this.input.keyboard?.on('keydown-RIGHT', () => {
      if (!this.isHowToPlayOpen()) this.move(1);
    });
    this.input.keyboard?.on('keydown-ENTER', () => {
      if (!this.isHowToPlayOpen()) this.startSelected();
    });
    this.input.keyboard?.on('keydown-SPACE', () => {
      if (!this.isHowToPlayOpen()) this.startSelected();
    });
    this.input.keyboard?.on('keydown-U', () => {
      if (this.isHowToPlayOpen()) return;
      save.unlockAll(WORLDS.flatMap((w) => w.levels.map((l) => l.id)));
      this.scene.restart();
    });
    this.input.keyboard?.on('keydown-ESC', () => {
      if (this.isHowToPlayOpen()) this.getGuide().close();
      else this.scene.start(SCENES.TITLE);
    });
    this.input.keyboard?.on('keydown-H', () => {
      if (!this.isHowToPlayOpen()) this.openHowToPlay();
    });
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (this.isHowToPlayOpen()) return;
      const match = /^Digit([1-9])$/.exec(event.code);
      if (!match) return;
      const index = Number(match[1]) - 1;
      if (index < this.cards.length) {
        this.select(index);
        this.startSelected();
      }
    });
  }

  private createCard(world: World, level: LevelDef, localIndex: number, y: number): void {
    const unlocked = save.isUnlocked(level.id);
    const width = 230;
    const height = 128;
    const gap = 34;
    const total = world.levels.length * width + (world.levels.length - 1) * gap;
    const x = GAME.WIDTH / 2 - total / 2 + width / 2 + localIndex * (width + gap);

    const frame = this.add.rectangle(0, 0, width, height, 0x16202e, 0.92).setOrigin(0.5);
    frame.setStrokeStyle(2, 0xffffff, 0.2);

    const number = this.add
      .text(0, -height / 2 + 5, level.id, {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#9fb4cc',
      })
      .setOrigin(0.5, 0);

    const name = this.add
      .text(0, -14, level.name, {
        fontFamily: GAME.FONT,
        fontSize: '22px',
        color: unlocked ? '#ffffff' : '#7d8ea6',
        align: 'center',
        wordWrap: { width: width - 30 },
      })
      .setOrigin(0.5);

    const best = save.bestFor(level.id);
    const stats = this.add
      .text(0, 24, best ? `best  ${best.coins} coins  ·  ${best.score} pts` : 'not played yet', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#b9c9dd',
        align: 'center',
      })
      .setOrigin(0.5);

    const badge = this.add
      .text(0, height / 2 - 12, unlocked ? 'PLAY' : 'LOCKED', {
        fontFamily: GAME.FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: unlocked ? '#7ef2d0' : '#c98a8a',
      })
      .setOrigin(0.5);

    const container = this.add.container(x, y, [frame, number, name, stats, badge]);
    container.setSize(width, height);
    container.setInteractive({ useHandCursor: true });

    const cardIndex = this.cards.length;
    container.on('pointerover', () => this.select(cardIndex));
    container.on('pointerdown', () => {
      this.select(cardIndex);
      this.startSelected();
    });

    this.cards.push({ level, container, frame, locked: !unlocked });
  }

  private select(index: number): void {
    if (this.cards.length === 0) return;
    this.selected = (index + this.cards.length) % this.cards.length;
    this.cards.forEach((card, i) => {
      const active = i === this.selected;
      card.frame.setStrokeStyle(active ? 3 : 2, active ? 0xffd166 : 0xffffff, active ? 0.95 : 0.2);
      card.frame.setFillStyle(active ? 0x1f2d40 : 0x16202e, 0.94);
    });
  }

  private move(delta: number): void {
    this.select(this.selected + delta);
  }

  private openHowToPlay(): void {
    this.scene.launch(SCENES.HOW_TO_PLAY, { parentScene: SCENES.LEVEL_SELECT });
  }

  private isHowToPlayOpen(): boolean {
    return this.scene.isActive(SCENES.HOW_TO_PLAY);
  }

  private getGuide(): HowToPlayScene {
    return this.scene.get(SCENES.HOW_TO_PLAY) as HowToPlayScene;
  }

  private startSelected(): void {
    const card = this.cards[this.selected];
    if (!card) return;

    if (card.locked) {
      this.cameras.main.shake(120, 0.004);
      return;
    }

    gameState.startRun(card.level.id);
    this.scene.start(SCENES.GAME, { levelId: card.level.id });
  }
}
