// Phase 3 asset audit: dimensions + SHA-256 for every brand/pillar/mission image,
// flagging duplicate hashes. Run: node scripts/asset-report.mjs
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import sharp from "sharp";

const root = process.cwd();
const dirs = ["public/brand", "public/images/pillars", "public/images/missions"];
const seen = new Map();
const duplicates = [];
const rows = [];

for (const dir of dirs) {
  const abs = join(root, dir);
  for (const name of readdirSync(abs).sort()) {
    const file = join(abs, name);
    if (!statSync(file).isFile()) continue;
    const bytes = readFileSync(file);
    const sha = createHash("sha256").update(bytes).digest("hex");
    const meta = await sharp(file).metadata();
    const path = relative(root, file).replaceAll("\\", "/");
    rows.push({ path, width: meta.width, height: meta.height, format: meta.format, bytes: bytes.length, sha });
    if (seen.has(sha)) duplicates.push([seen.get(sha), path, sha]);
    seen.set(sha, path);
  }
}

console.log("PATH | DIMENSIONS | FORMAT | BYTES | SHA256");
for (const r of rows) {
  console.log(`${r.path} | ${r.width}x${r.height} | ${r.format} | ${r.bytes} | ${r.sha}`);
}
console.log(`\nTotal files: ${rows.length}`);
console.log(`Duplicate hashes: ${duplicates.length}`);
for (const [a, b, sha] of duplicates) console.log(`  DUP ${a} == ${b} (${sha})`);

// Every cover referenced by the seed and the stock picker must exist.
const optionsSrc = readFileSync(join(root, "src/lib/options.ts"), "utf8");
const seedSrc = readFileSync(join(root, "src/db/seed.ts"), "utf8");
const referenced = new Set([
  ...[...optionsSrc.matchAll(/"(\/images\/missions\/[^"]+)"/g)].map((m) => m[1]),
  ...[...seedSrc.matchAll(/"(\/images\/missions\/[^"]+)"/g)].map((m) => m[1]),
]);
const missing = [...referenced].filter((p) => !rows.some((r) => r.path === `public${p}`)).sort();
console.log(`Referenced covers: ${referenced.size}`);
console.log(`Missing covers: ${missing.length}${missing.length ? ` -> ${missing.join(", ")}` : ""}`);

const logo = rows.find((r) => r.path === "public/brand/logo.png");
console.log(`\nLogo: ${logo?.width}x${logo?.height} ${logo?.format} ${logo?.bytes} bytes`);
const blood = rows.find((r) => r.path === "public/images/missions/blood-drive.jpg");
console.log(`blood-drive.jpg sha256: ${blood?.sha}`);
