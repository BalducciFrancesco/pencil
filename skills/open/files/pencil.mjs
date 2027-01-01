#!/usr/bin/env node
// Pencil: comment on your local website, collect the comments in todo.md.
//   node .pencil/pencil.mjs serve <port of your site> [port of the pencil, default 4400]
//   node .pencil/pencil.mjs add <high|medium|low> [where]      (the comment comes from stdin)
//   node .pencil/pencil.mjs set <id> <TODO|UNSURE|DONE> [high|medium|low]   (the note comes from stdin)
// Everything lives in this folder: delete it to remove the pencil.
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import { fileURLToPath } from "node:url";

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const TODO = file("todo.md");
const HEAD = "# Todo\n\n| ID | Status | Priority | Todo | Where | Note |\n|---|---|---|---|---|---|\n";
const PRIORITIES = ["high", "medium", "low"], STATUSES = ["TODO", "UNSURE", "DONE"];

// ---------- todo.md ----------

const cell = (s, max) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max).replace(/\\/g, "\\\\").replace(/\|/g, "\\|");
const oneOf = (list, v) => { if (!list.includes(v)) throw new Error(`"${v}" is not one of: ${list.join(", ")}`); return v; };
const read = () => (fs.existsSync(TODO) ? fs.readFileSync(TODO, "utf8") : HEAD);

function add(text, priority = "medium", where = "") {
  if (!text?.trim()) throw new Error("the comment is empty");
  const all = read();
  const id = Math.max(0, ...[...all.matchAll(/^\| *(\d+) *\|/gm)].map((m) => +m[1])) + 1;
  const row = [id, "TODO", oneOf(PRIORITIES, priority), cell(text, 2000), cell(where, 300), ""];
  fs.writeFileSync(TODO, `${all.trimEnd()}\n| ${row.join(" | ")} |\n`);
  return id;
}

function set(id, status, priority, note) {
  oneOf(STATUSES, status);
  if (priority) oneOf(PRIORITIES, priority);
  let found = false;
  const lines = read().split("\n").map((line) => {
    const c = line.split(/(?<!\\)\|/).map((s) => s.trim());  // ["", id, status, priority, todo, where, note, ""]
    if (c.length !== 8 || c[1] !== String(id)) return line;
    found = true;
    return `| ${[id, status, priority || c[3], c[4], c[5], note.trim() ? cell(note, 500) : c[6]].join(" | ")} |`;
  });
  if (!found) throw new Error(`there is no todo ${id}`);
  fs.writeFileSync(TODO, lines.join("\n"));
}

// ---------- the site, with the pencil on top ----------

function serve(sitePort, port) {
  const site = `localhost:${sitePort}`;
  const local = (host = "") => ["localhost", "127.0.0.1", "[::1]"].includes(host.replace(/:\d+$/, ""));
  // The site must see its own address, or its checks on Host and Origin would fail.
  const forward = (h) => {
    const out = { ...h, host: site };
    for (const k of ["origin", "referer"]) if (out[k]) out[k] = out[k].replace(`http://${h.host}`, `http://${site}`);
    return out;
  };

  const server = http.createServer((req, res) => {
    const reply = (code, body = "", type = "text/plain") => res.writeHead(code, { "content-type": `${type}; charset=utf-8`, "cache-control": "no-store" }).end(body);
    if (!local(req.headers.host)) return reply(403, "local only");
    if (req.url === "/__pencil/pencil.js") return reply(200, fs.readFileSync(file("pencil.js")), "text/javascript");
    if (req.url === "/__pencil/todo") {
      // Other websites can't send this header: the browser asks for permission first, and it is never given.
      if (req.method !== "POST" || req.headers["x-pencil"] !== "1") return reply(403, "forbidden");
      let body = "";
      req.setEncoding("utf8").on("data", (d) => { body += d; if (body.length > 20000) req.destroy(); }).on("end", () => {
        try { const { text, priority, where } = JSON.parse(body); reply(200, String(add(text, priority, where))); }
        catch (e) { reply(400, e.message); }
      });
      return;
    }
    const page = req.headers["sec-fetch-dest"] === "document";
    const headers = forward(req.headers);
    if (page) headers["accept-encoding"] = "identity";
    const up = http.request({ host: "localhost", port: sitePort, method: req.method, path: req.url, headers }, (r) => {
      const h = { ...r.headers };
      if (h.location) h.location = h.location.replace(`http://${site}`, `http://${req.headers.host}`);
      const inject = page && req.method === "GET" && /text\/html/.test(h["content-type"]) && !h["content-encoding"] && r.statusCode !== 304;
      if (inject) delete h["content-length"];
      res.writeHead(r.statusCode, h);
      r.on("error", () => res.destroy());
      r.pipe(res, { end: !inject });
      if (inject) r.on("end", () => res.end('<script src="/__pencil/pencil.js"></script>'));
    });
    up.on("error", () => (res.headersSent ? res.destroy() : reply(502, `Your site isn't answering on http://${site}. Start it, then reload.`)));
    res.on("close", () => up.destroy());
    req.pipe(up);
  });

  server.on("upgrade", (req, socket, head) => {  // WebSockets, used by live reload
    if (!local(req.headers.host)) return socket.destroy();
    const up = net.connect(sitePort, "localhost", () => {
      const h = Object.entries(forward(req.headers)).map(([k, v]) => `${k}: ${v}`).join("\r\n");
      up.write(`${req.method} ${req.url} HTTP/1.1\r\n${h}\r\n\r\n`);
      up.write(head);
      socket.pipe(up).pipe(socket);
    });
    for (const [a, b] of [[up, socket], [socket, up]]) a.on("error", () => b.destroy()).on("close", () => b.destroy());
  });

  server.on("error", (e) => { console.error(e.code === "EADDRINUSE" ? `Port ${port} is taken: pass another one as the last argument.` : e.message); process.exit(1); });
  server.listen(port, "127.0.0.1", () => console.log(`Your site with the pencil: http://localhost:${port}`));
}

// ---------- command line ----------

const [cmd, a, b, c] = process.argv.slice(2);
const stdin = () => (process.stdin.isTTY ? "" : fs.readFileSync(0, "utf8"));
try {
  if (cmd === "serve" && +a) serve(+a, +b || 4400);
  else if (cmd === "add") console.log(`Added todo ${add(stdin(), a, b)}`);
  else if (cmd === "set") { set(a, b, c, stdin()); console.log(`Todo ${a}: ${b}`); }
  else throw new Error("usage: pencil.mjs serve <port> | add <priority> [where] | set <id> <status> [priority]");
} catch (e) { console.error(e.message); process.exit(1); }
