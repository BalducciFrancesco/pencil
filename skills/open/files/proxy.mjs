// The proxy: shows your local website at a second address, with the pencil button added to each page.
//   node .pencil/proxy.mjs <port of your site, or folder of a plain HTML site> [port of the pencil, default 4400]
//
//   browser  <-->  this proxy (4400)  <-->  your site (e.g. 3000), or the files in the folder
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import { addTodo } from "./todo.mjs";

const BUTTON_FILE = new URL("button.js", import.meta.url);
const BUTTON_TAG = '<script src="/__pencil/button.js"></script>';
const MAX_COMMENT_SIZE = 20000;
// Browsers refuse scripts and styles without the right type. Anything else is sent without one.
const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
};

const site = process.argv[2] ?? "";
const sitePort = Number(site);
const siteFolder = !sitePort && fs.statSync(site, { throwIfNoEntry: false })?.isDirectory() ? path.resolve(site) : null;
const pencilPort = Number(process.argv[3]) || 4400;
if (!sitePort && !siteFolder) {
  console.error("usage: proxy.mjs <port or folder of your site> [port of the pencil]");
  process.exit(1);
}
const siteHost = `localhost:${sitePort}`;

const server = http.createServer((request, response) => {
  if (!isLocal(request.headers.host)) return reply(response, 403, "local only");
  if (request.url === "/__pencil/button.js") return sendButton(response);
  if (request.url === "/__pencil/todo") return saveComment(request, response);
  if (siteFolder) return sendFile(request, response);
  forwardToSite(request, response);
});
server.on("upgrade", forwardWebSocket);
server.on("error", (error) => {
  const portTaken = error.code === "EADDRINUSE";
  console.error(portTaken ? `Port ${pencilPort} is taken: pass another one as the last argument.` : error.message);
  process.exit(1);
});
server.listen(pencilPort, "127.0.0.1", () => {
  console.log(`Your site with the pencil: http://localhost:${pencilPort}`);
});

// ---------- The pencil's own addresses ----------

function sendButton(response) {
  reply(response, 200, fs.readFileSync(BUTTON_FILE), "text/javascript");
}

function saveComment(request, response) {
  // Other websites can't send this header: the browser asks for permission first, and it is never given.
  const sentByPencil = request.method === "POST" && request.headers["x-pencil"] === "1";
  if (!sentByPencil) return reply(response, 403, "forbidden");

  let body = "";
  request.setEncoding("utf8");
  request.on("data", (chunk) => {
    body += chunk;
    if (body.length > MAX_COMMENT_SIZE) request.destroy();
  });
  request.on("end", () => {
    try {
      const { text, priority, where } = JSON.parse(body);
      const id = addTodo(text, priority, where);
      reply(response, 200, String(id));
    } catch (error) {
      reply(response, 400, error.message);
    }
  });
}

function reply(response, status, body, type = "text/plain") {
  response.writeHead(status, {
    "content-type": `${type}; charset=utf-8`,
    "cache-control": "no-store",
  });
  response.end(body);
}

// ---------- Plain HTML sites: everything else is a file in the folder ----------

function sendFile(request, response) {
  const [urlPath] = request.url.split("?");
  let file;
  try {
    file = path.join(siteFolder, decodeURIComponent(urlPath));
    const isInFolder = file === siteFolder || file.startsWith(path.join(siteFolder, path.sep));
    if (!isInFolder) return reply(response, 403, "forbidden");

    if (fs.statSync(file).isDirectory()) {
      // Without the final slash, the page's relative links would point to the wrong folder.
      if (!urlPath.endsWith("/")) return response.writeHead(302, { location: `./${path.basename(urlPath)}/` }).end();
      file = path.join(file, "index.html");
    }

    const content = fs.readFileSync(file);
    const type = CONTENT_TYPES[path.extname(file).toLowerCase()];
    const isPage = request.headers["sec-fetch-dest"] === "document" && type === CONTENT_TYPES[".html"];
    response.writeHead(200, { "cache-control": "no-store", ...(type && { "content-type": type }) });
    response.end(isPage ? Buffer.concat([content, Buffer.from(BUTTON_TAG)]) : content);
  } catch {
    reply(response, 404, `Not found: ${urlPath}`);
  }
}

// ---------- Sites with their own server: everything else goes there ----------

function forwardToSite(request, response) {
  const isPage = request.headers["sec-fetch-dest"] === "document";
  const headers = headersForSite(request.headers);
  // The button can't be added to a compressed page.
  if (isPage) headers["accept-encoding"] = "identity";

  const siteRequest = http.request({
    host: "localhost",
    port: sitePort,
    method: request.method,
    path: request.url,
    headers,
  });

  siteRequest.on("response", (siteResponse) => {
    const addButton = isPage && request.method === "GET" && canAddButton(siteResponse);
    response.writeHead(siteResponse.statusCode, headersForBrowser(siteResponse.headers, request.headers.host, addButton));
    siteResponse.on("error", () => response.destroy());
    siteResponse.pipe(response, { end: !addButton });
    if (addButton) siteResponse.on("end", () => response.end(BUTTON_TAG));
  });

  siteRequest.on("error", () => {
    if (response.headersSent) return response.destroy();
    reply(response, 502, `Your site isn't answering on http://${siteHost}. Start it, then reload.`);
  });

  response.on("close", () => siteRequest.destroy());
  request.pipe(siteRequest);
}

function canAddButton(siteResponse) {
  const isHtml = /text\/html/.test(siteResponse.headers["content-type"]);
  const isCompressed = Boolean(siteResponse.headers["content-encoding"]);
  const isUnchanged = siteResponse.statusCode === 304; // has no body
  return isHtml && !isCompressed && !isUnchanged;
}

// The site must see its own address, or its checks on Host and Origin would fail.
function headersForSite(browserHeaders) {
  const headers = { ...browserHeaders, host: siteHost };
  for (const name of ["origin", "referer"]) {
    if (headers[name]) headers[name] = headers[name].replace(`http://${browserHeaders.host}`, `http://${siteHost}`);
  }
  return headers;
}

function headersForBrowser(siteHeaders, pencilHost, addButton) {
  const headers = { ...siteHeaders };
  // Redirects must stay on the pencil's address.
  if (headers.location) headers.location = headers.location.replace(`http://${siteHost}`, `http://${pencilHost}`);
  // The button makes the page longer than the site said.
  if (addButton) delete headers["content-length"];
  return headers;
}

// WebSockets are used by development servers to reload the page when the code changes.
function forwardWebSocket(request, browserSocket, firstBytes) {
  if (siteFolder || !isLocal(request.headers.host)) return browserSocket.destroy();

  const siteSocket = net.connect(sitePort, "localhost", () => {
    const headerLines = Object.entries(headersForSite(request.headers)).map(([name, value]) => `${name}: ${value}`);
    siteSocket.write(`${request.method} ${request.url} HTTP/1.1\r\n${headerLines.join("\r\n")}\r\n\r\n`);
    siteSocket.write(firstBytes);
    browserSocket.pipe(siteSocket);
    siteSocket.pipe(browserSocket);
  });

  closeTogether(siteSocket, browserSocket);
  closeTogether(browserSocket, siteSocket);
}

function closeTogether(socket, otherSocket) {
  socket.on("error", () => otherSocket.destroy());
  socket.on("close", () => otherSocket.destroy());
}

function isLocal(host = "") {
  const hostname = host.replace(/:\d+$/, "");
  return ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
}
