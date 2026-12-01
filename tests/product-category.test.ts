import assert from "node:assert/strict";
import { test } from "node:test";
import { sanitizeFields } from "../lib/ai/ai-fill";
import { effectiveCategorySlug, effectiveSubfamilySlug } from "../lib/products/categories";

test("marble quarried in India is presented as Indian marble", () => {
  assert.equal(effectiveCategorySlug({ category: "marble", origin_country: "India · Rajasthan" }), "indian-marble");
  assert.equal(effectiveCategorySlug({ category: "marble", origin_country: "India" }), "indian-marble");
  assert.equal(effectiveCategorySlug({ category: "marble", origin_country: "india" }), "indian-marble");
});

test("imported marble stays in the imported marble section", () => {
  assert.equal(effectiveCategorySlug({ category: "marble", origin_country: "Spain" }), "marble");
  assert.equal(effectiveCategorySlug({ category: "marble", origin_country: "Italy · Tuscany" }), "marble");
  assert.equal(effectiveCategorySlug({ category: "marble", origin_country: "" }), "marble");
  assert.equal(effectiveCategorySlug({ category: "marble" }), "marble");
});

test("an explicit non-marble category is never rewritten", () => {
  assert.equal(effectiveCategorySlug({ category: "indian-marble", origin_country: "India" }), "indian-marble");
  assert.equal(effectiveCategorySlug({ category: "onyx", origin_country: "India" }), "onyx");
  assert.equal(effectiveCategorySlug({ category: "granite", origin_country: "India" }), "granite");
});

test("AI suggestions keep Indian-origin marble in the Indian marble section", () => {
  const indian = sanitizeFields({ category: "marble", subfamily: "marble-brown", origin_country: "India", origin_region: "Rajasthan" });
  assert.equal(indian.category, "indian-marble");
  assert.equal(indian.subfamily, "indian-marble-brown");
  const imported = sanitizeFields({ category: "marble", subfamily: "marble-brown", origin_country: "Spain" });
  assert.equal(imported.category, "marble");
  assert.equal(imported.subfamily, "marble-brown");
});

test("the colour sub-family follows the presented category", () => {
  assert.equal(effectiveSubfamilySlug({ category: "marble", subfamily: "marble-brown", origin_country: "India · Rajasthan" }), "indian-marble-brown");
  assert.equal(effectiveSubfamilySlug({ category: "marble", subfamily: "marble-white", origin_country: "India" }), "indian-marble-white");
  assert.equal(effectiveSubfamilySlug({ category: "marble", subfamily: "marble-brown", origin_country: "Spain" }), "marble-brown");
  assert.equal(effectiveSubfamilySlug({ category: "indian-marble", subfamily: "indian-marble-beige" }), "indian-marble-beige");
});
