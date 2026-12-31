import { chromium } from "playwright-core";
import fs from "node:fs";
import { comparePixels } from "../visual.js";

const browser = await chromium.launch({
  channel: "chrome",
  chromiumSandbox: true,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 820 },
    reducedMotion: "reduce",
  });
  await page.goto(new URL("../demo.html", import.meta.url).href);
  await page.evaluate(() => document.fonts.ready);
  const frames = [];
  for (const face of ["serif", "sans"]) {
    await page.locator("button[data-face=" + face + "]").click();
    await page.mouse.move(0, 0);
    frames.push(
      await page.screenshot({ path: "docs/images/" + face + ".png" }),
    );
  }
  const result = comparePixels(...frames);
  fs.writeFileSync("docs/images/difference.png", result.overlay);
  console.log(result.percent);
} finally {
  await browser.close();
}
