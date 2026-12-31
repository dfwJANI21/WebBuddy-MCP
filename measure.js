import "./extension/inspect.js";

export function differences(before, after) {
  return Object.fromEntries(
    Object.keys(before)
      .filter((k) => before[k] !== after[k])
      .map((k) => [k, { before: before[k], after: after[k] }]),
  );
}

async function capture(page, node) {
  const r = await node.boundingBox();
  if (!r) return null;
  const viewport = page.viewportSize();
  const x = Math.max(0, r.x),
    y = Math.max(0, r.y);
  const width = Math.min(viewport.width, r.x + r.width) - x;
  const height = Math.min(viewport.height, r.y + r.height) - y;
  if (width < 1 || height < 1) return null;
  const img = await page.screenshot({
    clip: { x, y, width, height },
    type: "jpeg",
    quality: 80,
  });
  return {
    type: "image",
    mimeType: "image/jpeg",
    data: img.toString("base64"),
  };
}

export async function measure(
  page,
  { selector, waitMs, durationMs, action, scrollBy },
) {
  const node = page.locator("css=" + selector).first();
  await node.waitFor({ state: "visible" });
  // Preserve the current scroll position for tall sections already on screen.
  const visible = await node.evaluate(el => {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  });
  if (!visible) await node.scrollIntoViewIfNeeded();
  await page.waitForTimeout(waitMs);
  const first = await capture(page, node);
  if (!first)
    throw Error(
      "The selected element is outside the viewport. Try a visible parent.",
    );
  const styles = () => node.evaluate(el => {
    const s = getComputedStyle(el);
    const fields = "display position width height margin padding gap flex-direction align-items justify-content grid-template-columns overflow font-family font-size font-weight font-style line-height letter-spacing text-align text-transform color background-color border border-radius box-shadow transform transform-origin opacity filter clip-path mix-blend-mode transition animation object-fit z-index".split(" ");
    return Object.fromEntries(fields.map(k=>[k,s.getPropertyValue(k).slice(0,160)]));
  });
  const before = await styles();
  if (action === "hover") await node.hover({ timeout: 4000 });
  const data = await node.evaluate(globalThis.inspectBuddy, {
    durationMs,
    scrollBy: action === "scroll" ? scrollBy : 0,
  });
  const after = await styles();
  const pick = (styles) =>
    Object.fromEntries(Object.keys(data.styles).map((k) => [k, styles[k]]));
  data.action = action;
  data.styleChanges = differences(pick(before), pick(after));
  const second = await capture(page, node);
  data.frameCount = second ? 2 : 1;
  if (!second)
    data.note = "Target left the viewport. Only the initial crop is included.";
  return {
    data,
    images: [first, second].filter(Boolean),
    baseline: pick(before),
  };
}

export async function inspect(browser, options) {
  async function run(width) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      acceptDownloads: false,
    });
    try {
      page.setDefaultTimeout(12000);
      await page.goto(options.url, {
        waitUntil: "domcontentloaded",
        timeout: 25000,
      });
      return await measure(page, options);
    } finally {
      await page.close();
    }
  }
  const { data, images, baseline } = await run(options.width);
  if (options.compareWidth) {
    const other = await run(options.compareWidth);
    data.comparison = {
      widths: [options.width, options.compareWidth],
      baselineChanges: differences(baseline, other.baseline),
      frameCount: other.images.length,
      actionChanges: other.data.styleChanges,
      note: other.data.note,
    };
    images.push(...other.images);
  }
  return { content: [{ type: "text", text: JSON.stringify(data) }, ...images] };
}
