import { chromium, devices } from 'playwright';

const URL = process.env.SK_URL ?? 'http://localhost:3001';

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  await page.goto(URL);
  await page.waitForTimeout(800);
  await page.fill('input[placeholder="Yer pirate name"]', 'Cornelius');
  await page.click('text=Create a Crew');
  await page.waitForTimeout(400);
  await page.click('text=Easy');
  await page.click('text=Medium');
  await page.click('text=💀 Hard');
  await page.waitForTimeout(300);
  await page.click('text=Set Sail');
  await page.waitForTimeout(1500);
  await page.click('.bid-grid button:nth-child(2)');
  await page.click('text=Lock it in');
  await page.waitForTimeout(2500);

  const info = await page.evaluate(() => {
    const zone = document.querySelector('.trick-zone')!.getBoundingClientRect();
    const seats = [...document.querySelectorAll('.seat')].map((el) => {
      const r = el.getBoundingClientRect();
      return {
        name: el.querySelector('.oname')?.textContent,
        style: (el as HTMLElement).style.cssText,
        cx: Math.round(r.x + r.width / 2 - zone.x),
        cy: Math.round(r.y + r.height / 2 - zone.y),
      };
    });
    const cards = [...document.querySelectorAll('.trick-card')].map((el) => {
      const r = el.getBoundingClientRect();
      return {
        who: el.querySelector('.who')?.textContent,
        cx: Math.round(r.x + r.width / 2 - zone.x),
        cy: Math.round(r.y + r.height / 2 - zone.y),
      };
    });
    return { zone: { w: Math.round(zone.width), h: Math.round(zone.height) }, seats, cards };
  });
  console.log(JSON.stringify(info, null, 2));
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
