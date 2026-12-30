import { generateKeyPairSync, createHash } from "node:crypto";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const manifest = JSON.parse(fs.readFileSync("extension/manifest.json"));
manifest.key ??= generateKeyPairSync("rsa", { modulusLength: 2048 })
  .publicKey.export({ type: "spki", format: "der" })
  .toString("base64");
if (!JSON.parse(fs.readFileSync("extension/manifest.json")).key)
  fs.writeFileSync(
    "extension/manifest.json",
    JSON.stringify(manifest, null, 2),
  );
const id = createHash("sha256")
  .update(Buffer.from(manifest.key, "base64"))
  .digest("hex")
  .slice(0, 32)
  .replace(/./g, (c) => String.fromCharCode(97 + parseInt(c, 16)));
const root = process.cwd();
fs.writeFileSync(
  "host.cmd",
  '@echo off\r\n"' + process.execPath + '" "%~dp0host.js"\r\n',
);
fs.writeFileSync(
  "host.json",
  JSON.stringify({
    name: "local.webbuddy.inspect",
    description: "WebBuddy picker",
    path: root + "\\host.cmd",
    type: "stdio",
    allowed_origins: ["chrome-extension://" + id + "/"],
  }),
);
for (const browser of ["Google\\Chrome", "Microsoft\\Edge"]) {
  execFileSync("reg.exe", [
    "add",
    "HKCU\\Software\\" +
      browser +
      "\\NativeMessagingHosts\\local.webbuddy.inspect",
    "/ve",
    "/t",
    "REG_SZ",
    "/d",
    root + "\\host.json",
    "/f",
  ]);
}
console.log("Load unpacked:", root + "\\extension", id);
