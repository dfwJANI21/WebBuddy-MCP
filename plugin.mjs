// Claude copies the repository into an isolated plugin cache.
// Keep npm output off stdout, which carries the MCP protocol.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("./", import.meta.url));
if (
  !existsSync(
    new URL(
      "./node_modules/@modelcontextprotocol/sdk/package.json",
      import.meta.url,
    ),
  )
) {
  const opts = { cwd: root, stdio: ["ignore", 2, 2], windowsHide: true };
  const args = [
    "ci",
    "--ignore-scripts",
    "--omit=dev",
    "--no-fund",
    "--no-audit",
  ];
  if (process.platform === "win32")
    execFileSync("cmd.exe", ["/d", "/c", "npm.cmd", ...args], opts);
  else execFileSync("npm", args, opts);
}
await import("./server.js");
