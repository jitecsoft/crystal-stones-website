/**
 * Stone image audit.
 *
 * Reads the real catalogue modules (through a small TypeScript require hook),
 * then reports:
 *   1. different named stones that resolve to the same image file
 *   2. missing credits, incorrect mappings and image dimensions
 *   3. image files that do not exist under public/
 *
 * Run with: node scripts/audit-stone-images.mjs
 * Exit code 1 when a hard problem is found, so CI can gate on it.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const ts = require("typescript");

// Resolve the "@/..." alias and let Node load .ts files directly.
const resolveFilename = require("module")._resolveFilename;
require("module")._resolveFilename = function resolve(request, ...args) {
  if (request.startsWith("@/")) request = path.join(root, request.slice(2));
  return resolveFilename.call(this, request, ...args);
};
require.extensions[".ts"] = function loadTypeScript(module, filename) {
  const source = fs.readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: filename,
  }).outputText;
  module._compile(output, filename);
};

const { importedMarbleVarieties } = require(path.join(root, "lib/imported-marble.ts"));
const { materials } = require(path.join(root, "lib/materials.ts"));
const { fallbackCoverForProduct } = require(path.join(root, "lib/products/db.ts"));


const { stoneReferencePhotos, stonePhotoResearch, pendingStonePhoto } = require(path.join(root, "lib/stone-reference-photos.ts"));
const { createHash } = await import("node:crypto");
const sharp = require("sharp");
const seen = new Map();
let issues = 0;
function check(condition, message) { if (!condition) { console.error(message); issues++; } }
for (const [slug, photo] of Object.entries(stoneReferencePhotos)) {
  const file = path.join(root, "public", photo.src);
  check(fs.existsSync(file), `Missing photograph: ${slug}`);
  if (!fs.existsSync(file)) continue;
  const hash = createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  check(!seen.has(hash), `Duplicate photograph: ${slug} and ${seen.get(hash)}`);
  seen.set(hash, slug);
  const { width, height } = await sharp(file).metadata();
  check(width === photo.width && height === photo.height, `Incorrect dimensions: ${slug}`);
  check(width <= photo.originalWidth && height <= photo.originalHeight, `Upscaled photograph: ${slug}`);
  check(photo.author && photo.license && (photo.licenseUrl || photo.sourceKind === "supplier") && photo.sourceUrl, `Missing attribution: ${slug}`);
}
const expectedOnyx = ["diamante-arancio", "rainbow-onyx-raw-quarry-block", "white-onyx-marble"];
const onyxCovers = expectedOnyx.map(slug => fallbackCoverForProduct({ slug, name: slug, category: "onyx" }).url);
check(new Set(onyxCovers).size === expectedOnyx.length && !onyxCovers.includes(pendingStonePhoto), "Onyx entries need distinct images");
check(fallbackCoverForProduct({slug: expectedOnyx[0], name: "Other", category: "granite"}).url === pendingStonePhoto, "An onyx image leaked into granite");
const pending = importedMarbleVarieties.filter((item) => item.image.pending);
for (const item of importedMarbleVarieties) {
  check(item.image.pending ? item.image.src === pendingStonePhoto && Boolean(stonePhotoResearch[item.slug]) : item.image.src === stoneReferencePhotos[item.slug]?.src, `Incorrect variety mapping: ${item.slug}`);
}
for (const material of materials.filter((item) => item.slug !== "porcelain-surface")) {
  const slug = material.slug === "calacatta-style-marble" ? "calacatta-gold" : material.slug;
  check(material.image === stoneReferencePhotos[slug]?.src, `Incorrect family reference: ${material.slug}`);
}
for (const category of ["marble","indian-marble","granite","quartzite","onyx","sandstone","travertine-limestone"]) {
  check(fallbackCoverForProduct({ name: "Unphotographed stone", category }).url === pendingStonePhoto, `Misleading named product fallback: ${category}`);
}
console.log(`Imported marble: ${importedMarbleVarieties.length - pending.length} documented photos, ${pending.length} pending approved photos.`);
const belowUhd = Object.entries(stoneReferencePhotos).filter(([, p]) =>
  Math.max(p.width, p.height) < 3840 || Math.min(p.width, p.height) < 2160);
console.log(`UHD or larger: ${seen.size - belowUhd.length}/${seen.size} distinct references.`);
console.log("Below UHD:", belowUhd.map(([slug]) => slug).join(", "));
check(!pending.length, "Missing variety photos");
if (process.argv.includes("--require-uhd")) {
  check(!belowUhd.length, "References below 3840 × 2160 (either orientation)");
}
console.log("Pending:", pending.map(item => item.name).join(", "));
console.log(`Audit issues: ${issues}`);
process.exitCode = issues ? 1 : 0;
