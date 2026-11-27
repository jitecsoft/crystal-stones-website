/**
 * Generates a raw quarry-block reference for a NATURAL stone category and
 * writes it where rawBlockImageFor() will automatically prefer it.
 *
 * Usage: node scripts/generate-raw-block.mjs --category granite
 *
 * IMPORTANT: image models require paid quota. With a free-tier key this call
 * returns 429/403; the site then keeps the curated real quarry photograph.
 * Never use this for engineered surfaces (porcelain/quartz/composite/ceramic).
 */
import fs from "node:fs";
import path from "node:path";

const { default: sharp } = await import("sharp");

const natural = ["marble", "granite", "quartzite", "onyx", "sandstone", "travertine-limestone"];
const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const category = arg("category");
if (!natural.includes(category)) {
  console.error(`--category must be one of: ${natural.join(", ")}`);
  process.exit(1);
}

const key = fs.readFileSync(".env.local", "utf8").match(/^AI_API_KEY=(.+)$/m)?.[1]?.trim();
if (!key) { console.error("AI_API_KEY not found in .env.local"); process.exit(1); }
const model = arg("model") ?? "gemini-2.5-flash-image";

const prompts = {
  marble: "photorealistic quarry scene with large cut white marble blocks stacked at a Carrara-style marble quarry",
  granite: "photorealistic quarry scene with large cut granite blocks stacked at a granite extraction site",
  quartzite: "photorealistic quarry face exposing a large quartzite rock mass ready for block extraction",
  onyx: "photorealistic quarry face showing banded onyx stone with dramatic natural colour banding",
  sandstone: "photorealistic quarry scene with a large cut sandstone block standing at the extraction site",
  "travertine-limestone": "photorealistic quarry scene with a cut travertine block showing characteristic natural porosity",
};

const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    contents: [{ parts: [{ text: `${prompts[category]}. Professional quarry photography, natural daylight, no people, no text, no logos, no watermarks.` }] }],
    generationConfig: { responseModalities: ["IMAGE"] },
  }),
});

if (!res.ok) {
  const text = await res.text();
  console.error(`Image generation failed (${res.status}). Paid image quota is required. ${text.slice(0, 300)}`);
  process.exit(1);
}
const data = await res.json();
const part = (data.candidates?.[0]?.content?.parts ?? []).find((p) => p.inlineData || p.inline_data);
const b64 = part?.inlineData?.data ?? part?.inline_data?.data;
if (!b64) { console.error("No image returned by the model."); process.exit(1); }

const out = path.join("public/images/catalogue/application-scenes", `ai-raw-block-${category}.webp`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, await sharp(Buffer.from(b64, "base64")).webp({ quality: 80 }).toBuffer());
console.log(`saved ${out} — the site will now prefer this generated image for ${category}.`);
