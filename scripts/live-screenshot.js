// Screenshots of the live site (homepage news + blog section, blog page) for
// the owner. Opens the Netlify address (imverica.com challenges automated
// browsers). Saves PNGs into ./shots. Run by the "Live screenshots" workflow.
const { chromium } = require('playwright');
const fs = require('fs');

const ORIGIN = process.env.SHOT_ORIGIN || 'https://tourmaline-sunshine-788c33.netlify.app';
(async () => {
  fs.mkdirSync('shots', { recursive: true });
  const browser = await chromium.launch();
  for (const [name, viewport] of [['desktop', { width: 1280, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 2 });
    await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-news-blog]:not([hidden])', { timeout: 20000 }).catch(() => console.log('blog block not visible'));
    const section = page.locator('#latest-updates');
    await section.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500); // let the scroll-reveal finish
    await section.screenshot({ path: `shots/home-news-${name}.png` });
    await page.goto(`${ORIGIN}/blog/`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: `shots/blog-${name}.png` });
    await page.close();
  }
  await browser.close();
  console.log('saved', fs.readdirSync('shots').join(', '));
})().catch((err) => { console.error(err); process.exit(1); });
