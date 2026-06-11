// Visual smoke test: drives the real client in a phone-sized headless browser,
// creates a game vs bots, and screenshots each major screen.
// Run: npx tsx scripts/screenshot.ts

import { chromium, devices } from 'playwright';

const URL = process.env.SK_URL ?? 'http://localhost:3001';
const OUT = 'shots';

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
  page.on('pageerror', (e) => console.log('page error:', e.message));

  await page.goto(URL);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/1-home.png` });

  await page.fill('input[placeholder="Yer pirate name"]', 'Cornelius');
  await page.click('text=Create a Crew');
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/2-lobby-empty.png` });

  await page.click('text=Easy');
  await page.click('text=Medium');
  await page.click('text=💀 Hard');
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/3-lobby-bots.png` });

  await page.click('text=Set Sail');
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${OUT}/4-bidding.png` });

  // Bid 1
  await page.click('.bid-grid button:nth-child(2)');
  await page.click('text=Lock it in');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/5-table.png` });

  // If it's our turn, tap the first legal card twice to play it.
  for (let i = 0; i < 14; i++) {
    const playable = page.locator('.hand-card.playable').first();
    if ((await playable.count()) > 0) {
      await playable.click();
      await page.waitForTimeout(350);
      await page.screenshot({ path: `${OUT}/6-card-selected.png` });
      await playable.click();
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${OUT}/7-card-played.png` });
      break;
    }
    await page.waitForTimeout(700);
  }

  // Wait for trick resolution banner
  await page.waitForTimeout(2600);
  await page.screenshot({ path: `${OUT}/8-trick-resolved.png` });

  // Dismiss a round summary if one is showing, then open the score sheet.
  const peek = page.locator('text=Peek at table');
  if ((await peek.count()) > 0) await peek.click();
  await page.waitForTimeout(400);
  await page.click('.icon-btn');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/9-history.png` });
  await page.click('text=Back to battle');

  // Reload mid-game: we should be seated again automatically.
  await page.reload();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/10-rejoined.png` });

  await browser.close();
  console.log('screenshots written to ./shots');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
