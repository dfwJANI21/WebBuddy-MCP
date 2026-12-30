import http from "node:http";
import fs from "node:fs";
const demo = new URL("demo.html", import.meta.url);
http
  .createServer((req, res) => {
    if (req.url !== "/") {
      res.writeHead(404);
      res.end();
      return;
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(fs.readFileSync(demo));
  })
  .listen(47831, "127.0.0.1", () => console.log("http://127.0.0.1:47831"));
