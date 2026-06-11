import { chromium, devices } from 'playwright';
const URL = 'http://localhost:3001';
async function main() {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  await page.goto(URL);
  await page.waitForTimeout(800);
  await page.fill('input[placeholder="Yer pirate name"]', 'Peeker');
  await page.click('text=Create a Crew');
  await page.waitForTimeout(400);
  await page.click('text=Easy'); await page.click('text=Medium'); await page.click('text=💀 Hard');
  await page.waitForTimeout(300);
  await page.click('text=Set Sail');
  await page.waitForTimeout(1500);
  await page.click('.bid-grid button:nth-child(1)'); // bid 0
  await page.click('text=Lock it in');
  // play our single card when it's our turn
  const playable = page.locator('.hand-card.playable').first();
  await playable.waitFor({ timeout: 20000 });
  await playable.click();
  await page.waitForTimeout(300);
  await playable.click();
  // wait for round summary (trick freeze ~2.8s, then summary)
  await page.waitForSelector('text=Peek at table', { timeout: 30000 });
  await page.click('text=Peek at table');
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'shots/11-peek.png' });
  const scores = await page.locator('.roundend-controls').count();
  console.log('roundend-controls visible:', scores === 1);
  await page.click('.roundend-controls >> text=Next round');
  await page.waitForSelector('text=Make yer bid', { timeout: 10000 });
  console.log('next round started from table controls: true');
  await browser.close();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
