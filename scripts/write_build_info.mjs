// Writes web/v3/build-info.json and web/s2/build-info.json from git (commit, commit_short, branch, built_at).
// Run it from a checkout BEFORE packaging (the package carries no .git). The gateway serves these static files at
// /v3/build-info.json and /s2/build-info.json; both files are ignored by git and added to the archive with `git archive --add-file`.
// Usage: node scripts/write_build_info.mjs [repo-root]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
const git = (...args) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

let commit, branch, dirty;
try {
  commit = git("rev-parse", "HEAD");
  branch = git("rev-parse", "--abbrev-ref", "HEAD");
  dirty = git("status", "--porcelain").length > 0;
} catch (e) {
  console.error(`write_build_info: could not read git in ${root}: ${String(e.stderr || e.message).trim()}`);
  process.exit(1);
}
const info = { commit, commit_short: commit.slice(0, 7), branch, dirty, built_at: new Date().toISOString() };
const targets = ["web/v3/build-info.json", "web/s2/build-info.json"].map((r) => path.join(root, r));
for (const f of targets) {
  fs.writeFileSync(f, `${JSON.stringify(info, null, 2)}\n`);
  console.log(`wrote ${path.relative(root, f)}`);
}
console.log(JSON.stringify(info));
