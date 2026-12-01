import { NextResponse, type NextRequest } from "next/server";
import {
  effectiveCategorySlug,
  effectiveSubfamilySlug,
  fallbackCoverForProduct,
  getProductCover,
  getPublishedProductsByCategory,
  productCategoryLabel,
  productCategorySlugs,
  subfamilyLabel,
} from "@/lib/products/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public, read-only feed of published products for live category showcases. */
export async function GET(request: NextRequest) {
  const all = request.nextUrl.searchParams.get("all") === "1";
  const requested = request.nextUrl.searchParams.get("category") ?? "";
  const categories = all
    ? [...productCategorySlugs]
    : productCategorySlugs.includes(requested as (typeof productCategorySlugs)[number]) ? [requested] : [];
  if (!categories.length) return NextResponse.json({ items: [] }, { headers: { "Cache-Control": "public, max-age=60" } });
  try {
    const groups = await Promise.all(categories.map((category) => getPublishedProductsByCategory(category)));
    const products = groups.flat().slice(0, 24);
    const items = await Promise.all(products.map(async (product) => {
      const cover = await getProductCover(product);
      const fallback = fallbackCoverForProduct(product);
      return {
        id: product.id,
        name: product.name,
        summary: product.summary,
        meta: `${productCategoryLabel(effectiveCategorySlug(product))}${product.subfamily ? ` · ${subfamilyLabel(effectiveSubfamilySlug(product))}` : ""}`,
        image: cover?.url ?? fallback.url,
        imageAlt: cover?.alt ?? fallback.alt,
        imageNote: cover?.note ?? fallback.note,
        href: `/material/${product.slug}/`,
      };
    }));
    return NextResponse.json({ items }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ items: [] }, { headers: { "Cache-Control": "public, max-age=30" } });
  }
}
