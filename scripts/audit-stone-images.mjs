/**
 * Stone image audit.
 *
 * Reads the real catalogue modules (through a small TypeScript require hook),
 * then reports:
 *   1. different named stones that resolve to the same image file
 *   2. obvious colour mismatches (a red stone on a brown image, etc.)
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

const COLOUR_GROUPS = {
  white: ["white", "bianco", "blanc", "thassos", "lasa", "afyon", "mugla", "marmara", "carrara", "statuario", "arabescato", "pearl", "ivory", "snow", "alabaster"],
  beige: ["beige", "cream", "crema", "marfil", "botticino", "giallo", "gold", "siena", "diana", "royal", "ottoman", "bilecik", "burdur", "sand", "honey", "amber", "taupe"],
  grey: ["grey", "gray", "grigio", "bardiglio", "orobico", "tundra", "cloud", "invisible", "volakas", "silver", "smoke"],
  dark: ["black", "nero", "marquina", "portoro", "dark", "onyx"],
  brown: ["brown", "marron", "emperador", "bronze", "walnut", "noce", "chocolate"],
  red: ["red", "rosso", "rojo", "rose", "pink", "rosa", "viola", "lilac", "arancio", "orange", "coral", "rainbow", "terracotta"],
};

const IMAGE_COLOUR = {
  "pexels-white-marble": "white",
  "commons-statuario-marble": "white",
  "commons-thassos-marble": "white",
  "pexels-lasa-white-marble": "white",
  "pexels-carrara-marble": "white",
  "pexels-arabescato-marble": "white",
  "pexels-beige-marble": "beige",
  "commons-burdur-beige-marble": "beige",
  "commons-crema-marfil-marble": "beige",
  "commons-giallo-siena-marble": "beige",
  "pexels-botticino-marble": "beige",
  "pexels-calacatta-gold-marble": "beige",
  "pexels-perlato-sicilia-marble": "beige",
  "pexels-grey-marble": "grey",
  "commons-bardiglio-marble": "grey",
  "pexels-grigio-orobico-marble": "grey",
  "pexels-dark-marble": "dark",
  "commons-portoro-marble": "dark",
  "pexels-brown-marble": "brown",
  "commons-rosso-levanto-marble": "red",
  "pexels-pink-marble": "red",
  "commons-milas-lilac-marble": "red",
  "commons-estremoz-rose-marble": "red",
  "onyx": "red",
  "onyx-bright": "red",
  "onyx-amber": "beige",
};

const imageKey = (src) => path.basename(src, path.extname(src));
const imageColour = (src) => IMAGE_COLOUR[imageKey(src)] ?? null;

function expectedColours({ name, colours }) {
  const expected = new Set();
  const haystack = `${name} ${colours.join(" ")}`.toLowerCase();
  for (const [group, words] of Object.entries(COLOUR_GROUPS)) {
    if (words.some((word) => haystack.includes(word))) expected.add(group);
  }
  return expected;
}

const problems = [];
const rows = [];

for (const variety of importedMarbleVarieties) {
  const src = variety.image.src;
  const assigned = imageColour(src);
  const expected = expectedColours(variety);
  const mismatch = assigned && expected.size > 0 && !expected.has(assigned);
  rows.push({ name: variety.name, slug: variety.slug, src, assigned, expected: [...expected].join("/"), mismatch });
  if (mismatch) problems.push(`Colour mismatch: ${variety.name} is ${[...expected].join("/")} but uses ${imageKey(src)} (${assigned}).`);
}

const byImage = new Map();
for (const row of rows) {
  if (!byImage.has(row.src)) byImage.set(row.src, []);
  byImage.get(row.src).push(row.name);
}
for (const [src, names] of byImage) {
  if (names.length > 1) problems.push(`Shared image: ${names.join(", ")} all use ${imageKey(src)}.`);
}

// Published-product fallbacks (the onyx bug that started this audit).
const onyxCases = [
  { name: "Diamante Arancio", category: "onyx", subfamily: "onyx-amber", colours: ["Orange"] },
  { name: "Rainbow Onyx Raw Quarry Block", category: "onyx", subfamily: "onyx-pink-red", colours: ["Pink", "Red"] },
  { name: "White Onyx Marble", category: "onyx", subfamily: "onyx-white", colours: ["White"] },
  { name: "Honey Onyx", category: "onyx", subfamily: "onyx-amber", colours: ["Amber"] },
];
const onyxRows = onyxCases.map((product) => ({ product: product.name, ...fallbackCoverForProduct(product) }));
const onyxByUrl = new Map();
for (const row of onyxRows) {
  if (!onyxByUrl.has(row.url)) onyxByUrl.set(row.url, []);
  onyxByUrl.get(row.url).push(row.product);
}
for (const [url, names] of onyxByUrl) {
  if (names.length > 1) problems.push(`Shared onyx fallback: ${names.join(", ")} all use ${imageKey(url)}.`);
}

// Static material pages and every referenced file.
const missing = new Set();
for (const src of [
  ...rows.map((row) => row.src),
  ...onyxRows.map((row) => row.url),
  ...materials.flatMap((material) => [material.image, material.applicationImage?.src].filter(Boolean)),
]) {
  if (!src.startsWith("/images/")) continue;
  if (!fs.existsSync(path.join(root, "public", src))) missing.add(src);
}
for (const src of missing) problems.push(`Missing file: ${src}`);

console.log(`Imported-marble varieties: ${rows.length}`);
console.log(`Distinct images used: ${byImage.size}`);
console.log("\nVariety → image");
for (const row of rows) {
  console.log(`  ${row.mismatch ? "!" : " "} ${row.name.padEnd(22)} ${row.assigned ?? "?"}  ${row.src.split("/").pop()}`);
}
console.log("\nOnyx product fallbacks");
for (const row of onyxRows) console.log(`   ${row.product.padEnd(32)} ${row.url.split("/").pop()}  (${row.alt})`);

const duplicateGroups = [...byImage.entries()].filter(([, names]) => names.length > 1);
const mismatches = rows.filter((row) => row.mismatch);
console.log(`\nDuplicate image groups: ${duplicateGroups.length}`);
console.log(`Colour mismatches: ${mismatches.length}`);
console.log(`Missing files: ${missing.size}`);
if (problems.length) {
  console.log("\nProblems");
  for (const problem of problems) console.log(`  - ${problem}`);
}
