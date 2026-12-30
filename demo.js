import http from "node:http";
import fs from "node:fs";
const html = fs.readFileSync(new URL("demo.html", import.meta.url));
http
  .createServer((req, res) => {
    if (req.url !== "/") {
      res.writeHead(404);
      res.end();
      return;
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(html);
  })
  .listen(47831, "127.0.0.1", () => console.log("http://127.0.0.1:47831"));
