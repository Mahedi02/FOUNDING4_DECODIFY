import { expect, test, type Page } from '@playwright/test';

/**
 * End-to-end smoke tests.
 *
 * They prove the built game boots, reaches a level, survives input, completes
 * a level, unlocks the next one, and starts it — all without a runtime error.
 *
 *   npx playwright install chromium
 *   npm run test:e2e
 */

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function activeScenes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return (game?.scene.getScenes(true) ?? []).map((scene: any) => scene.scene.key as string);
  });
}

async function bootToTitle(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => {
    const game = (window as { __DECODIFY__?: { isBooted?: boolean } }).__DECODIFY__;
    return Boolean(game?.isBooted);
  });
  await page.waitForTimeout(700);
  await expect.poll(() => activeScenes(page)).toContain('Title');
}

async function bootToLevel(page: Page): Promise<void> {
  await bootToTitle(page);

  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  expect(await activeScenes(page)).toContain('LevelSelect');

  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);

  const scenes = await activeScenes(page);
  expect(scenes).toContain('Game');
  expect(scenes).toContain('Hud');
}

async function clickCanvas(page: Page, x: number, y: number): Promise<void> {
  const bounds = await page.locator('canvas').boundingBox();
  if (!bounds) throw new Error('Game canvas is missing.');
  await page.mouse.click(bounds.x + (bounds.width * x) / 960, bounds.y + (bounds.height * y) / 540);
}

test('boots, starts 1-1, and survives movement input', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(350);
  await page.keyboard.press('Space');
  await page.waitForTimeout(350);
  await page.keyboard.up('ArrowRight');

  expect(errors, errors.join('\n')).toEqual([]);
});

test('long-route ledges are reachable and landings settle on the top surface', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToTitle(page);
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    game.scene.start('Game', { levelId: '1-2' });
  });
  await page.waitForFunction(
    () =>
      (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game')?.levelDef?.id ===
      '1-2',
  );

  const ledgeTop = await page.evaluate(() => {
    const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    const ledge = scene.level.oneways
      .getChildren()
      .find((platform: any) => platform.body.center.x > 1000);
    if (!ledge) throw new Error('Extended route has no reachable one-way ledge.');

    scene.tweens.pauseAll();
    scene.player.body.reset(ledge.body.center.x, ledge.body.top - 60);
    scene.player.setVelocity(0, 0);
    return ledge.body.top;
  });
  await page.waitForFunction(
    (top) => {
      const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
      return scene.player.body.blocked.down && Math.abs(scene.player.body.bottom - top) <= 2;
    },
    ledgeTop,
    { timeout: 5000 },
  );
  const landing = await page.evaluate((top) => {
    const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    return {
      bottom: scene.player.body.bottom,
      top,
      grounded: scene.player.body.blocked.down,
    };
  }, ledgeTop);

  expect(landing.grounded, JSON.stringify(landing)).toBe(true);
  expect(Math.abs(landing.bottom - landing.top)).toBeLessThanOrEqual(2);

  const movingPlatformTop = await page.evaluate(() => {
    const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    const platform = scene.groups.platforms.getChildren()[0];
    scene.player.body.reset(platform.body.center.x, platform.body.top - 60);
    scene.player.setVelocity(0, 0);
    return platform.body.top;
  });
  await page.waitForFunction(
    (top) => {
      const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
      return scene.player.body.blocked.down && Math.abs(scene.player.body.bottom - top) <= 2;
    },
    movingPlatformTop,
    { timeout: 5000 },
  );
  const movingLanding = await page.evaluate((top) => {
    const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    return { bottom: scene.player.body.bottom, top, grounded: scene.player.body.blocked.down };
  }, movingPlatformTop);
  expect(movingLanding.grounded).toBe(true);
  expect(Math.abs(movingLanding.bottom - movingLanding.top)).toBeLessThanOrEqual(2);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('the Frost Golem settles on the upper floor instead of sinking into it', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToTitle(page);
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    game.scene.start('Game', { levelId: '1-6' });
  });
  await page.waitForFunction(
    () =>
      (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game')?.levelDef?.id ===
      '1-6',
  );
  await page.waitForTimeout(500);

  const golem = await page.evaluate(() => {
    const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    const enemy = scene.groups.enemies.getChildren()[0];
    const floorRow = scene.level.def.map.findIndex(
      (row: string, y: number) =>
        y > scene.level.def.playerStart.y &&
        [...row].filter((tile) => tile === '#' || tile === '~').length >=
          scene.level.def.map[0].length / 2,
    );
    return { bottom: enemy.body.bottom, floorTop: floorRow * scene.level.tileSize };
  });

  expect(Math.abs(golem.bottom - golem.floorTop)).toBeLessThanOrEqual(3);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('completing 1-1 unlocks 1-2 and Enter starts the next level', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  // Move the player onto the goal instead of playing the whole level. This
  // tests the completion -> save -> next-level path without a long input
  // sequence that would be brittle.
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });

  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );

  const result = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Result');
    const save = JSON.parse(localStorage.getItem('decodify.save.v1') ?? 'null');
    return {
      outcome: scene?.result?.outcome ?? null,
      unlocked: save?.unlocked ?? [],
      best: save?.best ?? {},
    };
  });

  expect(result.outcome).toBe('complete');
  expect(result.unlocked).toContain('1-2');
  expect(result.best['1-1']).toBeTruthy();

  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      return game.scene.isActive('Game') && scene?.levelDef?.id === '1-2';
    },
    null,
    { timeout: 8000 },
  );

  expect(await activeScenes(page)).toContain('Hud');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('defeating the Frost Golem opens its gates without a particle runtime error', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    localStorage.setItem(
      'decodify.save.v1',
      JSON.stringify({
        version: 1,
        unlocked: ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6'],
        best: {},
        unlockedSkills: ['snowball', 'iceDash'],
      }),
    );
  });
  await bootToTitle(page);

  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return game?.scene.isActive('LevelSelect');
  });
  await page.keyboard.press('6');
  await page.waitForFunction(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game?.scene.getScene('Game');
    return scene?.levelDef?.id === '1-6';
  });

  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    const boss = scene.groups.enemies
      .getChildren()
      .find(
        (enemy: { receiveSnowball?: () => void }): enemy is { receiveSnowball: () => void } =>
          typeof enemy.receiveSnowball === 'function',
      );
    if (!boss) throw new Error('Frost Golem was not created in level 1-6.');
    for (let hit = 0; hit < 9; hit += 1) boss.receiveSnowball();
  });
  await page.waitForTimeout(1000);

  const runtimeState = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    return {
      levelId: scene.levelDef?.id,
      gates: scene.groups.gates
        .getChildren()
        .map((gate: { gateId: string; body: { enable: boolean } }) => ({
          gateId: gate.gateId,
          enabled: gate.body.enable,
        })),
    };
  });
  expect(runtimeState).toMatchObject({
    levelId: '1-6',
    gates: [
      { gateId: 'boss-left', enabled: false },
      { gateId: 'boss-right', enabled: false },
    ],
  });
  expect(errors, errors.join('\n')).toEqual([]);
});

