import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
test("native message to MCP", async (t) => {
  const dir = fs.mkdtempSync("./test-");
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(dir + "/extension");
  for (const f of [
    "host.js",
    "server.js",
    "measure.js",
    "devtools.js",
    "register.js",
    "reports.js",
    "visual.js",
    "design.js",
    "timeline.js",
    "storage.js",
    "extension/inspect.js",
  ])
    fs.copyFileSync(f, dir + "/" + f);
  const c = new Client({ name: "test", version: "1" });
  await c.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [dir + "/server.js"],
    }),
  );
  try {
    const { tools } = await c.listTools();
    const schema = tools.find((t) => t.name === "inspect_page").inputSchema
      .properties;
    assert.deepEqual(schema.action.enum, ["observe", "hover", "scroll"]);
    assert.equal(schema.durationMs.maximum, 8000);
    const invalid = await c.callTool({
      name: "inspect_page",
      arguments: { url: "http://127.0.0.1:47831/other" },
    });
    assert.equal(invalid.isError, true);
    assert.match(invalid.content[0].text, /HTTPS/);
    const get = async () =>
      (await c.callTool({ name: "get_selection", arguments: {} })).content[0]
        .text;
    assert.match(await get(), /No selection/);
    const value = { tag: "h1", styles: { fontSize: "180px" } };
    const b = Buffer.from(JSON.stringify(value)),
      h = Buffer.alloc(4);
    h.writeUInt32LE(b.length);
    const p = spawnSync(process.execPath, [dir + "/host.js"], {
      input: Buffer.concat([h, b]),
    });
    assert.equal(p.status, 0, String(p.stderr));
    assert.deepEqual(JSON.parse(await get()).selection, value);
    const next = Buffer.from(JSON.stringify({ ...value, tag: "h2" }));
    h.writeUInt32LE(next.length);
    spawnSync(process.execPath, [dir + "/host.js"], {
      input: Buffer.concat([h, next]),
    });
    assert.equal(JSON.parse(await get()).selection.tag, "h2");
  } finally {
    await c.close();
  }
});

test("reject oversized frames before reading payload", () => {
  const header = Buffer.alloc(4);
  header.writeUInt32LE(2097153);
  const result = spawnSync(process.execPath, ["host.js"], { input: header });
  assert.match(String(result.stderr), /Oversized message/);
});

test("reject truncated frames", () => {
  const result = spawnSync(process.execPath, ["host.js"], {
    input: Buffer.from([4, 0, 0, 0, 1]),
  });
  assert.match(String(result.stderr), /Incomplete frame/);
});

test("detect child animation and JS movement", async () => {
  await import("./extension/inspect.js");
  Object.assign(globalThis, {
    innerWidth: 800,
    innerHeight: 600,
    location: { origin: "https://example.org" },
    getComputedStyle: () => ({ getPropertyValue: () => "" }),
  });
  let x = 0;
  const child = {
    localName: "span",
    classList: [],
    getBoundingClientRect: () => ({ x: x++ }),
  };
  const root = {
    ...child,
    localName: "section",
    querySelectorAll: () => [child],
    getAnimations: ({ subtree }) =>
      subtree
        ? [
            {
              effect: {
                target: child,
                getTiming: () => ({}),
                getKeyframes: () => [],
              },
            },
          ]
        : [],
  };
  const result = await globalThis.inspectBuddy(root);
  assert.equal(result.motion[0].target, 1);
  assert.ok(result.changes.some((c) => c.index === 1 && c.property === "x"));
});

test("timeline tracks preserve missing frames and independent ranges", async () => {
  const { timelineTracks } = await import("./timeline.js");
  const points = [0, 0.5, 1].map((v, i) => ({
    x: 100 * v,
    animations: i ? [{ id: 1, name: "slide", progress: v }] : [],
  }));
  const tracks = timelineTracks(points);
  assert.deepEqual(
    tracks.map((t) => t.plot),
    ["▁▅█", "·▁█"],
  );
});

test("unequal crop extents count only pixels present in either input", async () => {
  const { PNG } = await import("pngjs");
  const { comparePixels } = await import("./visual.js");
  const blank = (width, height) => PNG.sync.write(new PNG({ width, height }));
  const report = comparePixels(blank(3, 1), blank(1, 3));
  assert.equal(report.total, 5);
  assert.equal(report.changed, 4);
  assert.equal(report.percent, 80);
});

import { cursorConfig } from "./cursor.js";

test("Cursor setup preserves comments, unrelated tools, and trailing commas", (t) => {
  const dir = fs.mkdtempSync("./test-");
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const path = dir + "/mcp.json";
  fs.writeFileSync(
    path,
    '{"mcpServers":{/*keep*/"other":{"command":"sample"},}}',
  );
  const entry = { command: "node", args: ["path with spaces/server.js"] };
  cursorConfig(dir).write(entry);
  assert.deepEqual(cursorConfig(dir).entry, entry);
  cursorConfig(dir).write(undefined);
  const after = fs.readFileSync(path, "utf8");
  assert.match(after, /keep/);
  assert.match(after, /sample/);
  assert.equal(cursorConfig(dir).entry, undefined);
});

test("Cursor setup refuses invalid settings and concurrent edits", (t) => {
  const dir = fs.mkdtempSync("./test-");
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const path = dir + "/mcp.json";
  const edit = cursorConfig(dir);
  fs.writeFileSync(path, "{invalid");
  assert.throws(() => edit.write({ command: "node" }), /changed/);
  assert.throws(() => cursorConfig(dir), /Invalid/);
  assert.equal(fs.readFileSync(path, "utf8"), "{invalid");
});
