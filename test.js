import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
test("native message to MCP", async (t) => {
  const dir = fs.mkdtempSync("./test-");
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const f of ["host.js", "server.js", "storage.js"])
    fs.copyFileSync(f, dir + "/" + f);
  const c = new Client({ name: "test", version: "1" });
  await c.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [dir + "/server.js"],
    }),
  );
  try {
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
  header.writeUInt32LE(65537);
  const result = spawnSync(process.execPath, ["host.js"], { input: header });
  assert.match(String(result.stderr), /Oversized message/);
});

test("reject truncated frames", () => {
  const result = spawnSync(process.execPath, ["host.js"], {
    input: Buffer.from([4, 0, 0, 0, 1]),
  });
  assert.match(String(result.stderr), /Incomplete frame/);
});
