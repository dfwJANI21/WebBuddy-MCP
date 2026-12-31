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

test("hover captures an initial crop, transition and end color", async t => {
  const page = await fixture(t, `<style>
    section {color: black;transition:color .25s}
    section:hover {color:red}
  </style><section>Hover</section>`);
  const {data,images} = await measure(page,{...options,action:"hover"});
  assert.equal(images.length,2);
  assert.equal(data.styleChanges.color.after,"rgb(255, 0, 0)");
  assert.ok(data.motion.some(m=>m.name==="color"));
});
