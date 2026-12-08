import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { loadTuningOverrides } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { registerAnimations } from '@/core/animations';
import { createBackground } from '@/core/background';
import { createGameTextures } from '@/core/textures';
import { PLAYER_SPEC } from '@/content/player';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';
import type { HowToPlayScene } from '@/scenes/HowToPlayScene';

/**
 * Boot: build the generated art and restore tuning, then move on.
 * Nothing is drawn here — this scene exists so the rest of the game can assume
 * textures already exist. Animations are registered at the end of preload, so
 * custom spritesheets have loaded by then.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create(): void {
    loadTuningOverrides();
    createGameTextures(this);
    this.scene.start(SCENES.PRELOAD);
  }
}

/**
 * Preload: the place to load external files.
 *
 * The starter has none, so this scene is instant. It is still here because
 * every workshop participant eventually adds a sprite, and this is where it
 * goes. See docs/CHARACTERS.md for the full draw → export → load walkthrough.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PRELOAD);
  }

  preload(): void {
    // Ready-made examples live in public/assets/demo-*.png. Uncomment to try
    // them before drawing your own (see docs/CHARACTERS.md).
    // this.load.spritesheet('demo-hero', 'assets/demo-hero.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    // this.load.image('demo-npc', 'assets/demo-npc.png');
    // this.load.spritesheet('demo-enemy', 'assets/demo-enemy.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    //
    // Your hero: an 8-frame strip, 32×32 per frame (256×32 total).
    // this.load.spritesheet('my-hero', 'assets/hero.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    //
    // NPC or single sprite: a 32×32 PNG with a transparent background.
    // this.load.image('npc-smith', 'assets/npc-smith.png');
    //
    // Then point `PLAYER_SPEC.texture` (src/content/player.ts) or the level
    // object's `"texture"` at the new key.
  }

  create(): void {
    // Animations are registered *after* preload, so a custom hero sheet is
    // guaranteed to exist when the animation frames are resolved.
    registerAnimations(this, PLAYER_SPEC);
    this.scene.start(SCENES.TITLE);
  }
}

export class TitleScene extends Phaser.Scene {
  private resetArmed = false;
  private footer!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.TITLE);
  }

  create(): void {
    const theme = resolveTheme('winter');
    createBackground(this, theme, GAME.WIDTH);

    const centerX = GAME.WIDTH / 2;

    this.add
      .rectangle(centerX, 306, 560, 400, 0x102338, 0.24)
      .setStrokeStyle(1, 0xd9f3ff, 0.2);

    this.add
      .text(centerX, 106, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '72px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1b2430',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setShadow(0, 6, '#00000055', 12);

    this.add
      .text(centerX, 166, 'A WINTER PLATFORMER', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#d9f3ff',
      })
      .setOrigin(0.5);

    const hero = this.add.sprite(centerX, 246, PLAYER_SPEC.texture, 0).setScale(3);
    hero.play('player-run');
    this.tweens.add({
      targets: hero,
      y: 232,
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    new Button(this, centerX, 344, 'Play', {
      width: 250,
      height: 48,
      primary: true,
      onClick: () => this.play(),
    });

    new Button(this, centerX, 406, 'How to Play  (H)', {
      width: 230,
      height: 42,
      onClick: () => this.openHowToPlay(),
    });

    this.add
      .text(centerX, 458, 'ENTER  start     A / D  move     SPACE  jump', {
        fontFamily: GAME.MONO,
        fontSize: '14px',
        color: '#eaf3ff',
      })
      .setOrigin(0.5);

    this.footer = this.add
      .text(centerX, GAME.HEIGHT - 22, 'R twice resets saved progress', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#c9d6e8',
      })
      .setOrigin(0.5);

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (!this.isHowToPlayOpen()) this.play();
    });
    this.input.keyboard?.on('keydown-SPACE', () => {
      if (!this.isHowToPlayOpen()) this.play();
    });
    this.input.keyboard?.on('keydown-H', () => {
      if (!this.isHowToPlayOpen()) this.openHowToPlay();
    });
    this.input.keyboard?.on('keydown-ESC', () => {
      if (this.isHowToPlayOpen()) this.getGuide().close();
    });
    this.input.keyboard?.on('keydown-R', () => {
      if (!this.isHowToPlayOpen()) this.resetProgress();
    });
  }

  private play(): void {
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private openHowToPlay(): void {
    this.scene.launch(SCENES.HOW_TO_PLAY, { parentScene: SCENES.TITLE });
  }

  private isHowToPlayOpen(): boolean {
    return this.scene.isActive(SCENES.HOW_TO_PLAY);
  }

  private getGuide(): HowToPlayScene {
    return this.scene.get(SCENES.HOW_TO_PLAY) as HowToPlayScene;
  }

  private resetProgress(): void {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.footer.setText('Press R again to erase saved progress').setColor('#ffb4b4');
      this.time.delayedCall(2500, () => {
        this.resetArmed = false;
        this.footer.setText('R twice resets saved progress').setColor('#c9d6e8');
      });
      return;
    }

    save.reset();
    this.resetArmed = false;
    this.footer.setText('Progress erased.').setColor('#b7f0c8');
  }
}
