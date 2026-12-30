import fs from "node:fs";
import { save } from "./storage.js";
function read(n) {
  const b = Buffer.alloc(n);
  for (let i = 0; i < n; ) {
    const count = fs.readSync(0, b, i, n - i, null);
    if (!count) throw Error("Incomplete frame");
    i += count;
  }
  return b;
}
const n = read(4).readUInt32LE();
if (n > 2097152) throw Error("Oversized message");
save(JSON.parse(read(n)));
const body = Buffer.from('{"ok":true}');
const header = Buffer.alloc(4);
header.writeUInt32LE(body.length);
process.stdout.write(Buffer.concat([header, body]));
