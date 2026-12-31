import fs from "node:fs";
import path from "node:path";
import { parse, modify, applyEdits } from "jsonc-parser";
import { randomUUID } from "node:crypto";

export function cursorConfig(dir) {
  const file = path.join(dir, "mcp.json");
  const read = () =>
    fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "{}";
  const raw = read(),
    errors = [];
  const data = parse(raw.replace(/^\uFEFF/, ""), errors, {
    allowTrailingComma: true,
  });
  const object = (v) => v && typeof v === "object" && !Array.isArray(v);
  if (
    errors.length ||
    !object(data) ||
    ("mcpServers" in data && !object(data.mcpServers))
  )
    throw Error("Invalid Cursor mcp.json. No changes made.");
  return {
    entry: data.mcpServers?.webbuddy,
    write(value) {
      const bom = raw.startsWith("\uFEFF") ? "\uFEFF" : "";
      const body = raw.slice(bom.length);
      const changes = modify(body, ["mcpServers", "webbuddy"], value, {
        formattingOptions: {
          insertSpaces: true,
          tabSize: 2,
          eol: raw.includes("\r\n") ? "\r\n" : "\n",
        },
      });
      const temp = file + "." + randomUUID() + ".tmp";
      if (read() !== raw)
        throw Error("Cursor settings changed. Retry the command.");
      fs.writeFileSync(temp, bom + applyEdits(body, changes), {
        flag: "wx",
        mode: 0o600,
      });
      try {
        fs.renameSync(temp, file);
      } finally {
        if (fs.existsSync(temp)) fs.unlinkSync(temp);
      }
    },
  };
}
