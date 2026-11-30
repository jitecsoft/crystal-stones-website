/**
 * Builds the browser-tab icon from the existing Crystal Stones "CS" monogram.
 * Run with: node scripts/generate-favicon.mjs
 */
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";

const SOURCE = "public/images/brand/crystal-stones-monogram.png";
const OUT_DIR = "app";
const INSET = 0.06;

async function squarePng(size) {
  const inner = Math.round(size * (1 - INSET * 2));
  const mark = await sharp(SOURCE)
    .resize(inner, inner, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      kernel: "lanczos3",
    })
    .png()
    .toBuffer();

  return sharp({
    create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: mark, gravity: "center" }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** Packs PNG buffers into a multi-size .ico (PNG-in-ICO, supported by every current browser). */
function packIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  const entries = Buffer.alloc(16 * images.length);
  let offset = 6 + 16 * images.length;

  images.forEach(({ size, data }, index) => {
    const at = index * 16;
    entries.writeUInt8(size >= 256 ? 0 : size, at);
    entries.writeUInt8(size >= 256 ? 0 : size, at + 1);
    entries.writeUInt8(0, at + 2);
    entries.writeUInt8(0, at + 3);
    entries.writeUInt16LE(1, at + 4);
    entries.writeUInt16LE(32, at + 6);
    entries.writeUInt32LE(data.length, at + 8);
    entries.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });

  return Buffer.concat([header, entries, ...images.map((image) => image.data)]);
}

await mkdir(OUT_DIR, { recursive: true });

const icon = await squarePng(256);
await writeFile(`${OUT_DIR}/icon.png`, icon);
await writeFile(`${OUT_DIR}/apple-icon.png`, await squarePng(180));

const icoImages = await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await squarePng(size) })));
await writeFile(`${OUT_DIR}/favicon.ico`, packIco(icoImages));

console.log("Wrote app/icon.png, app/apple-icon.png and app/favicon.ico");
