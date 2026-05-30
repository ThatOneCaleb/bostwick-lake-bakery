import puppeteer from "puppeteer";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const screenshotDir = path.join(__dirname, "temporary screenshots");

if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

const url = process.argv[2] || "http://localhost:3000";
const label = process.argv[3] || "";

// Find next available screenshot number
const existing = fs.readdirSync(screenshotDir).filter((f) => f.startsWith("screenshot-"));
let nextNum = 1;
for (const f of existing) {
  const match = f.match(/^screenshot-(\d+)/);
  if (match) {
    nextNum = Math.max(nextNum, parseInt(match[1]) + 1);
  }
}

const filename = label
  ? `screenshot-${nextNum}-${label}.png`
  : `screenshot-${nextNum}.png`;

const outputPath = path.join(screenshotDir, filename);

(async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(url, { waitUntil: "networkidle2", timeout: 30000 });

  // Scroll through the page to trigger IntersectionObserver animations
  await page.evaluate(async () => {
    await new Promise((resolve) => {
      let totalHeight = 0;
      const distance = 300;
      const timer = setInterval(() => {
        window.scrollBy(0, distance);
        totalHeight += distance;
        if (totalHeight >= document.body.scrollHeight) {
          clearInterval(timer);
          window.scrollTo(0, 0);
          resolve();
        }
      }, 50);
    });
  });
  await new Promise(r => setTimeout(r, 500));

  // Support --viewport flag for viewport-only screenshot (no fullPage)
  const viewportOnly = process.argv.includes('--viewport');
  await page.screenshot({ path: outputPath, fullPage: !viewportOnly });
  console.log(`Screenshot saved: ${outputPath}`);
  await browser.close();
})();
