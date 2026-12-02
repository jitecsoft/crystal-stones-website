import assert from "node:assert/strict";
import { test } from "node:test";
import { architecturalBrands, brandGroups, brandsInGroup, brandSlug, groupedBrands } from "../lib/architectural-brands";
import { brandFallbackImage, mergeBrands, publishedBrands, type BrandRow } from "../lib/brands/merge";

test("every brand belongs to a declared menu group", () => {
  const slugs = brandGroups.map((group) => group.slug as string);
  for (const brand of architecturalBrands) {
    assert.ok(slugs.includes(brand.group), `${brand.slug} has an unknown group`);
  }
});

test("grouping keeps every brand exactly once", () => {
  const grouped = groupedBrands(architecturalBrands).flatMap((group) => group.brands.map((brand) => brand.slug)).sort();
  const all = architecturalBrands.map((brand) => brand.slug).sort();
  assert.deepEqual(grouped, all);
});

test("empty groups are dropped and porcelain brands stay together", () => {
  assert.ok(groupedBrands(architecturalBrands).every((group) => group.brands.length > 0));
  assert.deepEqual(brandsInGroup("porcelain", architecturalBrands).map((brand) => brand.slug), ["laminam", "stonelam", "sapienstone"]);
});

const row = (overrides: Partial<BrandRow> = {}): BrandRow => ({
  id: "00000000-0000-0000-0000-000000000000",
  slug: "aurora-porcelain",
  name: "Aurora Porcelain",
  producer: "Aurora Ceramics",
  group_slug: "porcelain",
  category: "Porcelain slabs",
  summary: "Large-format porcelain slabs for worktops and walls.",
  applications: ["Kitchen countertop", "Wall cladding"],
  status: "published",
  sort_order: 100,
  ...overrides
});

test("a new brand gets a brand page and joins its group", () => {
  const brands = publishedBrands([row()]);
  const aurora = brands.find((brand) => brand.slug === "aurora-porcelain");
  assert.ok(aurora);
  assert.equal(aurora.href, "/architectural-surfaces/brands/aurora-porcelain/");
  assert.equal(aurora.image.src, brandFallbackImage.src);
  assert.ok(brandsInGroup("porcelain", brands).some((brand) => brand.slug === "aurora-porcelain"));
});

test("drafts never reach the public site", () => {
  const brands = publishedBrands([row({ status: "draft" })]);
  assert.equal(brands.some((brand) => brand.slug === "aurora-porcelain"), false);
});

test("a row can correct a built-in brand without changing its address", () => {
  const brands = mergeBrands([row({ slug: "stonelam", name: "Stonelam Surfaces", producer: "Stonelam", summary: "Updated wording.", applications: [] })]);
  const stonelam = brands.find((brand) => brand.slug === "stonelam");
  assert.ok(stonelam);
  assert.equal(stonelam.href, "/architectural-surfaces/brands/stonelam/");
  assert.equal(stonelam.summary, "Updated wording.");
  // Empty application lists keep the built-in ones rather than blanking the page.
  assert.ok(stonelam.applications.length > 0);
});

test("brand slugs are url-safe and match the site convention", () => {
  assert.equal(brandSlug("Aurora Porcelain"), "aurora-porcelain");
  assert.equal(brandSlug("Lioli Ceramica & Co."), "lioli-ceramica-co");
  assert.equal(brandSlug("  Alcázar  "), "alcazar");
});