test('title-screen How to Play opens, pages, and returns without triggering Play', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await bootToTitle(page);

  await page.keyboard.press('h');
  await page.waitForFunction(() =>
    (window as { __DECODIFY__?: any }).__DECODIFY__?.scene.isActive('HowToPlay'),
  );
  await clickCanvas(page, 690, 500);
  await page.waitForFunction(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return game.scene.getScene('HowToPlay').pageIndex === 1;
  });
  await page.keyboard.press('Enter');
  expect(await activeScenes(page)).toContain('Title');
  expect(await activeScenes(page)).toContain('HowToPlay');
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => !(window as { __DECODIFY__?: any }).__DECODIFY__?.scene.isActive('HowToPlay'),
  );
  await page.keyboard.press('Enter');
  await page.waitForFunction(() =>
    (window as { __DECODIFY__?: any }).__DECODIFY__?.scene.isActive('LevelSelect'),
  );
  expect(errors, errors.join('\n')).toEqual([]);
});

test('Level Select How to Play button opens and returns to the level list', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToTitle(page);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() =>
    (window as { __DECODIFY__?: any }).__DECODIFY__?.scene.isActive('LevelSelect'),
  );
  await page.waitForTimeout(300);
  await clickCanvas(page, 480, 516);
  await page.waitForFunction(() =>
    (window as { __DECODIFY__?: any }).__DECODIFY__?.scene.isActive('HowToPlay'),
  );
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => !(window as { __DECODIFY__?: any }).__DECODIFY__?.scene.isActive('HowToPlay'),
  );
  expect(await activeScenes(page)).toContain('LevelSelect');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('Pause menu How to Play opens and returns to the paused game', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() =>
    (window as { __DECODIFY__?: any }).__DECODIFY__?.scene.isActive('Pause'),
  );
  await page.waitForTimeout(300);
  await clickCanvas(page, 480, 412);
  await page.waitForFunction(() =>
    (window as { __DECODIFY__?: any }).__DECODIFY__?.scene.isActive('HowToPlay'),
  );
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => !(window as { __DECODIFY__?: any }).__DECODIFY__?.scene.isActive('HowToPlay'),
  );
  expect(await activeScenes(page)).toContain('Pause');
  expect(
    await page.evaluate(() =>
      (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isPaused('Game'),
    ),
  ).toBe(true);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() =>
    (window as { __DECODIFY__?: any }).__DECODIFY__?.scene.isActive('Game'),
  );
  expect(errors, errors.join('\n')).toEqual([]);
});
