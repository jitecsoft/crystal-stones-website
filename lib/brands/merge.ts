import {
  architecturalBrands,
  type ArchitecturalBrand,
  type BrandGroupSlug
} from "../architectural-brands";

/**
 * Brands added by the team live in `catalogue_brands`; the brands that shipped
 * with the site stay in code. Both are merged here so a database row can
 * correct a built-in brand without a deploy, and a brand page exists for every
 * published row.
 *
 * Kept free of Supabase imports so the merge can be unit tested and reused on
 * the client.
 */

export type BrandRow = {
  id: string;
  slug: string;
  name: string;
  producer: string;
  group_slug: BrandGroupSlug;
  category: string;
  summary: string;
  applications: string[];
  status: "draft" | "published";
  sort_order: number;
};

export type BrandImage = { src: string; alt: string };

/** Illustrative fallback used until a brand has a published team photo. */
export const brandFallbackImage: BrandImage = {
  src: "/images/catalogue/materials/pexels-porcelain-application.webp",
  alt: "Illustrative porcelain surface application in a contemporary interior"
};

export function brandHref(slug: string) {
  return `/architectural-surfaces/brands/${slug}/`;
}

/**
 * Map the brand form's `group` field onto the table's `group_slug` column.
 * Keeping the translation here means the API routes cannot drift from the
 * database schema.
 */
export function brandRowValues<T extends { group?: BrandGroupSlug }>(
  input: T
): Omit<T, "group"> & { group_slug?: BrandGroupSlug } {
  const { group, ...rest } = input;
  return group ? { ...rest, group_slug: group } : rest;
}

/**
 * Merge database brands over the built-in list.
 *
 * - A row with the same slug as a built-in brand replaces its wording, group
 *   and applications, but keeps the built-in page address (Neolith keeps
 *   `/neolith/`, for example).
 * - A new slug becomes a brand page at `/architectural-surfaces/brands/<slug>/`.
 * - New brands are appended in `sort_order`, then alphabetically.
 */
export function mergeBrands(
  rows: BrandRow[],
  images: Record<string, BrandImage> = {},
  base: ArchitecturalBrand[] = architecturalBrands
): ArchitecturalBrand[] {
  const bySlug = new Map(base.map((brand) => [brand.slug, brand]));
  const additions: ArchitecturalBrand[] = [];

  for (const row of rows) {
    if (!row.slug || !row.name) continue;
    const existing = bySlug.get(row.slug);
    const image = images[row.slug] ?? existing?.image ?? brandFallbackImage;
    const merged: ArchitecturalBrand = {
      slug: row.slug,
      name: row.name,
      producer: row.producer || existing?.producer || "",
      group: row.group_slug,
      category: row.category || existing?.category || "Architectural surfaces",
      summary: row.summary || existing?.summary || "",
      applications: row.applications.length ? row.applications : existing?.applications ?? [],
      href: existing?.href ?? brandHref(row.slug),
      sourceChecked: existing?.sourceChecked ?? "",
      image,
      collections: existing?.collections,
      directions: existing?.directions
    };
    if (existing) bySlug.set(row.slug, merged);
    else additions.push(merged);
  }

  additions.sort((a, b) => {
    const orderA = rows.find((row) => row.slug === a.slug)?.sort_order ?? 100;
    const orderB = rows.find((row) => row.slug === b.slug)?.sort_order ?? 100;
    return orderA - orderB || a.name.localeCompare(b.name);
  });

  return [...base.map((brand) => bySlug.get(brand.slug) ?? brand), ...additions];
}

/** Brands the public site may show: published rows only. */
export function publishedBrands(rows: BrandRow[], images: Record<string, BrandImage> = {}) {
  return mergeBrands(rows.filter((row) => row.status === "published"), images);
}
