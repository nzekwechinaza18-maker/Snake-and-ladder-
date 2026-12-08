import { test, expect } from "@playwright/test";

async function openApp(page) {
  // Keep browser tests isolated from live Firebase accounts and production data.
  await page.route("**/firebase.js", route => route.fulfill({
    status: 200,
    contentType: "text/javascript",
    body: 'export function authChanges(callback) { callback(null); return () => {}; }'
  }));
  await page.route("**/voice-calls.js", route => route.fulfill({
    status: 200,
    contentType: "text/javascript",
    body: "export {};"
  }));
  await page.goto("/");
  await expect(page.locator(".arena-app")).toBeVisible();
  await expect(page.locator('.screen[data-screen="home"]')).toHaveClass(/active/);
}

test.describe("Royal Arena mobile layout", () => {
  for (const width of [320, 360, 375, 393, 430]) {
    test(`does not create page-level horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openApp(page);
      for (const screen of ["home", "snake", "chess", "uno", "friends", "progress", "ranks", "profile", "settings"]) {
        if (screen === "home") {
          await page.locator('.bottom-nav [data-screen-target="home"]').click();
        } else if (["snake", "chess", "uno"].includes(screen)) {
          await page.locator('.bottom-nav [data-screen-target="home"]').click();
          await page.locator(`[data-game="${screen}"]`).first().click();
        } else if (screen === "friends") {
          await page.locator('.social-tabs [data-screen-target="friends"]').click();
        } else if (screen === "settings") {
          await page.locator("#settingsButton").click();
        } else {
          await page.locator(`.bottom-nav [data-screen-target="${screen}"]`).click();
        }
        await expect(page.locator(`.screen[data-screen="${screen}"]`)).toHaveClass(/active/);
        const dimensions = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth
        }));
        expect(dimensions.document, `horizontal overflow on ${screen} at ${width}px`).toBeLessThanOrEqual(dimensions.viewport + 1);
      }
    });
  }

  test("renders all five bottom navigation destinations in five columns", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await openApp(page);
    const nav = page.locator(".bottom-nav");
    await expect(nav.locator("button")).toHaveCount(5);
    const columns = await nav.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length);
    expect(columns).toBe(5);
    const boxes = await nav.locator("button").evaluateAll(items => items.map(el => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right };
    }));
    for (const box of boxes) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(361);
    }
  });
});

test("Snake practice board renders 100 cells and dice interaction updates state", async ({ page }) => {
  await openApp(page);
  await page.locator('[data-game="snake"]').first().click();
  await expect(page.locator("#snakeTrack .track-cell")).toHaveCount(100);
  await page.locator("#rollDice").click();
  await expect(page.locator("#diceValue")).not.toHaveText("—");
  await page.locator("#resetSnake").click();
  await expect(page.locator("#diceValue")).toHaveText("—");
});

test("Snake board draws connected snakes and ladders and theme toggle updates every screen", async ({ page }) => {
  await openApp(page);
  await page.locator('[data-game="snake"]').first().click();
  await expect(page.locator("#snakeTrack .board-art-overlay")).toHaveCount(1);
  const pathCount = await page.locator("#snakeTrack .board-art-overlay path").count();
  expect(pathCount).toBeGreaterThan(80);
  await page.locator("#settingsButton").click();
  const dark = page.locator('[data-setting="dark"]');
  await expect(dark).toBeChecked();
  await dark.uncheck();
  await expect(page.locator("body")).toHaveClass(/light-arena/);
  await dark.check();
  await expect(page.locator("body")).not.toHaveClass(/light-arena/);
});

test("Chess practice board renders 64 squares and legal move highlighting", async ({ page }) => {
  await openApp(page);
  await page.locator('[data-game="chess"]').first().click();
  await expect(page.locator("#chessBoard .chess-square")).toHaveCount(64);
  await page.locator('#chessBoard button[aria-label="e2 wP"]').click();
  await expect(page.locator('#chessBoard button[aria-label="e4"]')).toHaveClass(/legal/);
  await page.locator('#chessBoard button[aria-label="e4"]').click();
  await expect(page.locator('#chessBoard button[aria-label="e4 wP"]')).toBeVisible();
});

test("UNO practice starts with seven cards and supports draw and pass", async ({ page }) => {
  await openApp(page);
  await page.locator('[data-game="uno"]').first().click();
  await expect(page.locator("#unoHand .uno-card")).toHaveCount(7);
  await expect(page.locator(".uno-opponent")).toHaveCount(3);
  await page.locator("#drawUno").click();
  await expect(page.locator("#unoHand .uno-card")).toHaveCount(8);
  await page.locator("#passUno").click();
  await expect(page.locator("#unoStatus")).toHaveText("Your turn", { timeout: 5000 });
  await page.locator("#newUno").click();
  await expect(page.locator("#unoHand .uno-card")).toHaveCount(7);
});

test("screen navigation produces no uncaught browser errors or same-origin 404s", async ({ page }) => {
  const errors = [];
  const missing = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", response => {
    if (response.url().startsWith("http://127.0.0.1:4173") && response.status() >= 400) {
      missing.push(`${response.status()} ${response.url()}`);
    }
  });
  await openApp(page);
  for (const game of ["snake", "chess", "uno"]) {
    // Game cards live on the home screen; return there before selecting the next game.
    await page.locator('.bottom-nav [data-screen-target="home"]').click();
    await page.locator(`[data-game="${game}"]`).first().click();
    await expect(page.locator(`.screen[data-screen="${game}"]`)).toHaveClass(/active/);
  }
  await page.locator("#settingsButton").click();
  await expect(page.locator('.screen[data-screen="settings"]')).toHaveClass(/active/);
  expect(errors).toEqual([]);
  expect(missing).toEqual([]);
});

test("does not render escaped newline artifacts as visible text", async ({ page }) => {
  await openApp(page);
  const bodyText = await page.locator("body").innerText();
  expect(bodyText).not.toContain("\\n");
});

test("Chess CPU responds with a legal reply and the board stays square", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  await page.locator('[data-game="chess"]').first().click();
  const board = page.locator("#chessBoard");
  await expect(board.locator(".chess-square")).toHaveCount(64);
  const before = await board.boundingBox();
  expect(Math.abs(before.width - before.height)).toBeLessThanOrEqual(1);
  await page.locator('#chessBoard button[aria-label="e2 wP"]').click();
  await page.locator('#chessBoard button[aria-label="e4"]').click();
  await expect(page.locator("#chessStatus")).toHaveText("White to move", { timeout: 12000 });
  const after = await board.boundingBox();
  expect(Math.abs(after.width - after.height)).toBeLessThanOrEqual(1);
  await expect(board.locator(".chess-square")).toHaveCount(64);
});

test("UNO uses a readable card-back draw pile and responsive hand", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openApp(page);
  await page.locator('[data-game="uno"]').first().click();
  await expect(page.locator(".uno-pile b")).toHaveText("UNO");
  await expect(page.locator(".uno-opponent")).toHaveCount(3);
  await expect(page.locator("#unoHand .uno-card")).toHaveCount(7);
  const table = await page.locator(".uno-table").boundingBox();
  expect(table.width).toBeLessThanOrEqual(321);
  await page.locator("#drawUno").click();
  await expect(page.locator("#unoHand .uno-card")).toHaveCount(8);
});

test("Shop reference renders the reward card and four showroom destinations on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openApp(page);
  await page.locator('.lobby-shortcuts [data-screen-target="shop"]').click();
  await expect(page.locator('.screen[data-screen="shop"]')).toHaveClass(/active/);
  await expect(page.locator(".shop-hero")).toBeVisible();
  await expect(page.locator(".shop-grid .shop-tile")).toHaveCount(4);
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
});
