#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const [verb, client = "codex"] = process.argv.slice(2);
if (
  !["codex", "claude"].includes(client) ||
  !["install", "doctor"].includes(verb)
) {
  console.error("Usage: webbuddy install|doctor codex|claude");
  process.exit(2);
}
const config =
  client === "codex"
    ? process.env.CODEX_HOME || path.join(os.homedir(), ".codex")
    : process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude");
const base = path.resolve(config, "webbuddy-mcp");
const skill = path.resolve(config, "skills", "webbuddy");
const source = path.dirname(fileURLToPath(import.meta.url));
function cli(args, check = true) {
  let r = spawnSync(client, args, {
    encoding: "utf8",
    windowsHide: true,
    timeout: 30000,
  });
  if (r.error?.code === "ENOENT" && process.platform === "win32") {
    const entry =
      client === "codex"
        ? "@openai/codex/bin/codex.js"
        : "@anthropic-ai/claude-code/cli.js";
    const script = process.env.PATH.split(path.delimiter)
      .filter(Boolean)
      .map((dir) => path.join(dir, "node_modules", entry))
      .find((p) => fs.existsSync(p));
    if (script)
      r = spawnSync(process.execPath, [script, ...args], {
        encoding: "utf8",
        windowsHide: true,
        timeout: 30000,
      });
  }
  if (r.error) throw r.error;
  if (check && r.status !== 0) throw Error(r.stderr || "Client command failed");
  return r;
}
function install() {
  if (Number(process.versions.node.split(".")[0]) < 22)
    throw Error("Node 22+ required");
  cli(["--version"]);
  if (
    fs.existsSync(base) ||
    fs.existsSync(skill) ||
    cli(["mcp", "get", "webbuddy"], false).status === 0
  ) {
    throw Error(
      "Existing WebBuddy installation or skill detected. Kept it unchanged. Run webbuddy doctor " +
        client,
    );
  }
  fs.mkdirSync(config, { recursive: true });
  const staging = fs.mkdtempSync(path.join(config, "webbuddy-staging-"));
  const pkg = JSON.parse(fs.readFileSync(path.join(source, "package.json")));
  for (const name of ["package.json", ...pkg.files])
    fs.cpSync(path.join(source, name), path.join(staging, name), {
      recursive: true,
      errorOnExist: true,
      force: false,
    });
  const lock = path.join(source, "package-lock.json");
  if (fs.existsSync(lock))
    fs.copyFileSync(lock, path.join(staging, "package-lock.json"));
  const npm =
    process.env.npm_execpath ||
    path.resolve(
      path.dirname(process.execPath),
      "node_modules/npm/bin/npm-cli.js",
    );
  execFileSync(
    process.execPath,
    [
      npm,
      fs.existsSync(lock) ? "ci" : "install",
      "--omit=dev",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
    ],
    { cwd: staging, stdio: "inherit", windowsHide: true },
  );
  fs.renameSync(staging, base);
  const args =
    client === "claude" ? ["--transport", "stdio", "--scope", "user"] : [];
  cli([
    "mcp",
    "add",
    ...args,
    "webbuddy",
    "--",
    process.execPath,
    path.join(base, "server.js"),
  ]);
  fs.cpSync(path.join(base, "skills/webbuddy"), skill, {
    recursive: true,
    errorOnExist: true,
    force: false,
  });
  console.log("Registered WebBuddy for", client, "in", base);
  console.log(
    "Restart the client. For the optional Windows picker, run node setup.js from this folder.",
  );
}
try {
  if (verb === "install") install();
  else {
    const checks = {
      node: Number(process.versions.node.split(".")[0]) >= 22,
      registered: cli(["mcp", "get", "webbuddy"], false).status === 0,
      skill: fs.existsSync(path.join(skill, "SKILL.md")),
      managedServer: fs.existsSync(path.join(base, "server.js")),
    };
    console.table(checks);
    if (!checks.registered) process.exitCode = 1;
  }
} catch (error) {
  console.error("WebBuddy installation check failed.", error.message);
  process.exitCode = 1;
}
