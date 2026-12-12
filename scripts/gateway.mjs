// Local gateway for manual testing: serves web/v3 at /v3/*, web/s2 at /s2/*, landing at /, proxies /api/v3/*, /api/console/v1/* and /api/agentic/v1/* to the API.
// Usage: node scripts/gateway.mjs <repo-root> <port> [api-port]
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import http from "node:http"; import path from "node:path";
const root = path.resolve(process.argv[2] || "."); const port = +process.argv[3] || 8080; const apiPort = +process.argv[4] || 8000;
// Local by default; the public demo container sets ELO_GATEWAY_HOST=0.0.0.0 and ELO_API_HOST=<api service name>.
const bindHost = process.env.ELO_GATEWAY_HOST || "127.0.0.1"; const apiHost = process.env.ELO_API_HOST || "127.0.0.1";
const mime = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".mp4": "video/mp4", ".webm": "video/webm", ".wasm": "application/wasm", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8", ".task": "application/octet-stream" };
// Revision of the running tree, so the build under homologation can be confirmed (served at /v3/build-info.json).
function buildInfo() {
  const git = (...a) => { try { return execFileSync("git", ["-C", root, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };
  const commit = git("rev-parse", "HEAD");
  return { commit, commit_short: commit.slice(0, 7), branch: git("rev-parse", "--abbrev-ref", "HEAD"), dirty: git("status", "--porcelain").length > 0 };
}
// Landing media (hero loop): cacheable and with byte ranges, which Safari/iOS requires to play <video>.
function serveMedia(req, res, base, rel) {
  const f = path.join(base, rel);
  if (!rel || !f.startsWith(base + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("404"); return; }
  const size = fs.statSync(f).size, type = mime[path.extname(f)] || "application/octet-stream";
  const head = { "content-type": type, "accept-ranges": "bytes", "cache-control": "public, max-age=86400" };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  if (m && (m[1] || m[2])) {
    let start = m[1] ? +m[1] : size - +m[2], end = m[1] && m[2] ? +m[2] : size - 1;
    if (start < 0) start = 0; if (end >= size) end = size - 1;
    if (start > end) { res.writeHead(416, { "content-range": `bytes */${size}` }); res.end(); return; }
    res.writeHead(206, { ...head, "content-range": `bytes ${start}-${end}/${size}`, "content-length": end - start + 1 });
    if (req.method === "HEAD") { res.end(); return; }
    fs.createReadStream(f, { start, end }).pipe(res); return;
  }
  res.writeHead(200, { ...head, "content-length": size });
  if (req.method === "HEAD") { res.end(); return; }
  fs.createReadStream(f).pipe(res);
}
function serve(res, base, rel) {
  const f = path.join(base, rel || "index.html");
  if (!f.startsWith(base) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("404"); return; }
  res.writeHead(200, { "content-type": mime[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" });
  fs.createReadStream(f).pipe(res);
}
http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname.startsWith("/api/v3/") || u.pathname.startsWith("/api/console/v1/") || u.pathname.startsWith("/api/agentic/v1/")) {
    try {
      const chunks = []; for await (const c of req) chunks.push(c);
      const headers = {}; for (const [k, v] of Object.entries(req.headers)) if (!["host", "content-length"].includes(k) && typeof v === "string") headers[k] = v;
      const r = await fetch(`http://${apiHost}:${apiPort}${u.pathname}${u.search}`, { method: req.method, headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) });
      // Idempotency headers (contracts 3.1.0) must survive the proxy in the response direction.
      const out = { "content-type": r.headers.get("content-type") || "application/json" };
      for (const h of ["idempotency-replayed", "idempotency-retention-days"]) if (r.headers.get(h) !== null) out[h] = r.headers.get(h);
      res.writeHead(r.status, out);
      res.end(Buffer.from(await r.arrayBuffer()));
    } catch (e) { res.writeHead(502); res.end("API indisponível: " + e.message); }
    return;
  }
  // Public synthetic demo only: published when the operator sets both variables; absent (404) otherwise.
  if (u.pathname === "/v3/demo-login.json") {
    const username = process.env.ELO_DEMO_PREFILL_USER, password = process.env.ELO_DEMO_PREFILL_PASSWORD;
    if (!username || !password) { res.writeHead(404); res.end("404"); return; }
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify({ username, password })); return;
  }
  // build-info: the packaged tree has no .git, so the static file written by scripts/write_build_info.mjs before packing wins
  // (web/v3/build-info.json and web/s2/build-info.json). Without it (local runs from a checkout) the revision is read from git.
  if (u.pathname === "/v3/build-info.json" || u.pathname === "/s2/build-info.json") {
    const staticFile = path.join(root, "web", u.pathname.startsWith("/s2/") ? "s2" : "v3", "build-info.json");
    let body = null;
    try { const parsed = JSON.parse(fs.readFileSync(staticFile, "utf8")); if (parsed && typeof parsed.commit === "string" && parsed.commit) body = JSON.stringify(parsed); } catch { /* no static file: fall back to git */ }
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }); res.end(body ?? JSON.stringify(buildInfo())); return;
  }
  // Former counter route (D S1-07): keep it alive with a permanent redirect to the official route /s2/contador.html, keeping the query string (?return=rotina&demo=1).
  if (u.pathname === "/v3/contador.html") { res.writeHead(301, { location: `/s2/contador.html${u.search}` }); res.end(); return; }
  if (u.pathname.startsWith("/s2/")) return serve(res, path.join(root, "web", "s2"), u.pathname.slice(4));
  if (u.pathname.startsWith("/v3/")) return serve(res, path.join(root, "web", "v3"), u.pathname.slice(4));
  if (u.pathname === "/" || u.pathname === "/index.html") return serve(res, path.join(root, "landing"), "index.html");
  if (u.pathname === "/robots.txt" || u.pathname === "/sitemap.xml" || u.pathname === "/llms.txt") return serve(res, path.join(root, "landing"), u.pathname.slice(1));
  if (u.pathname.startsWith("/media/")) return serveMedia(req, res, path.join(root, "landing", "media"), u.pathname.slice(7));
  res.writeHead(404); res.end("404");
}).listen(port, bindHost, () => console.log(`gateway http://${bindHost}:${port}`));
