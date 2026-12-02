import assert from "node:assert/strict";
import { test } from "node:test";
import { architecturalBrands, brandGroups, brandsInGroup, groupedBrands } from "../lib/architectural-brands";

test("every brand belongs to a declared menu group", () => {
  const slugs = brandGroups.map((group) => group.slug as string);
  for (const brand of architecturalBrands) {
    assert.ok(slugs.includes(brand.group), `${brand.slug} has an unknown group`);
  }
});

test("grouping keeps every brand exactly once", () => {
  const grouped = groupedBrands().flatMap((group) => group.brands.map((brand) => brand.slug)).sort();
  const all = architecturalBrands.map((brand) => brand.slug).sort();
  assert.deepEqual(grouped, all);
});

test("empty groups are dropped and porcelain brands stay together", () => {
  assert.ok(groupedBrands().every((group) => group.brands.length > 0));
  assert.deepEqual(brandsInGroup("porcelain").map((brand) => brand.slug), ["laminam", "stonelam", "sapienstone"]);
});
