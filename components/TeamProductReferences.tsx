import { LiveTeamProductReferences, type ProductCard } from "@/components/LiveTeamProductReferences";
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

/**
 * Server wrapper supplies build-time product cards for SEO; the client
 * component then refreshes from /api/products so newly published products
 * appear on their category page without a redeploy.
 */
export async function TeamProductReferences({
  category,
  categories,
  heading,
  copy,
  limit = 12,
}: {
  category?: string | null;
  categories?: string[];
  heading: string;
  copy: string;
  limit?: number;
}) {
  const slugs = categories ?? (category ? [category] : []);
  if (!slugs.length) return null;
  const groups = await Promise.all(slugs.map((slug) => getPublishedProductsByCategory(slug)));
  const products = groups.flat().slice(0, limit);
  const cards: ProductCard[] = await Promise.all(products.map(async (product) => {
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
  const all = Boolean(categories && categories.length === productCategorySlugs.length);
  return <LiveTeamProductReferences heading={heading} copy={copy} initial={cards} category={category} all={all} />;
}
