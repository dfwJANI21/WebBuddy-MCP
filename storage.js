import fs from "node:fs";
export const file = new URL("selection.json", import.meta.url);
export function save(selection) {
  if (!selection?.tag || !selection.styles) throw Error("Invalid selection");
  const tmp = new URL("selection-" + process.pid + ".tmp", import.meta.url);
  fs.writeFileSync(tmp, JSON.stringify({ capturedAt: new Date(), selection }));
  fs.renameSync(tmp, file);
}
