/**
 * Rebuilds every app icon from the club logo.
 *
 * Usage:
 *   node scripts/generate-icons.mjs                       # auto-picks public/brand/logo.(svg|png|jpg|jpeg|webp)
 *   node scripts/generate-icons.mjs "C:\path\logo.jpeg"   # use your official logo file (PNG/JPG/SVG)
 *
 * Tip: drop the official A.J.A.S red/green logo into public/brand/ as logo.svg|png|jpg,
 * or pass its path. Outputs: public/icons/*, src/app/icon.png, src/app/apple-icon.png,
 * and public/brand/logo.png (used by PDF certificates). `sharp` comes with Next.js.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function resolveSource(arg) {
  if (arg) return { buffer: await readFile(arg), label: arg };
  for (const name of ["logo.svg", "logo.png", "logo.jpg", "logo.jpeg", "logo.webp"]) {
    try {
      const p = path.join(root, "public/brand", name);
      return { buffer: await readFile(p), label: `public/brand/${name}` };
    } catch {
      // try next
    }
  }
  throw new Error("No logo found. Put public/brand/logo.(svg|png|jpg) or pass a file path.");
}

const { buffer: source, label } = await resolveSource(process.argv[2]);
console.log(`Source: ${label}`);

/** Draws the logo centred on a white square. `scale` is the share of the canvas it fills. */
async function icon(size, scale) {
  const inner = Math.round(size * scale);
  const logo = await sharp(source, { density: 1200 })
    .resize(inner, inner, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } })
    .png()
    .toBuffer();

  return sharp({ create: { width: size, height: size, channels: 4, background: "#ffffff" } })
    .composite([{ input: logo, gravity: "centre" }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

const outputs = [
  ["public/icons/icon-192.png", 192, 0.86],
  ["public/icons/icon-512.png", 512, 0.86],
  // Android crops maskable icons to a circle, so the logo stays inside the safe zone.
  ["public/icons/maskable-512.png", 512, 0.64],
  ["src/app/icon.png", 96, 1],
  ["src/app/apple-icon.png", 180, 0.82],
];

await mkdir(path.join(root, "public/icons"), { recursive: true });

for (const [file, size, scale] of outputs) {
  await writeFile(path.join(root, file), await icon(size, scale));
  console.log(`${file} (${size}x${size})`);
}

// Used by the PDF certificate, which cannot embed SVG.
const png = await sharp(source, { density: 1200 })
  .resize(640, 640, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } })
  .png({ compressionLevel: 9 })
  .toBuffer();
await writeFile(path.join(root, "public/brand/logo.png"), png);
console.log("public/brand/logo.png (640x640)");
