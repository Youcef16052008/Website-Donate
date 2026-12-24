/**
 * Rebuilds the circular club logo and every app icon from the official logo image.
 *
 * Usage:
 *   node scripts/generate-icons.mjs                       # auto-picks public/brand/official-logo.jpeg | logo.(png|jpeg|jpg|svg|webp)
 *   node scripts/generate-icons.mjs "C:\path\logo.jpeg"   # use a specific official logo file
 *
 * Outputs: public/brand/logo.png (640x640, circular with transparent corners),
 * public/icons/*, src/app/icon.png, src/app/apple-icon.png.
 * `sharp` comes with Next.js.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_NAMES = ["official-logo.jpeg", "official-logo.jpg", "logo.png", "logo.jpeg", "logo.jpg", "logo.svg", "logo.webp"];

async function resolveSource(arg) {
  if (arg) return { buffer: await readFile(arg), label: arg };
  for (const name of SOURCE_NAMES) {
    const p = path.join(root, "public/brand", name);
    try {
      return { buffer: await readFile(p), label: `public/brand/${name}` };
    } catch {
      // try next
    }
  }
  throw new Error(`No logo found in public/brand/. Expected one of: ${SOURCE_NAMES.join(", ")}`);
}

const { buffer: source, label } = await resolveSource(process.argv[2]);
console.log(`Source: ${label}`);

const sourceMeta = await sharp(source, { density: 1200 }).metadata();
const isSvg = sourceMeta.format === "svg";

/** Tight square crop around the non-white circular emblem of a raster source. */
async function tightSquare(input) {
  const { data, info } = await sharp(input)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels;
      if (Math.min(data[i], data[i + 1], data[i + 2]) < 225) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) return { left: 0, top: 0, width, height };
  const side = Math.min(width, height, Math.ceil(Math.max(maxX - minX, maxY - minY) * 1.04));
  const left = Math.max(0, Math.min(width - side, Math.round((minX + maxX - side) / 2)));
  const top = Math.max(0, Math.min(height - side, Math.round((minY + maxY - side) / 2)));
  return { left, top, width: side, height: side };
}

const crop = isSvg ? null : await tightSquare(source);
const prepared = await sharp(source, { density: 1200 })
  .extract(crop ?? undefined)
  .resize(640, 640, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } })
  .png()
  .toBuffer();

/** Circular alpha mask: transparent outer corners, so no white square on dark surfaces. */
const circleMask = await sharp({
  create: {
    width: 640,
    height: 640,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  },
})
  .composite([
    {
      input: Buffer.from(
        `<svg width="640" height="640"><circle cx="320" cy="320" r="320" fill="#ffffff"/></svg>`,
      ),
      gravity: "centre",
    },
  ])
  .png()
  .toBuffer();

const logo = await sharp(prepared)
  .ensureAlpha()
  .composite([{ input: circleMask, blend: "dest-in" }])
  .png({ compressionLevel: 9 })
  .toBuffer();

await mkdir(path.join(root, "public/icons"), { recursive: true });
await writeFile(path.join(root, "public/brand/logo.png"), logo);
console.log("public/brand/logo.png (640x640, circular, transparent corners)");

/** Draws the circular logo centred on a solid background. `scale` is the share of the canvas it fills. */
async function icon(size, scale, background) {
  const inner = Math.round(size * scale);
  const scaled = await sharp(logo).resize(inner, inner).png().toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: scaled, gravity: "centre" }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };
const OBSIDIAN = { r: 9, g: 15, b: 30, alpha: 1 };
const TRANSPARENT = { r: 255, g: 255, b: 255, alpha: 0 };

const outputs = [
  ["public/icons/icon-192.png", 192, 0.86, WHITE],
  ["public/icons/icon-512.png", 512, 0.86, WHITE],
  // Android crops maskable icons to a circle, so keep the logo inside the safe zone.
  ["public/icons/maskable-512.png", 512, 0.62, OBSIDIAN],
  ["src/app/icon.png", 96, 1, TRANSPARENT],
  ["src/app/apple-icon.png", 180, 0.82, WHITE],
];

for (const [file, size, scale, background] of outputs) {
  await writeFile(path.join(root, file), await icon(size, scale, background));
  console.log(`${file} (${size}x${size})`);
}
