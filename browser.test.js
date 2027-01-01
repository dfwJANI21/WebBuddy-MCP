import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { measure, inspect } from "./measure.js";

let browser;
before(async () => {
  browser = await chromium.launch({ channel: "chrome", chromiumSandbox: true });
});
after(async () => browser?.close());

async function fixture(t, markup) {
  const page = await browser.newPage();
  t.after(() => page.close());
  await page.setContent(markup);
  return page;
}
const options = { selector: "section", waitMs: 0, durationMs: 400 };

test("hover captures an initial crop, transition and end color", async (t) => {
  const page = await fixture(
    t,
    `<style>
    section {color: black;transition:color .25s}
    section:hover {color:red}
  </style><section>Hover</section>`,
  );
  const { data, images } = await measure(page, { ...options, action: "hover" });
  assert.equal(images.length, 2);
  assert.equal(data.styleChanges.color.after, "rgb(255, 0, 0)");
  assert.ok(data.motion.some((m) => m.name === "color"));
});

test("scroll keeps document coordinates stable and omits offscreen crops", async (t) => {
  const page = await fixture(
    t,
    "<section>Top</section><div style='height:3000px'></div>",
  );
  const { data, images } = await measure(page, {
    ...options,
    action: "scroll",
    scrollBy: 500,
  });
  assert.equal(data.samples.at(-1).scrollY, 500);
  assert.equal(images.length, 1);
  assert.equal(data.changes.length, 0);
});

test("read active GSAP tweens and ScrollTrigger progress", async (t) => {
  const page = await fixture(
    t,
    "<section style='height:1500px'><b>Motion</b></section>",
  );
  for (const file of ["gsap", "ScrollTrigger"])
    await page.addScriptTag({ path: "node_modules/gsap/dist/" + file + ".js" });
  await page.evaluate(() => {
    gsap.registerPlugin(ScrollTrigger);
    gsap.to("b", { opacity: 0, duration: 4, repeat: -1, ease: "power1.in" });
    gsap.to("section", {
      x: 100,
      scrollTrigger: { trigger: "section", start: 0, end: 600, scrub: true },
    });
  });
  const { data } = await measure(page, {
    ...options,
    action: "scroll",
    scrollBy: 300,
  });
  assert.equal(data.gsap.status, "exposed");
  assert.ok(data.gsapStart.triggers[0].progress < 0.01);
  assert.ok(
    data.gsap.tweens.some((t) => t.durationSec === 4 && t.targets.includes(1)),
  );
  assert.ok(Math.abs(data.gsap.triggers[0].progress - 0.5) < 0.01);
});

test("responsive comparisons include shorthand spacing and both crops per width", async () => {
  const html =
    "<style>section{padding:20px}@media(max-width:500px){section{padding:8px}}</style><section>Width</section>";
  const result = await inspect(browser, {
    ...options,
    width: 1280,
    compareWidth: 390,
    url: "data:text/html," + encodeURIComponent(html),
  });
  const diff = JSON.parse(result.content[0].text).comparison;
  assert.equal(result.content.length, 5);
  assert.deepEqual(diff.baselineChanges.padding, {
    before: "20px",
    after: "8px",
  });
});

test("picker follows layout changes and closes on Escape without a native host", async (t) => {
  const page = await fixture(
    t,
    "<section style='height:120px;width:200px'>Demo</section>",
  );
  await page.evaluate(() => {
    const attach = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (opts) {
      window.panel = attach.call(this, opts);
      return window.panel;
    };
    window.chrome.runtime = { sendMessage: async () => ({ ok: true }) };
  });
  for (const script of ["inspect", "pick"])
    await page.addScriptTag({ path: "extension/" + script + ".js" });
  await page.locator("section").click();
  await page.waitForFunction(
    () => window.panel.querySelector("summary"),
    null,
    { timeout: 4000 },
  );
  await page.evaluate(() => {
    window.panel.querySelector("details").open = true;
    document.querySelector("section").style.width = "310px";
  });
  await page.waitForFunction(
    () =>
      window.panel.querySelector("pre").textContent.includes("width: 310px") &&
      window.panel.querySelector("strong").textContent.includes("310 ×"),
    null,
    { timeout: 2000 },
  );
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => window.panel.host.isConnected), false);
});

