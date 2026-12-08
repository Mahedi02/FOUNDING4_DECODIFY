import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { Button } from '@/ui/Button';

interface HelpPage {
  title: string;
  columns: [string, string];
}

const PAGES: HelpPage[] = [
  {
    title: 'Move, explore, and finish',
    columns: [
      [
        'CONTROLS',
        'Move    A / D  or  ← / →',
        'Jump    Space / W / Z / ↑',
        'Pause   Esc / P  or pause icon',
        'Restart R  (level entrance)',
        '',
        'TOUCH',
        'On-screen move and jump controls',
        'appear automatically on touch devices.',
        '',
        'GOAL',
        'Reach the glowing exit in each stage.',
        'Beat a stage to unlock the next one.',
      ].join('\n'),
      [
        'SURVIVE & SCORE',
        'You start with three lives. Hazards',
        'and enemies cost a life; falling off',
        'the level also respawns you.',
        '',
        'Stomp ordinary enemies from above.',
        'Coins add 10 points; shards add 50.',
        'Results show time, shards, deaths,',
        'coins, score, and a death-based rating.',
        '',
        'Checkpoints save your respawn spot.',
        'Restart (R) returns to the entrance.',
      ].join('\n'),
    ],
  },
  {
    title: 'Skills, enemies, and hazards',
    columns: [
      [
        'SKILLS',
        'Skill shrines unlock abilities and',
        'also act as checkpoints. Unlocks',
        'persist across levels and reloads.',
        '',
        'Snowball  X',
        'Throw a limited-ammo snowball to',
        'freeze enemies or break ice blocks.',
        'Collect ❄ ammo pickups to restock.',
        '',
        'Ice Dash  Shift',
        'Burst quickly through danger. It has',
        'a cooldown and one use per airtime.',
      ].join('\n'),
      [
        'READ THE DANGER',
        'Frost Stalkers telegraph before they',
        'charge. Stomp or freeze them.',
        '',
        'Chillwings warn before diving. Avoid',
        'their path or stomp/freeze them.',
        '',
        'Icicles show a warning marker before',
        'falling. Move away from the marked',
        'spot until the impact is over.',
        '',
        'The Frost Golem has 9 health and 3',
        'phases. Dodge its warned attacks;',
        'snowballs hurt it and can stun it.',
        'Defeat it to open the keep gates.',
      ].join('\n'),
    ],
  },
  {
    title: 'World features and menus',
    columns: [
      [
        'EXPLORE',
        'Ice tiles are slippery: allow more',
        'room to stop and time your jumps.',
        '',
        'Hit a switch to open the gate with',
        'the same gate ID. Snowballs break',
        'marked ice blocks.',
        '',
        'Springs launch you upward. Moving',
        'platforms carry you across gaps.',
        'Touch an NPC to read their dialogue.',
        '',
        'Collect each shard once per run;',
        'restarting the same stage will not',
        'let you collect it again.',
      ].join('\n'),
      [
        'MENUS & EXTRAS',
        'Level Select: arrows choose, Enter',
        'plays, number keys quick-play, Esc',
        'returns to title. Locked stages open',
        'as you progress; U unlocks all for',
        'judges and testing.',
        '',
        'Pause: Esc/P resumes, R restarts,',
        'Q returns to Level Select.',
        '',
        'Press ~ during play for the physics',
        'tuning panel. Title-screen R twice',
        'erases saved progress.',
        '',
        'Fully playable offline; no runtime AI.',
      ].join('\n'),
    ],
  },
];

/** Multi-page in-game guide, shown above the scene that opened it. */
export class HowToPlayScene extends Phaser.Scene {
  private pageIndex = 0;
  private parentScene?: string;
  private titleText!: Phaser.GameObjects.Text;
  private contentTexts: Phaser.GameObjects.Text[] = [];
  private pageText!: Phaser.GameObjects.Text;
  private previousButton?: Button;
  private nextButton?: Button;

  constructor() {
    super(SCENES.HOW_TO_PLAY);
  }

  create(data: { parentScene?: string } = {}): void {
    this.parentScene = data.parentScene;
    createBackground(this, resolveTheme('winter'), GAME.WIDTH);
    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x07111f, 0.82)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay - 1)
      .setInteractive();
    this.add
      .rectangle(GAME.WIDTH / 2, GAME.HEIGHT / 2, 872, 480, 0x111f31, 0.96)
      .setStrokeStyle(2, 0x8ac6ff, 0.7)
      .setDepth(DEPTH.overlay - 1);

    this.add
      .text(GAME.WIDTH / 2, 48, 'HOW TO PLAY', {
        fontFamily: GAME.FONT,
        fontSize: '32px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0b1220',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.titleText = this.add
      .text(GAME.WIDTH / 2, 84, '', {
        fontFamily: GAME.FONT,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#b7f0ff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    for (const x of [GAME.WIDTH / 2 - 206, GAME.WIDTH / 2 + 206]) {
      this.add
        .rectangle(x, 281, 392, 330, 0x1b2c40, 0.9)
        .setStrokeStyle(1, 0xffffff, 0.14)
        .setDepth(DEPTH.overlay - 1);
      this.contentTexts.push(
        this.add
          .text(x - 170, 130, '', {
            fontFamily: GAME.MONO,
            fontSize: '14px',
            color: '#e4efff',
            lineSpacing: 4,
            wordWrap: { width: 340 },
          })
          .setOrigin(0, 0)
          .setDepth(DEPTH.overlay),
      );
    }

    this.pageText = this.add
      .text(GAME.WIDTH / 2, 460, '', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#b9c9dd',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.previousButton = new Button(this, 270, 500, '← Previous', {
      width: 180,
      height: 38,
      onClick: () => this.showPage(this.pageIndex - 1),
    });
    this.nextButton = new Button(this, 690, 500, 'Next →', {
      width: 180,
      height: 38,
      primary: true,
      onClick: () => this.showPage(this.pageIndex + 1),
    });
    new Button(this, GAME.WIDTH / 2, 500, 'Back', {
      width: 150,
      height: 38,
      onClick: () => this.close(),
    }).setDepth(DEPTH.overlay);
    this.previousButton.setDepth(DEPTH.overlay);
    this.nextButton.setDepth(DEPTH.overlay);

    this.events.once('shutdown', () => this.restoreParentKeyboard());
    this.showPage(0);
  }

  private showPage(index: number): void {
    this.pageIndex = Phaser.Math.Clamp(index, 0, PAGES.length - 1);
    const page = PAGES[this.pageIndex];
    this.titleText.setText(page.title);
    this.contentTexts[0]?.setText(page.columns[0]);
    this.contentTexts[1]?.setText(page.columns[1]);
    this.pageText.setText(`${this.pageIndex + 1} / ${PAGES.length}     Use buttons to browse`);
    this.previousButton?.setAlpha(this.pageIndex === 0 ? 0.45 : 1);
    this.nextButton?.setAlpha(this.pageIndex === PAGES.length - 1 ? 0.45 : 1);
  }

  close(): void {
    this.restoreParentKeyboard();
    this.scene.stop();
  }

  private restoreParentKeyboard(): void {
    if (!this.parentScene) return;
    const parent = this.scene.get(this.parentScene);
    if (parent.input.keyboard) parent.input.keyboard.enabled = true;
    this.parentScene = undefined;
  }
}
