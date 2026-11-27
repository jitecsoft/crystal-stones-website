import { NextResponse, type NextRequest } from "next/server";
import {
  categoryFallbackImages,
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
      return {
        id: product.id,
        name: product.name,
        summary: product.summary,
        meta: `${productCategoryLabel(product.category)}${product.subfamily ? ` · ${subfamilyLabel(product.subfamily)}` : ""}`,
        image: cover?.url ?? categoryFallbackImages[product.category as keyof typeof categoryFallbackImages] ?? "/images/marble-sourcing.webp",
        imageAlt: cover?.alt ?? `${product.name} illustrative reference`,
        imageNote: cover?.note ?? "Illustrative category reference",
        href: `/material/${product.slug}/`,
      };
    }));
    return NextResponse.json({ items }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ items: [] }, { headers: { "Cache-Control": "public, max-age=30" } });
  }
}