test("reduced motion preference reaches the page before it renders", async () => {
  const markup =
    "<style>@media(prefers-reduced-motion:reduce){section{opacity:.5}}</style><section>Demo</section>";
  const result = await inspect(browser, {
    ...options,
    width: 640,
    reducedMotion: true,
    url: "data:text/html," + encodeURIComponent(markup),
  });
  const data = JSON.parse(result.content[0].text);
  assert.equal(data.reducedMotion, true);
  assert.equal(data.styles.opacity, "0.5");
});

test("summary keeps late motion when raw changes hit the cap", async (t) => {
  const page = await fixture(
    t,
    "<section>" + "<span>text</span>".repeat(125) + "</section>",
  );
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("span"))
      el.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 3000,
        iterations: Infinity,
      });
  });
  const { data } = await measure(page, options);
  assert.equal(data.changes.length, 100);
  assert.equal(data.movingLayers.length, 125);
  assert.ok(data.movingLayers.at(-1).properties.includes("opacity"));
});

import { profile, compare, motion } from "./reports.js";
const sample = (markup) => ({
  ...options,
  width: 640,
  url: "data:text/html," + encodeURIComponent(markup),
});
test("design profile counts rendered text and omits private content", async () => {
  const result = await profile(
    browser,
    sample(
      "<section style='--brand:#c04030;--secret:hidden;display:grid'><b>private</b><b>copy</b><canvas></canvas></section>",
    ),
  );
  const data = JSON.parse(result.content[0].text);
  assert.equal(data.typography[0].count, 2);
  assert.equal(data.assets.canvas, 1);
  assert.equal(data.cssVariables["--brand"], "#c04030");
  assert.doesNotMatch(result.content[0].text, /private|secret/);
});

test("equal crops have zero difference and solid color changes affect all pixels", async () => {
  const box = (color) =>
    sample(
      "<style>section{height:70px;background:" +
        color +
        "}</style><section></section>",
    );
  for (const [color, percent] of [
    ["red", 0],
    ["blue", 100],
  ]) {
    const result = await compare(browser, {
      ...box("red"),
      otherUrl: box(color).url,
    });
    assert.equal(JSON.parse(result.content[0].text).pixels.percent, percent);
    assert.equal(result.content.length, 4);
  }
});

test("motion trace pairs each frame with measured scroll position", async () => {
  const result = await motion(browser, {
    ...sample("<section style='height:2600px'>Scroll</section>"),
    frames: 3,
    action: "scroll",
    scrollBy: 400,
  });
  const data = JSON.parse(result.content[0].text);
  assert.equal(result.content.length, 4);
  assert.equal(data.timeline.at(-1).scrollY - data.timeline[0].scrollY, 400);
  assert.ok(data.timeline[2].ms >= 390);
});

test("record a continuously moving element without waiting for stability", async () => {
  const markup =
    "<style>@keyframes drift{to{transform:translateY(120px)}}section{animation:drift 1s infinite alternate linear}</style><section>Moving</section>";
  const result = await motion(browser, {
    ...sample(markup),
    frames: 3,
    action: "observe",
    durationMs: 450,
  });
  assert.equal(result.content.length, 4);
  assert.ok(JSON.parse(result.content[0].text).timeline[0].animations.length);
});

test("DevTools reports authored units, a real font and animation keyframes", async (t) => {
  const page = await fixture(
    t,
    `<style>
 @keyframes slide { from {transform:translateX(0)} to {transform:translateX(20px)} }
 section {font-size:2rem; animation:slide 4s linear infinite}
 </style><section>WebBuddy</section>`,
  );
  const { data } = await measure(page, options);
  const d = data.devtools;
  assert.equal(d.available, true);
  assert.ok(
    d.rules.some((r) =>
      r.declarations.some(([k, v]) => k === "font-size" && v === "2rem"),
    ),
  );
  assert.equal(d.keyframes[0].name, "slide");
  assert.equal(d.keyframes[0].frames.length, 2);
  assert.ok(d.fonts.some((font) => font.glyphCount > 0));
});
