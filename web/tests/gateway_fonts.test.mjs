// The gateway serves the self-hosted fonts (web/v3/fonts) with the right MIME types, so no page needs a third-party font host.
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); });
    s.on("error", reject);
  });
}

test("gateway serves /v3/fonts/fonts.css, woff2 files and OFL.txt; CSS has no third-party host", async () => {
  const port = await freePort();
  const child = spawn(process.execPath, [path.join(REPO_ROOT, "scripts", "gateway.mjs"), REPO_ROOT, String(port), "1"], { stdio: ["ignore", "pipe", "inherit"] });
  try {
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("gateway did not start")), 8000);
      child.stdout.on("data", (d) => { if (String(d).includes("gateway http")) { clearTimeout(t); resolve(); } });
      child.on("error", reject);
    });
    const base = `http://127.0.0.1:${port}`;
    const css = await fetch(`${base}/v3/fonts/fonts.css`);
    assert.equal(css.status, 200);
    assert.match(css.headers.get("content-type"), /text\/css/);
    const cssText = await css.text();
    assert.doesNotMatch(cssText, /https?:\/\//, "fonts.css must not reference any external host");
    const files = [...cssText.matchAll(/url\("\.\/([^"]+\.woff2)"\)/g)].map((m) => m[1]);
    assert.ok(files.length >= 8, "fonts.css must declare the woff2 faces");
    for (const f of files) {
      assert.ok(fs.existsSync(path.join(REPO_ROOT, "web", "v3", "fonts", f)), `missing font file ${f}`);
    }
    const w = await fetch(`${base}/v3/fonts/${files[0]}`);
    assert.equal(w.status, 200);
    assert.equal(w.headers.get("content-type"), "font/woff2");
    const ofl = await fetch(`${base}/v3/fonts/OFL.txt`);
    assert.equal(ofl.status, 200);
    assert.match(await ofl.text(), /SIL Open Font License/);
  } finally {
    child.kill();
  }
});

test("no front-end source references fonts.googleapis.com or fonts.gstatic.com", () => {
  const roots = ["web", "landing"].map((d) => path.join(REPO_ROOT, d));
  const hits = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name === "vendor" || e.name === "tests") continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(html|css|mjs|js|json)$/.test(e.name) && /fonts\.(googleapis|gstatic)\.com/.test(fs.readFileSync(p, "utf8"))) hits.push(path.relative(REPO_ROOT, p));
    }
  };
  roots.forEach(walk);
  assert.deepEqual(hits, []);
});
