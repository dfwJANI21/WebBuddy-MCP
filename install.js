#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { cursorConfig } from "./cursor.js";
const [verb, client = "codex"] = process.argv.slice(2);
const source = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(fs.readFileSync(path.join(source, "package.json")));
const config = path.resolve(
  {
    codex: process.env.CODEX_HOME,
    claude: process.env.CLAUDE_CONFIG_DIR,
    cursor: process.env.WEBBUDDY_CURSOR_HOME,
  }[client] || path.join(os.homedir(), "." + client),
);
const base = path.join(config, "webbuddy-mcp");
const skill = path.join(config, "skills", "webbuddy");
const server = path.join(base, "server.js");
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
function registration() {
  if (client === "cursor") {
    const { entry } = cursorConfig(config);
    return {
      registered: entry !== undefined,
      owned:
        entry?.command === process.execPath &&
        entry?.args?.length === 1 &&
        entry.args[0] === server,
    };
  }
  cli(["--version"]);
  const result = cli(
    ["mcp", "get", "webbuddy", ...(client === "codex" ? ["--json"] : [])],
    false,
  );
  if (result.status !== 0) {
    if (
      !/not found|no mcp server|no server|does not exist|not configured|could not find/i.test(
        result.stderr + result.stdout,
      )
    )
      throw Error(
        "Unable to check existing MCP registration: " + result.stderr,
      );
    return { registered: false, owned: false };
  }
  if (client === "codex") {
    const transport = JSON.parse(result.stdout).transport;
    return {
      registered: true,
      owned: transport?.args?.[0] === server && transport.args.length === 1,
    };
  }
  return {
    registered: true,
    owned:
      result.stdout
        .split(/\r?\n/)
        .some((line) => line.trim() === "Args: " + server) &&
      /Scope:\s*User/i.test(result.stdout),
  };
}
function register(remove = false) {
  if (client === "cursor") {
    cursorConfig(config).write(
      remove ? undefined : { command: process.execPath, args: [server] },
    );
    return;
  }
  const scope = client === "claude" ? ["--scope", "user"] : [];
  if (remove) cli(["mcp", "remove", ...scope, "webbuddy"]);
  else
    cli(["mcp", "add", ...scope, "webbuddy", "--", process.execPath, server]);
}
function stage() {
  fs.mkdirSync(config, { recursive: true });
  const temp = fs.mkdtempSync(path.join(config, "webbuddy-staging-"));
  for (const name of ["package.json", ...pkg.files]) {
    const dest = path.join(temp, name);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(source, name), dest);
  }
  const lock = path.join(source, "package-lock.json");
  if (fs.existsSync(lock))
    fs.copyFileSync(lock, path.join(temp, "package-lock.json"));
  const npm =
    process.env.npm_execpath ||
    path.resolve(
      path.dirname(process.execPath),
      "node_modules/npm/bin/npm-cli.js",
    );
  const args = [
    fs.existsSync(lock) ? "ci" : "install",
    "--omit=dev",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
  ];
  const opts = { cwd: temp, stdio: "inherit", windowsHide: true };
  if (fs.existsSync(npm)) execFileSync(process.execPath, [npm, ...args], opts);
  else if (process.platform === "win32")
    execFileSync("cmd.exe", ["/d", "/c", "npm.cmd", ...args], opts);
  else execFileSync("npm", args, opts);
  fs.writeFileSync(path.join(temp, ".managed"), client);
  return temp;
}
function run() {
  if (
    !["codex", "cursor", "claude"].includes(client) ||
    !["install", "update", "uninstall", "doctor"].includes(verb)
  ) {
    console.log(
      "Usage: webbuddy install|doctor|update|uninstall [codex|cursor|claude]",
    );
    if (verb && !["--help", "-h"].includes(verb)) process.exitCode = 2;
    return;
  }
  const { registered, owned } = registration();
  const checks = {
    node: Number(process.versions.node.split(".")[0]) >= 22,
    registered,
    skill: fs.existsSync(path.join(skill, "SKILL.md")),
    managedServer: owned && fs.existsSync(server),
  };
  if (verb === "doctor") {
    console.table(checks);
    if (checks.managedServer) console.log("Server:", server);
    if (
      !registered ||
      !checks.node ||
      (owned && (!checks.skill || !checks.managedServer))
    )
      process.exitCode = 1;
    return;
  }
  if (!checks.node) throw Error("Node 22+ required");
  if (
    verb === "install" &&
    (registered || fs.existsSync(base) || fs.existsSync(skill))
  )
    throw Error(
      "Existing WebBuddy files or registration detected. Kept unchanged. Run doctor.",
    );
  if (verb !== "install") {
    if (
      !owned ||
      !fs.existsSync(server) ||
      !fs.existsSync(path.join(base, ".managed")) ||
      fs.readFileSync(path.join(base, ".managed"), "utf8") !== client
    )
      throw Error(
        "Only a verified managed installation can be changed. Manual registration left untouched.",
      );
    for (const dir of [base, skill])
      if (fs.existsSync(dir) && fs.lstatSync(dir).isSymbolicLink())
        throw Error("Refusing to move a linked folder.");
  }
  const temp = verb === "uninstall" ? null : stage();
  const backup =
    verb === "install"
      ? null
      : fs.mkdtempSync(path.join(config, "webbuddy-backup-"));
  const moves = [];
  function move(a, b) {
    fs.renameSync(a, b);
    moves.push([a, b]);
  }
  try {
    if (backup) {
      move(base, path.join(backup, "server"));
      if (fs.existsSync(skill)) move(skill, path.join(backup, "skill"));
    }
    if (temp) {
      move(temp, base);
      fs.mkdirSync(path.dirname(skill), { recursive: true });
      const incoming = fs.mkdtempSync(path.join(config, "webbuddy-skill-"));
      fs.cpSync(path.join(base, "skills/webbuddy"), incoming, {
        recursive: true,
      });
      move(incoming, skill);
      if (backup)
        for (const name of ["host.json", "host.cmd", "selection.json"]) {
          const saved = path.join(backup, "server", name);
          if (fs.existsSync(saved)) move(saved, path.join(base, name));
        }
    }
    if (verb !== "update") register(verb === "uninstall");
  } catch (error) {
    for (const [a, b] of moves.reverse()) fs.renameSync(b, a);
    throw error;
  }
  if (backup) console.log("Previous files retained privately in", backup);
  if (temp)
    console.log(
      "WebBuddy",
      pkg.version,
      "ready for",
      client,
      "in",
      base,
      "\nRestart your client. Optional Windows picker: run node setup.js in that folder.",
    );
  else
    console.log(
      "Disconnected WebBuddy. If installed, remove the optional browser extension and its native host registration separately.",
    );
}
try {
  if (verb === "serve") await import("./server.js");
  else if (verb === "--version") console.log(pkg.version);
  else run();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
