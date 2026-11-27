import { ProductReferenceCard } from "@/components/ProductReferenceCard";
import {
  categoryFallbackImages,
  getProductCover,
  getPublishedProductsByCategory,
  productCategoryLabel,
  subfamilyLabel,
} from "@/lib/products/db";

/**
 * One showcase for team-uploaded products: published photos are resolved as
 * covers (a family-level photo whose title matches the product name counts),
 * then each product is shown as an image card linking to its own page.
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
  if (!products.length) return null;
  const cards = await Promise.all(products.map(async (product) => {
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
  return (
    <section className="section team-products" aria-label={heading}>
      <div className="section-shell">
        <div className="section-intro">
          <div><p className="eyebrow">Team catalogue</p><h2>{heading}</h2></div>
          <p>{copy}</p>
        </div>
        <div className="material-grid">
          {cards.map((card) => <ProductReferenceCard key={card.id} {...card} />)}
        </div>
        <p className="note">Published Crystal Stones photography and catalogue entries. Specifications and current availability are confirmed on enquiry.</p>
      </div>
    </section>
  );
}
