import { timelineTracks } from "./timeline.js";
import { designDNA } from "./design.js";
import { comparePixels } from "./visual.js";
import { differences } from "./measure.js";

const image = (buf) => ({
  type: "image",
  mimeType: "image/png",
  data: buf.toString("base64"),
});
const report = (data, ...images) => ({
  content: [{ type: "text", text: JSON.stringify(data) }, ...images.map(image)],
});

async function visit(browser, options, run) {
  const { url, selector, width, waitMs } = options;
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    acceptDownloads: false,
  });
  try {
    page.setDefaultTimeout(12000);
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
    const node = page.locator("css=" + selector).first();
    await node.waitFor({ state: "visible" });
    if (selector !== "body") await node.scrollIntoViewIfNeeded();
    await page.waitForTimeout(waitMs);
    return await run(page, node);
  } finally {
    await page.close();
  }
}

export function profile(browser, options) {
  return visit(browser, options, async (page, node) =>
    report(await node.evaluate(designDNA)),
  );
}

async function crop(page, node, freeze) {
  const r = await node.boundingBox();
  if (!r) throw Error("Component disappeared during capture");
  const x = Math.max(0, r.x),
    y = Math.max(0, r.y);
  const width = Math.min(page.viewportSize().width, r.x + r.width) - x;
  const height = Math.min(900, r.y + r.height) - y;
  if (width < 1 || height < 1) throw Error("Component is outside the viewport");
  return page.screenshot({
    clip: { x, y, width, height },
    animations: freeze ? "disabled" : "allow",
    caret: "hide",
  });
}

export async function compare(browser, options) {
  const target = async (page, node) => {
    await page.evaluate(() => {
      for (const a of document.getAnimations()) {
        a.pause();
        try {
          a.currentTime = 0;
        } catch {}
      }
    });
    const styles = await node.evaluate(globalThis.inspectBuddy, {
      stylesOnly: true,
    });
    return { styles, png: await crop(page, node, false) };
  };
  const a = await visit(browser, options, target);
  const b = await visit(
    browser,
    {
      ...options,
      url: options.otherUrl,
      selector: options.otherSelector || options.selector,
    },
    target,
  );
  const { overlay, ...pixels } = comparePixels(a.png, b.png, options.tolerance);
  return report(
    {
      pixels,
      styles: differences(a.styles, b.styles),
      order: ["reference", "candidate", "changed pixels in pink"],
    },
    a.png,
    b.png,
    overlay,
  );
}

export function motion(browser, options) {
  return visit(browser, options, async (page, node) => {
    const { frames, durationMs, action, scrollBy } = options;
    const origin = await page.evaluate(() => window.scrollY);
    const start = Date.now(),
      timeline = [],
      images = [];
    for (let i = 0; i < frames; i++) {
      const progress = i / (frames - 1);
      if (i === 1 && action === "hover") await node.hover({ timeout: 3500 });
      if (i && action === "scroll")
        await page.evaluate(
          (y) => window.scrollTo({ top: y, behavior: "instant" }),
          origin + scrollBy * progress,
        );
      await page.waitForTimeout(
        Math.max(0, durationMs * progress - (Date.now() - start)),
      );
      const point = await node.evaluate((el) => {
        const ids = (globalThis.__webBuddyAnimationIds ??= new Map());
        const r = el.getBoundingClientRect(),
          s = getComputedStyle(el);
        return {
          scrollY,
          x: r.x,
          y: r.y,
          opacity: s.opacity,
          transform: s.transform,
          media: [el, ...el.querySelectorAll("canvas,video")]
            .filter((n) => n.matches("canvas,video"))
            .slice(0, 12)
            .map((n) => ({ kind: n.localName, time: n.currentTime })),
          animations: el
            .getAnimations({ subtree: true })
            .slice(0, 24)
            .map((a) => ({
              id: ids.get(a) ?? ids.set(a, ids.size + 1).get(a),
              name: a.animationName || a.transitionProperty || "WAAPI",
              progress: a.effect?.getComputedTiming().progress,
              easing: a.effect?.getTiming().easing,
            })),
        };
      });
      timeline.push({ ms: Date.now() - start, ...point });
      images.push(await page.screenshot({ type: "jpeg", quality: 65 }));
    }
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            timeline,
            tracks: timelineTracks(timeline),
            scope: "Full viewport frames in chronological order",
          }),
        },
        ...images.map((buf) => ({ ...image(buf), mimeType: "image/jpeg" })),
      ],
    };
  });
}
